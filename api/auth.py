"""Zero-dependency authentication helpers: scrypt password hashing and HMAC-SHA256 JWT."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
from pathlib import Path
from typing import Any

TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days
GUEST_TTL_SECONDS = 60 * 60 * 24  # 24 hours
EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(encoded: str) -> bytes:
    pad = "=" * (-len(encoded) % 4)
    return base64.urlsafe_b64decode(encoded + pad)


def load_or_create_secret(db_path: Path) -> bytes:
    """Resolve JWT signing key from env, falling back to a persistent random secret file."""
    env_secret = os.getenv("DOCSY_JWT_SECRET", "").strip()
    if env_secret:
        return env_secret.encode("utf-8")

    secret_file = db_path.parent / ".jwt_secret"
    secret_file.parent.mkdir(parents=True, exist_ok=True)
    if secret_file.exists():
        stored = secret_file.read_text(encoding="utf-8").strip()
        if stored:
            return stored.encode("utf-8")

    generated = secrets.token_urlsafe(48)
    try:
        secret_file.write_text(generated, encoding="utf-8")
        try:
            os.chmod(secret_file, 0o600)
        except OSError:
            pass
    except OSError:
        # Read-only filesystem fallback for ephemeral runtime
        return generated.encode("utf-8")
    return generated.encode("utf-8")


def validate_email(email: str) -> str:
    cleaned = email.strip().lower()
    if not EMAIL_RE.match(cleaned) or len(cleaned) > 254:
        raise ValueError("Please enter a valid email address.")
    return cleaned


def validate_password(password: str) -> str:
    if len(password) < 8:
        raise ValueError("Password must be at least 8 characters long.")
    if len(password) > 128:
        raise ValueError("Password must be 128 characters or fewer.")
    return password


def hash_password(password: str) -> str:
    """Hash password with salted scrypt (memory-hard stdlib KDF)."""
    salt = secrets.token_bytes(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=2**14,
        r=8,
        p=1,
        dklen=32,
    )
    return f"scrypt${_b64url_encode(salt)}${_b64url_encode(derived)}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify password against salted scrypt hash using constant-time compare."""
    parts = stored_hash.split("$")
    if len(parts) != 3 or parts[0] != "scrypt":
        return False
    try:
        salt = _b64url_decode(parts[1])
        expected = _b64url_decode(parts[2])
    except Exception:
        return False
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=2**14,
        r=8,
        p=1,
        dklen=len(expected),
    )
    return hmac.compare_digest(derived, expected)


def create_token(
    payload: dict[str, Any],
    secret: bytes,
    ttl_seconds: int = TOKEN_TTL_SECONDS,
) -> str:
    """Issue a compact HS256 JWT token."""
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    body = {**payload, "iat": now, "exp": now + ttl_seconds}
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    body_b64 = _b64url_encode(json.dumps(body, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{body_b64}".encode("ascii")
    sig = hmac.new(secret, signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{body_b64}.{_b64url_encode(sig)}"


def decode_token(token: str, secret: bytes) -> dict[str, Any]:
    """Validate HS256 JWT signature and expiration; raise ValueError on any failure."""
    parts = token.strip().split(".")
    if len(parts) != 3:
        raise ValueError("Malformed token.")
    header_b64, body_b64, sig_b64 = parts
    signing_input = f"{header_b64}.{body_b64}".encode("ascii")
    expected_sig = hmac.new(secret, signing_input, hashlib.sha256).digest()
    try:
        provided_sig = _b64url_decode(sig_b64)
        header = json.loads(_b64url_decode(header_b64).decode("utf-8"))
        body = json.loads(_b64url_decode(body_b64).decode("utf-8"))
    except Exception as exc:
        raise ValueError("Invalid token encoding.") from exc

    if header.get("alg") != "HS256":
        raise ValueError("Unsupported token algorithm.")
    if not hmac.compare_digest(expected_sig, provided_sig):
        raise ValueError("Invalid token signature.")
    exp = body.get("exp")
    if not isinstance(exp, (int, float)) or int(exp) < int(time.time()):
        raise ValueError("Session expired. Please sign in again.")
    return body
