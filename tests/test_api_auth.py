import sys
import time
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from api.auth import (
    create_token,
    decode_token,
    hash_password,
    validate_email,
    validate_password,
    verify_password,
)
from api.db import DocsyStore


def test_password_hash_and_verify():
    pw = "SuperSecure#2026"
    h1 = hash_password(pw)
    h2 = hash_password(pw)
    assert h1 != h2  # unique random salt per hash
    assert verify_password(pw, h1) is True
    assert verify_password("wrong-password", h1) is False
    assert verify_password(pw, "bad$format") is False


def test_email_and_password_validation():
    assert validate_email("  Sumit.Raj@Example.COM ") == "sumit.raj@example.com"
    with pytest.raises(ValueError):
        validate_email("not-an-email")
    with pytest.raises(ValueError):
        validate_password("short")
    assert validate_password("longenough1") == "longenough1"


def test_jwt_roundtrip_and_tamper_rejection():
    secret = b"test-secret-key-bytes-123456"
    token = create_token({"sub": "u_123", "role": "user"}, secret, ttl_seconds=60)
    claims = decode_token(token, secret)
    assert claims["sub"] == "u_123"
    assert claims["role"] == "user"

    # Tampered signature rejected
    with pytest.raises(ValueError):
        decode_token(token[:-2] + "aa", secret)

    # Wrong secret rejected
    with pytest.raises(ValueError):
        decode_token(token, b"other-secret")

    # Expired token rejected
    expired = create_token({"sub": "u_123"}, secret, ttl_seconds=-5)
    with pytest.raises(ValueError):
        decode_token(expired, secret)
    assert time.time() > 0


def test_sqlite_store_user_history_risk_and_chats(tmp_path: Path):
    store = DocsyStore(tmp_path / "test_docsy.db")
    user = store.create_user("Sumit Raj", "sumit@docsy.dev", hash_password("SecurePass123"))
    assert user["email"] == "sumit@docsy.dev"
    assert "password_hash" not in user

    store.upsert_document_history(
        user["id"],
        {
            "doc_id": "abc123",
            "filename": "health.pdf",
            "doc_type": "health_insurance",
            "doc_label": "Health policy",
            "total_pages": 19,
            "indexed_pages": 14,
            "clause_count": 83,
            "is_sample": True,
        },
    )
    store.save_risk(
        user["id"],
        "abc123",
        62,
        "Medium risk",
        [{"id": "waiting", "title": "Waiting period", "severity": "high", "verdict": "risky", "summary": "48 months", "clause": "9.A.2"}],
    )
    store.append_chat(
        user["id"],
        "abc123",
        "Is knee replacement covered?",
        {"text": "Covered after 24 months [9.A.2].", "trust": "high", "top_score": 0.75, "citations": ["9.A.2"]},
    )

    stats = store.get_user_stats(user["id"])
    assert stats == {"documents_analyzed": 1, "risk_scans": 1, "questions_saved": 1}

    docs = store.list_document_history(user["id"])
    assert len(docs) == 1 and docs[0]["risk_score"] == 62
    assert store.get_saved_risk(user["id"], "abc123")["score"] == 62
    assert len(store.list_chats(user["id"], "abc123")) == 1

    store.update_user_profile(user["id"], name="Sumit R.", preferred_language="Hinglish")
    updated = store.get_user_by_id(user["id"])
    assert updated["name"] == "Sumit R." and updated["preferred_language"] == "Hinglish"

    store.delete_document_history(user["id"], "abc123")
    assert store.list_document_history(user["id"]) == []
    assert store.get_saved_risk(user["id"], "abc123") is None
    assert store.list_chats(user["id"], "abc123") == []
