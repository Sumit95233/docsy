from __future__ import annotations

import hashlib
import os
import sys
import tempfile
import threading
import uuid
from collections import OrderedDict
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml
from fastapi import FastAPI, File, Form, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from api.auth import (
    GUEST_TTL_SECONDS,
    create_token,
    decode_token,
    hash_password,
    load_or_create_secret,
    validate_email,
    validate_password,
    verify_password,
)
from api.db import DocsyStore, default_db_path
from docsy.config import GEMINI_API_KEY
from docsy.facts import compare_documents, extract_key_facts
from docsy.generation.answerer import Answerer
from docsy.ingestion.clause_splitter import split_into_clauses
from docsy.ingestion.loader import load_pdf
from docsy.ingestion.schema import Chunk
from docsy.pdf_viewer import detect_doc_type, get_pdf_meta, parse_skip_pages, render_page_png
from docsy.retrieval.embedder import Embedder
from docsy.retrieval.hybrid import HybridRetriever
from docsy.risk.analyzer import PATTERNS, RiskItem, analyze

SAMPLE_PDF = ROOT / "data" / "samples" / "health_insurance_policy.pdf"
SAMPLE_PDF_B = ROOT / "data" / "samples" / "health_insurance_plan_b.pdf"
MAX_DOCS = int(os.getenv("DOCSY_MAX_DOCS", "12"))
MAX_UPLOAD_MB = int(os.getenv("DOCSY_MAX_UPLOAD_MB", "25"))

DOC_LABELS = {
    "health_insurance": "Health policy",
    "rental_lease": "Rental lease",
    "loan_credit": "Loan agreement",
    "general": "Contract / policy",
}


@dataclass
class DocSession:
    doc_id: str
    filename: str
    pdf_bytes: bytes
    size_kb: float
    total_pages: int
    indexed_pages: int
    skipped_pages: list[int]
    word_count: int
    doc_type: str
    chunks: list[Chunk]
    bot: Answerer
    risk_cache: tuple[int, list[RiskItem]] | None = None
    extra: dict[str, Any] = field(default_factory=dict)


class _State:
    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.embedder: Embedder | None = None
        self.docs: OrderedDict[str, DocSession] = OrderedDict()
        self.page_png_cache: OrderedDict[tuple[str, int, tuple[str, ...], float], bytes] = OrderedDict()
        self.sample_b_cache: tuple[list[Chunk], int] | None = None
        db_path = default_db_path()
        self.store = DocsyStore(db_path)
        self.jwt_secret = load_or_create_secret(db_path)

    def get_embedder(self) -> Embedder:
        with self.lock:
            if self.embedder is None:
                self.embedder = Embedder()
            return self.embedder

    def put_doc(self, session: DocSession) -> None:
        with self.lock:
            self.docs[session.doc_id] = session
            self.docs.move_to_end(session.doc_id)
            while len(self.docs) > MAX_DOCS:
                self.docs.popitem(last=False)

    def get_doc(self, doc_id: str) -> DocSession | None:
        with self.lock:
            doc = self.docs.get(doc_id)
            if doc is not None:
                self.docs.move_to_end(doc_id)
            return doc

    def get_page_png(self, key: tuple[str, int, tuple[str, ...], float]) -> bytes | None:
        with self.lock:
            png = self.page_png_cache.get(key)
            if png is not None:
                self.page_png_cache.move_to_end(key)
            return png

    def put_page_png(self, key: tuple[str, int, tuple[str, ...], float], png: bytes) -> None:
        with self.lock:
            self.page_png_cache[key] = png
            self.page_png_cache.move_to_end(key)
            while len(self.page_png_cache) > 48:
                self.page_png_cache.popitem(last=False)

    def get_sample_b_parsed(self) -> tuple[list[Chunk], int]:
        with self.lock:
            if self.sample_b_cache is not None:
                return self.sample_b_cache
        pages_b = load_pdf(SAMPLE_PDF_B)
        chunks_b = split_into_clauses(pages_b)
        with self.lock:
            self.sample_b_cache = (chunks_b, len(pages_b))
            return self.sample_b_cache


state = _State()


def _serialize_chunk(c: Chunk) -> dict[str, Any]:
    return {
        "chunk_id": c.chunk_id,
        "clause_id": c.clause_id,
        "label": c.clause_id or f"p{c.page_start}",
        "heading": c.heading,
        "text": c.text,
        "page_start": c.page_start,
        "page_end": c.page_end,
        "words": len(c.text.split()),
        "section": (c.clause_id or "preamble").split(".")[0],
    }


