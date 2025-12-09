# app/core/security.py
from datetime import datetime, timedelta
from typing import Optional

from jose import jwt, JWTError
from passlib.hash import pbkdf2_sha256  # <-- sadece bunu kullanacağız

from app.core.config import settings


def hash_password(password: str) -> str:
    # pbkdf2_sha256 ile şifre hash'leme
    return pbkdf2_sha256.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    # pbkdf2_sha256 ile doğrulama
    return pbkdf2_sha256.verify(plain_password, hashed_password)


def create_access_token(
    subject: str | int, expires_delta: Optional[timedelta] = None
) -> str:
    if isinstance(subject, int):
        subject = str(subject)

    if expires_delta is None:
        expires_delta = timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    expire = datetime.utcnow() + expires_delta
    to_encode = {"sub": subject, "exp": expire}

    encoded_jwt = jwt.encode(
        to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM
    )
    return encoded_jwt


def decode_access_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        return payload.get("sub")
    except JWTError:
        return None
