"""Lightweight SQLite persistence for DocSy users, document history, risk reports, and chats."""

from __future__ import annotations

import json
import os
import sqlite3
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def default_db_path() -> Path:
    env_path = os.getenv("DOCSY_DB_PATH", "").strip()
    if env_path:
        return Path(env_path)
    return Path(__file__).resolve().parents[1] / "data" / "docsy.db"


class DocsyStore:
    """Thread-safe SQLite store with WAL mode for low-latency reads."""

    def __init__(self, db_path: Path | None = None) -> None:
        self.path = db_path or default_db_path()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.path), timeout=15, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        return conn

    def _init_schema(self) -> None:
        with self._lock, self._connect() as conn:
            conn.execute("PRAGMA journal_mode = WAL;")
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'user',
                    preferred_language TEXT NOT NULL DEFAULT 'English',
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS document_history (
                    user_id TEXT NOT NULL,
                    doc_id TEXT NOT NULL,
                    filename TEXT NOT NULL,
                    doc_type TEXT NOT NULL,
                    doc_label TEXT NOT NULL,
                    total_pages INTEGER NOT NULL,
                    indexed_pages INTEGER NOT NULL,
                    clause_count INTEGER NOT NULL,
                    risk_score INTEGER,
                    risk_level TEXT,
                    is_sample INTEGER NOT NULL DEFAULT 0,
                    updated_at TEXT NOT NULL,
                    PRIMARY KEY (user_id, doc_id),
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS saved_risks (
                    user_id TEXT NOT NULL,
                    doc_id TEXT NOT NULL,
                    score INTEGER NOT NULL,
                    level TEXT NOT NULL,
                    items_json TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    PRIMARY KEY (user_id, doc_id),
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS saved_chats (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    doc_id TEXT NOT NULL,
                    question TEXT NOT NULL,
                    answer_json TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                );

                CREATE INDEX IF NOT EXISTS idx_saved_chats_user_doc
                ON saved_chats (user_id, doc_id, created_at);
                """
            )

    def create_user(
        self,
        name: str,
        email: str,
        password_hash: str,
        *,
        role: str = "user",
    ) -> dict[str, Any]:
        uid = uuid.uuid4().hex[:16]
        now = _utc_now()
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT INTO users (id, name, email, password_hash, role, preferred_language, created_at)
                VALUES (?, ?, ?, ?, ?, 'English', ?)
                """,
                (uid, name.strip(), email.strip().lower(), password_hash, role, now),
            )
        return self.get_user_by_id(uid)  # type: ignore[return-value]

    def get_user_by_email(self, email: str, *, include_hash: bool = False) -> dict[str, Any] | None:
        with self._lock, self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM users WHERE email = ?",
                (email.strip().lower(),),
            ).fetchone()
        return self._format_user(row, include_hash=include_hash)

    def get_user_by_id(self, user_id: str, *, include_hash: bool = False) -> dict[str, Any] | None:
        with self._lock, self._connect() as conn:
            row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return self._format_user(row, include_hash=include_hash)

    def update_user_profile(
        self,
        user_id: str,
        *,
        name: str | None = None,
        preferred_language: str | None = None,
    ) -> dict[str, Any] | None:
        fields: list[str] = []
        values: list[Any] = []
        if name is not None and name.strip():
            fields.append("name = ?")
            values.append(name.strip()[:80])
        if preferred_language in ("English", "Hindi", "Hinglish"):
            fields.append("preferred_language = ?")
            values.append(preferred_language)
        if not fields:
            return self.get_user_by_id(user_id)
        values.append(user_id)
        with self._lock, self._connect() as conn:
            conn.execute(f"UPDATE users SET {', '.join(fields)} WHERE id = ?", values)
        return self.get_user_by_id(user_id)

    def update_user_password(self, user_id: str, password_hash: str) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                "UPDATE users SET password_hash = ? WHERE id = ?",
                (password_hash, user_id),
            )

    def get_user_stats(self, user_id: str) -> dict[str, int]:
        with self._lock, self._connect() as conn:
            docs_count = conn.execute(
                "SELECT COUNT(*) FROM document_history WHERE user_id = ?", (user_id,)
            ).fetchone()[0]
            risk_count = conn.execute(
                "SELECT COUNT(*) FROM saved_risks WHERE user_id = ?", (user_id,)
            ).fetchone()[0]
            chat_count = conn.execute(
                "SELECT COUNT(*) FROM saved_chats WHERE user_id = ?", (user_id,)
            ).fetchone()[0]
        return {
            "documents_analyzed": int(docs_count),
            "risk_scans": int(risk_count),
            "questions_saved": int(chat_count),
        }

    def upsert_document_history(self, user_id: str, summary: dict[str, Any]) -> None:
        now = _utc_now()
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT INTO document_history (
                    user_id, doc_id, filename, doc_type, doc_label,
                    total_pages, indexed_pages, clause_count, is_sample, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(user_id, doc_id) DO UPDATE SET
                    filename = excluded.filename,
                    indexed_pages = excluded.indexed_pages,
                    clause_count = excluded.clause_count,
                    updated_at = excluded.updated_at
                """,
                (
                    user_id,
                    summary["doc_id"],
                    summary["filename"],
                    summary["doc_type"],
                    summary["doc_label"],
                    int(summary["total_pages"]),
                    int(summary["indexed_pages"]),
                    int(summary["clause_count"]),
                    1 if summary.get("is_sample") else 0,
                    now,
                ),
            )

    def list_document_history(self, user_id: str, limit: int = 20) -> list[dict[str, Any]]:
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                """
                SELECT * FROM document_history
                WHERE user_id = ?
                ORDER BY updated_at DESC
                LIMIT ?
                """,
                (user_id, limit),
            ).fetchall()
        return [
            {
                "doc_id": r["doc_id"],
                "filename": r["filename"],
                "doc_type": r["doc_type"],
                "doc_label": r["doc_label"],
                "total_pages": r["total_pages"],
                "indexed_pages": r["indexed_pages"],
                "clause_count": r["clause_count"],
                "risk_score": r["risk_score"],
                "risk_level": r["risk_level"],
                "is_sample": bool(r["is_sample"]),
                "updated_at": r["updated_at"],
            }
            for r in rows
        ]

    def delete_document_history(self, user_id: str, doc_id: str) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                "DELETE FROM document_history WHERE user_id = ? AND doc_id = ?",
                (user_id, doc_id),
            )
            conn.execute(
                "DELETE FROM saved_risks WHERE user_id = ? AND doc_id = ?",
                (user_id, doc_id),
            )
            conn.execute(
                "DELETE FROM saved_chats WHERE user_id = ? AND doc_id = ?",
                (user_id, doc_id),
            )

    def save_risk(self, user_id: str, doc_id: str, score: int, level: str, items: list[dict[str, Any]]) -> None:
        now = _utc_now()
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT INTO saved_risks (user_id, doc_id, score, level, items_json, updated_at)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(user_id, doc_id) DO UPDATE SET
                    score = excluded.score,
                    level = excluded.level,
                    items_json = excluded.items_json,
                    updated_at = excluded.updated_at
                """,
                (user_id, doc_id, int(score), level, json.dumps(items), now),
            )
            conn.execute(
                "UPDATE document_history SET risk_score = ?, risk_level = ?, updated_at = ? WHERE user_id = ? AND doc_id = ?",
                (int(score), level, now, user_id, doc_id),
            )

    def get_saved_risk(self, user_id: str, doc_id: str) -> dict[str, Any] | None:
        with self._lock, self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM saved_risks WHERE user_id = ? AND doc_id = ?",
                (user_id, doc_id),
            ).fetchone()
        if row is None:
            return None
        return {
            "ready": True,
            "score": int(row["score"]),
            "level": row["level"],
            "items": json.loads(row["items_json"]),
        }

    def append_chat(self, user_id: str, doc_id: str, question: str, answer: dict[str, Any]) -> None:
        cid = uuid.uuid4().hex[:16]
        now = _utc_now()
        with self._lock, self._connect() as conn:
            conn.execute(
                """
                INSERT INTO saved_chats (id, user_id, doc_id, question, answer_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (cid, user_id, doc_id, question, json.dumps(answer), now),
            )

    def list_chats(self, user_id: str, doc_id: str) -> list[dict[str, Any]]:
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                """
                SELECT * FROM saved_chats
                WHERE user_id = ? AND doc_id = ?
                ORDER BY created_at ASC
                """,
                (user_id, doc_id),
            ).fetchall()
        return [
            {
                "id": r["id"],
                "question": r["question"],
                "answer": json.loads(r["answer_json"]),
                "created_at": r["created_at"],
            }
            for r in rows
        ]

    def clear_chats(self, user_id: str, doc_id: str) -> None:
        with self._lock, self._connect() as conn:
            conn.execute(
                "DELETE FROM saved_chats WHERE user_id = ? AND doc_id = ?",
                (user_id, doc_id),
            )

    @staticmethod
    def _format_user(row: sqlite3.Row | None, *, include_hash: bool = False) -> dict[str, Any] | None:
        if row is None:
            return None
        data: dict[str, Any] = {
            "id": row["id"],
            "name": row["name"],
            "email": row["email"],
            "role": row["role"],
            "preferred_language": row["preferred_language"],
            "created_at": row["created_at"],
        }
        if include_hash:
            data["password_hash"] = row["password_hash"]
        return data