def _serialize_risk_item(it: RiskItem) -> dict[str, Any]:
    return {
        "id": it.id,
        "title": it.title,
        "severity": it.severity,
        "verdict": it.verdict,
        "summary": it.summary,
        "clause": it.clause,
    }


def _risk_level(score: int) -> str:
    if score < 34:
        return "Low risk"
    if score < 67:
        return "Medium risk"
    return "High risk"


def _build_summary(doc: DocSession) -> dict[str, Any]:
    sections = sorted(
        {(c.clause_id or "preamble").split(".")[0] for c in doc.chunks},
        key=lambda s: (not s.isdigit(), int(s) if s.isdigit() else 0),
    )
    return {
        "doc_id": doc.doc_id,
        "filename": doc.filename,
        "doc_type": doc.doc_type,
        "doc_label": DOC_LABELS.get(doc.doc_type, "Contract / policy"),
        "size_kb": doc.size_kb,
        "total_pages": doc.total_pages,
        "indexed_pages": doc.indexed_pages,
        "skipped_pages": doc.skipped_pages,
        "word_count": doc.word_count,
        "clause_count": len(doc.chunks),
        "sections": sections,
        "is_sample": bool(doc.extra.get("is_sample", False)),
        "has_risk_report": doc.risk_cache is not None,
    }


def _optional_user(authorization: str | None) -> dict[str, Any] | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        return None
    try:
        claims = decode_token(token, state.jwt_secret)
    except ValueError:
        return None
    uid = str(claims.get("sub", ""))
    if not uid:
        return None
    if claims.get("role") == "guest":
        return {
            "id": uid,
            "name": claims.get("name", "Guest Explorer"),
            "email": claims.get("email", "guest@docsy.demo"),
            "role": "guest",
            "preferred_language": "English",
            "created_at": "",
        }
    return state.store.get_user_by_id(uid)


def _require_user(authorization: str | None) -> dict[str, Any]:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Authentication required. Please sign in.")
    token = authorization.split(" ", 1)[1].strip()
    try:
        claims = decode_token(token, state.jwt_secret)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    uid = str(claims.get("sub", ""))
    if claims.get("role") == "guest":
        return {
            "id": uid,
            "name": claims.get("name", "Guest Explorer"),
            "email": claims.get("email", "guest@docsy.demo"),
            "role": "guest",
            "preferred_language": "English",
            "created_at": "",
        }
    user = state.store.get_user_by_id(uid)
    if user is None:
        raise HTTPException(status_code=401, detail="Account not found. Please sign in again.")
    return user


def _index_pdf(
    pdf_bytes: bytes,
    filename: str,
    skip_pages_spec: str = "",
    *,
    is_sample: bool = False,
) -> DocSession:
    if len(pdf_bytes) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail=f"PDF is larger than {MAX_UPLOAD_MB} MB limit.",
        )

    try:
        meta = get_pdf_meta(pdf_bytes)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid or unreadable PDF: {exc}") from exc

    total_pages = int(meta["page_count"])
    skip_set = parse_skip_pages(skip_pages_spec, total_pages)
    skip_sorted = sorted(skip_set)

    digest = hashlib.md5(pdf_bytes).hexdigest()
    key_raw = f"{digest}:{'-'.join(map(str, skip_sorted))}" if skip_sorted else digest
    doc_id = hashlib.md5(key_raw.encode("utf-8")).hexdigest()[:16]

    existing = state.get_doc(doc_id)
    if existing is not None:
        return existing

    safe_name = Path(filename or "document.pdf").name
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / safe_name
        path.write_bytes(pdf_bytes)
        pages = load_pdf(path, skip_pages=skip_set if skip_set else None)

    chunks = split_into_clauses(pages)
    if not chunks:
        raise HTTPException(
            status_code=422,
            detail="No extractable text found. DocSy currently supports digital PDFs (OCR is on the roadmap).",
        )

    joined = "\n".join(p.text for p in pages[:12])
    word_count = sum(len(p.text.split()) for p in pages)
    doc_type = detect_doc_type(joined)
    retriever = HybridRetriever(chunks, embedder=state.get_embedder())
    bot = Answerer(retriever)

    session = DocSession(
        doc_id=doc_id,
        filename=safe_name,
        pdf_bytes=pdf_bytes,
        size_kb=meta["size_kb"],
        total_pages=total_pages,
        indexed_pages=len(pages),
        skipped_pages=skip_sorted,
        word_count=word_count,
        doc_type=doc_type,
        chunks=chunks,
        bot=bot,
        extra={"is_sample": is_sample},
    )
    state.put_doc(session)
    return session


