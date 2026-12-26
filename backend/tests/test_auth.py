from datetime import datetime, timedelta, timezone
import uuid

import jwt

from backend.auth.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from backend.config import get_secret_token


def test_password_hash_round_trip():
    encoded = hash_password("correct horse battery staple")

    assert encoded != "correct horse battery staple"
    assert verify_password("correct horse battery staple", encoded)
    assert not verify_password("wrong password", encoded)


def test_access_token_round_trip():
    user_id = uuid.uuid4()
    token = create_access_token(user_id, "student")
    payload = decode_access_token(token)

    assert payload["sub"] == str(user_id)
    assert payload["role"] == "student"


def test_expired_access_token_is_rejected():
    token = jwt.encode(
        {
            "sub": str(uuid.uuid4()),
            "role": "student",
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        get_secret_token(),
        algorithm="HS256",
    )

    try:
        decode_access_token(token)
    except Exception as exc:
        assert exc.__class__.__name__ == "AuthenticationError"
    else:
        raise AssertionError("Expired token was accepted")