def _require_doc(doc_id: str) -> DocSession:
    doc = state.get_doc(doc_id)
    if doc is None:
        raise HTTPException(
            status_code=404,
            detail="Document session expired or not found. Please re-upload or load the sample policy.",
        )
    return doc


def _require_gemini() -> None:
    if not GEMINI_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not configured on the backend server. Set it in Railway environment variables to enable AI risk scans and Q&A.",
        )


def _persist_history_if_user(user: dict[str, Any] | None, summary: dict[str, Any]) -> None:
    if user and user.get("role") != "guest":
        try:
            state.store.upsert_document_history(user["id"], summary)
        except Exception as exc:
            print(f"[DocSy API] Warning: failed to save doc history: {exc}", flush=True)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if os.getenv("DOCSY_PRELOAD_MODEL", "1") == "1":
        try:
            state.get_embedder()
        except Exception as exc:
            print(f"[DocSy API] Warning: model preload failed: {exc}", flush=True)
    yield


app = FastAPI(
    title="DocSy API",
    description="Citation-grounded Hybrid RAG backend with user authentication and SQLite history persistence.",
    version="3.0.0",
    lifespan=lifespan,
)

raw_origins = os.getenv("CORS_ORIGINS", "*")
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip()] or ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=500)


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=5, max_length=254)
    password: str = Field(..., min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)


class ProfileUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=80)
    preferred_language: str | None = None


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class SampleRequest(BaseModel):
    skip_pages: str = ""
    variant: str = "a"


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1000)
    k: int = Field(default=4, ge=2, le=8)
    language: str = Field(default="English")


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    k: int = Field(default=5, ge=1, le=12)


class RiskRequest(BaseModel):
    force: bool = False


# ---------------- Health & metadata ----------------
@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "version": "3.0.0",
        "auth_enabled": True,
        "model_loaded": state.embedder is not None,
        "gemini_configured": bool(GEMINI_API_KEY),
        "sample_available": SAMPLE_PDF.exists(),
        "indexed_docs": len(state.docs),
    }


@app.get("/api/risk-patterns")
def risk_patterns() -> dict[str, Any]:
    patterns = yaml.safe_load(PATTERNS.read_text(encoding="utf-8"))
    return {"patterns": patterns}


# ---------------- Authentication ----------------
@app.post("/api/auth/register")
def register(body: RegisterRequest) -> dict[str, Any]:
    try:
        email = validate_email(body.email)
        password = validate_password(body.password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    name = body.name.strip()
    if len(name) < 2:
        raise HTTPException(status_code=400, detail="Please enter your full name (at least 2 characters).")

    if state.store.get_user_by_email(email) is not None:
        raise HTTPException(status_code=409, detail="An account with this email already exists. Try signing in.")

    user = state.store.create_user(name, email, hash_password(password), role="user")
    token = create_token({"sub": user["id"], "role": user["role"], "email": user["email"]}, state.jwt_secret)
    stats = state.store.get_user_stats(user["id"])
    return {"token": token, "user": {**user, "stats": stats}}


@app.post("/api/auth/login")
def login(body: LoginRequest) -> dict[str, Any]:
    email = body.email.strip().lower()
    user = state.store.get_user_by_email(email, include_hash=True)
    if user is None or not verify_password(body.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_token({"sub": user["id"], "role": user["role"], "email": user["email"]}, state.jwt_secret)
    public_user = {k: v for k, v in user.items() if k != "password_hash"}
    stats = state.store.get_user_stats(user["id"])
    return {"token": token, "user": {**public_user, "stats": stats}}


@app.post("/api/auth/guest")
def guest_login() -> dict[str, Any]:
    guest_id = f"guest_{uuid.uuid4().hex[:10]}"
    user = {
        "id": guest_id,
        "name": "Guest Explorer",
        "email": "guest@docsy.demo",
        "role": "guest",
        "preferred_language": "English",
        "created_at": "",
        "stats": {"documents_analyzed": 0, "risk_scans": 0, "questions_saved": 0},
    }
    token = create_token(
        {"sub": guest_id, "role": "guest", "name": user["name"], "email": user["email"]},
        state.jwt_secret,
        ttl_seconds=GUEST_TTL_SECONDS,
    )
    return {"token": token, "user": user}


@app.get("/api/auth/me")
def get_me(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    user = _require_user(authorization)
    stats = (
        {"documents_analyzed": 0, "risk_scans": 0, "questions_saved": 0}
        if user.get("role") == "guest"
        else state.store.get_user_stats(user["id"])
    )
    return {"user": {**user, "stats": stats}}


@app.patch("/api/auth/me")
def update_me(
    body: ProfileUpdateRequest,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    user = _require_user(authorization)
    if user.get("role") == "guest":
        raise HTTPException(status_code=403, detail="Create a free account to save profile changes.")
    updated = state.store.update_user_profile(
        user["id"],
        name=body.name,
        preferred_language=body.preferred_language,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="User not found.")
    stats = state.store.get_user_stats(user["id"])
    return {"user": {**updated, "stats": stats}}


@app.post("/api/auth/password")
def change_password(
    body: PasswordChangeRequest,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    user = _require_user(authorization)
    if user.get("role") == "guest":
        raise HTTPException(status_code=403, detail="Guest accounts do not have a password.")
    full = state.store.get_user_by_id(user["id"], include_hash=True)
    if full is None or not verify_password(body.current_password, full.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Current password is incorrect.")
    try:
        new_pw = validate_password(body.new_password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    state.store.update_user_password(user["id"], hash_password(new_pw))
    return {"ok": True}


# ---------------- Saved library / history ----------------
@app.get("/api/history/documents")
def history_documents(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    user = _require_user(authorization)
    if user.get("role") == "guest":
        return {"documents": []}
    return {"documents": state.store.list_document_history(user["id"])}


@app.delete("/api/history/documents/{doc_id}")
def delete_history_document(
    doc_id: str,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    user = _require_user(authorization)
    if user.get("role") == "guest":
        return {"ok": True}
    state.store.delete_document_history(user["id"], doc_id)
    return {"ok": True}


@app.get("/api/history/documents/{doc_id}/chats")
def history_chats(
    doc_id: str,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    user = _require_user(authorization)
    if user.get("role") == "guest":
        return {"chats": []}
    return {"chats": state.store.list_chats(user["id"], doc_id)}


@app.delete("/api/history/documents/{doc_id}/chats")
def clear_history_chats(
    doc_id: str,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    user = _require_user(authorization)
    if user.get("role") == "guest":
        return {"ok": True}
    state.store.clear_chats(user["id"], doc_id)
    return {"ok": True}


# ---------------- Documents & RAG ----------------
@app.post("/api/documents")
async def upload_document(
    file: UploadFile = File(...),
    skip_pages: str = Form(default=""),
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a valid .pdf file.")
    pdf_bytes = await file.read()
    session = _index_pdf(pdf_bytes, file.filename, skip_pages_spec=skip_pages)
    summary = _build_summary(session)
    _persist_history_if_user(_optional_user(authorization), summary)
    return summary


@app.post("/api/documents/sample")
def load_sample(
    body: SampleRequest | None = None,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    use_b = bool(body and body.variant.lower() == "b")
    target_pdf = SAMPLE_PDF_B if use_b else SAMPLE_PDF
    if not target_pdf.exists():
        raise HTTPException(status_code=404, detail="Sample policy PDF not found on server.")
    skip_spec = body.skip_pages if body else ""
    session = _index_pdf(
        target_pdf.read_bytes(),
        target_pdf.name,
        skip_pages_spec=skip_spec,
        is_sample=True,
    )
    summary = _build_summary(session)
    _persist_history_if_user(_optional_user(authorization), summary)
    return summary


@app.get("/api/documents/{doc_id}")
def get_document(doc_id: str) -> dict[str, Any]:
    return _build_summary(_require_doc(doc_id))


@app.get("/api/documents/{doc_id}/facts")
def get_facts(doc_id: str) -> dict[str, Any]:
    doc = _require_doc(doc_id)
    cached = doc.extra.get("facts")
    if cached is None:
        cached = extract_key_facts(doc.chunks)
        doc.extra["facts"] = cached
    return cached


@app.post("/api/documents/{doc_id}/compare")
async def compare_with_upload(
    doc_id: str,
    file: UploadFile = File(...),
) -> dict[str, Any]:
    doc_a = _require_doc(doc_id)
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a valid .pdf file to compare.")
    pdf_bytes = await file.read()
    if len(pdf_bytes) > MAX_UPLOAD_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"PDF exceeds {MAX_UPLOAD_MB} MB limit.")
    try:
        meta_b = get_pdf_meta(pdf_bytes)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid comparison PDF: {exc}") from exc
    safe_name_b = Path(file.filename).name
    with tempfile.TemporaryDirectory() as tmp:
        path_b = Path(tmp) / safe_name_b
        path_b.write_bytes(pdf_bytes)
        pages_b = load_pdf(path_b)
    chunks_b = split_into_clauses(pages_b)
    if not chunks_b:
        raise HTTPException(status_code=422, detail="No extractable text found in the second PDF.")
    return compare_documents(
        doc_a.filename,
        doc_a.chunks,
        doc_a.indexed_pages,
        safe_name_b,
        chunks_b,
        len(pages_b),
    )


@app.post("/api/documents/{doc_id}/compare/sample")
def compare_with_sample(doc_id: str) -> dict[str, Any]:
    doc_a = _require_doc(doc_id)
    if not SAMPLE_PDF_B.exists():
        raise HTTPException(status_code=404, detail="Sample Plan B PDF not found on server.")
    chunks_b, pages_b_count = state.get_sample_b_parsed()
    if not chunks_b:
        raise HTTPException(status_code=422, detail="No extractable text found in Sample Plan B PDF.")
    return compare_documents(
        doc_a.filename,
        doc_a.chunks,
        doc_a.indexed_pages,
        SAMPLE_PDF_B.name,
        chunks_b,
        pages_b_count,
    )


@app.get("/api/documents/{doc_id}/clauses")
def get_clauses(doc_id: str) -> dict[str, Any]:
    doc = _require_doc(doc_id)
    density: dict[int, int] = {}
    for c in doc.chunks:
        density[c.page_start] = density.get(c.page_start, 0) + 1
    page_density = [
        {"page": p, "label": f"p.{p}", "clauses": density.get(p, 0)}
        for p in range(1, doc.total_pages + 1)
    ]
    return {
        "doc_id": doc.doc_id,
        "total": len(doc.chunks),
        "clauses": [_serialize_chunk(c) for c in doc.chunks],
        "page_density": page_density,
    }


@app.post("/api/documents/{doc_id}/search")
def search_lab(doc_id: str, body: SearchRequest) -> dict[str, Any]:
    doc = _require_doc(doc_id)
    q = body.query.strip()
    k = body.k
    details, top_cos = doc.bot.retriever.search_detailed(q, k=k)
    vec_hits = doc.bot.retriever.search(q, k=k, mode="vector")
    bm25_hits = doc.bot.retriever.search(q, k=k, mode="bm25")

    return {
        "query": q,
        "top_cosine": round(top_cos, 4),
        "vector_only": [
            {
                "rank": i,
                "label": c.clause_id or f"p{c.page_start}",
                "page": c.page_start,
                "score": round(s, 4),
                "heading": c.heading or "",
            }
            for i, (c, s) in enumerate(vec_hits, start=1)
        ],
        "bm25_only": [
            {
                "rank": i,
                "label": c.clause_id or f"p{c.page_start}",
                "page": c.page_start,
                "score": round(s, 4),
                "heading": c.heading or "",
            }
            for i, (c, s) in enumerate(bm25_hits, start=1)
        ],
        "trace": [
            {
                "rank": i,
                "clause": _serialize_chunk(d["chunk"]),
                "rrf_score": round(d["rrf_score"], 5),
                "vector_rank": d["vector_rank"],
                "vector_score": round(d["vector_score"], 4) if d["vector_score"] is not None else None,
                "bm25_rank": d["bm25_rank"],
                "bm25_score": round(d["bm25_score"], 4) if d["bm25_score"] is not None else None,
            }
            for i, d in enumerate(details, start=1)
        ],
    }


@app.get("/api/documents/{doc_id}/risk")
def get_risk(doc_id: str, authorization: str | None = Header(default=None)) -> dict[str, Any]:
    doc = state.get_doc(doc_id)
    if doc is not None and doc.risk_cache is not None:
        score, items = doc.risk_cache
        return {
            "ready": True,
            "score": score,
            "level": _risk_level(score),
            "items": [_serialize_risk_item(it) for it in items],
        }
    user = _optional_user(authorization)
    if user and user.get("role") != "guest":
        saved = state.store.get_saved_risk(user["id"], doc_id)
        if saved is not None:
            return saved
    if doc is None:
        raise HTTPException(
            status_code=404,
            detail="Document session expired or not found. Please re-upload or load the sample policy.",
        )
    return {"ready": False, "score": None, "level": None, "items": []}


@app.post("/api/documents/{doc_id}/risk")
def run_risk(
    doc_id: str,
    body: RiskRequest | None = None,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    doc = _require_doc(doc_id)
    force = bool(body and body.force)
    if doc.risk_cache is not None and not force:
        score, items = doc.risk_cache
        payload_items = [_serialize_risk_item(it) for it in items]
        user = _optional_user(authorization)
        if user and user.get("role") != "guest":
            state.store.save_risk(user["id"], doc_id, score, _risk_level(score), payload_items)
        return {"ready": True, "score": score, "level": _risk_level(score), "items": payload_items}
    _require_gemini()
    try:
        score, items = analyze(doc.bot.retriever, doc.bot.llm)
        doc.risk_cache = (score, items)
    except Exception as exc:
        return JSONResponse(status_code=502, content={"detail": f"Risk analysis failed: {exc}"})
    payload_items = [_serialize_risk_item(it) for it in items]
    user = _optional_user(authorization)
    if user and user.get("role") != "guest":
        state.store.save_risk(user["id"], doc_id, score, _risk_level(score), payload_items)
    return {"ready": True, "score": score, "level": _risk_level(score), "items": payload_items}


@app.post("/api/documents/{doc_id}/ask")
def ask_document(
    doc_id: str,
    body: AskRequest,
    authorization: str | None = Header(default=None),
) -> dict[str, Any]:
    doc = _require_doc(doc_id)
    _require_gemini()
    lang = body.language if body.language in ("English", "Hindi", "Hinglish") else "English"
    q = body.question.strip()
    try:
        ans = doc.bot.ask(q, k=body.k, language=lang)
    except Exception as exc:
        return JSONResponse(status_code=502, content={"detail": f"LLM error: {exc}"})

    result = {
        "text": ans.text,
        "trust": ans.trust,
        "top_score": round(ans.top_score, 4),
        "citations": ans.citations,
        "dropped_citations": ans.dropped_citations,
        "abstained": ans.abstained,
        "abstain_reason": ans.abstain_reason,
        "sources": [_serialize_chunk(c) for c in ans.sources],
        "trace": [
            {
                "rank": i,
                "label": d["chunk"].clause_id or f"p{d['chunk'].page_start}",
                "page": d["chunk"].page_start,
                "rrf_score": round(d["rrf_score"], 5),
                "vector_rank": d["vector_rank"],
                "vector_score": round(d["vector_score"], 4) if d["vector_score"] is not None else None,
                "bm25_rank": d["bm25_rank"],
                "bm25_score": round(d["bm25_score"], 4) if d["bm25_score"] is not None else None,
            }
            for i, d in enumerate(ans.trace, start=1)
        ],
    }
    user = _optional_user(authorization)
    if user and user.get("role") != "guest":
        try:
            state.store.append_chat(user["id"], doc_id, q, result)
        except Exception as exc:
            print(f"[DocSy API] Warning: failed to persist chat: {exc}", flush=True)
    return result


@app.get("/api/documents/{doc_id}/pages/{page_no}.png")
def page_png(
    doc_id: str,
    page_no: int,
    q: str = Query(default=""),
    zoom: float = Query(default=1.6, ge=0.8, le=2.8),
) -> Response:
    doc = _require_doc(doc_id)
    if not (1 <= page_no <= doc.total_pages):
        raise HTTPException(status_code=404, detail=f"Page {page_no} out of range.")
    terms = tuple(t.strip() for t in q.split(",") if t.strip())[:8]
    cache_key = (doc_id, page_no, terms, round(zoom, 2))
    png = state.get_page_png(cache_key)
    if png is None:
        png = render_page_png(doc.pdf_bytes, page_no, highlight_terms=terms, zoom=zoom)
        state.put_page_png(cache_key, png)
    return Response(
        content=png,
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=86400"},
    )
