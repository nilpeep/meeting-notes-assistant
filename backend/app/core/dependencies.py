# app/core/dependencies.py
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.models.user import User

# create_access_token'de hangi URL'i kullandıysak buraya da onu veririz.
# Bizim login endpoint'imiz: POST /api/v1/auth/login
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

# Farklı isimlendirmelere dayanıklı olsun diye getattr kullanalım
SECRET_KEY = getattr(settings, "JWT_SECRET_KEY", getattr(settings, "SECRET_KEY", "CHANGE_ME"))
ALGORITHM = getattr(settings, "JWT_ALGORITHM", getattr(settings, "ALGORITHM", "HS256"))


def get_current_user(
    db: Annotated[Session, Depends(get_db)],
    token: Annotated[str, Depends(oauth2_scheme)],
) -> User:
    """
    Authorization: Bearer <token> header'ından gelen JWT'yi doğrular
    ve ilişkili User objesini döner. Aksi halde 401 fırlatır.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        sub = payload.get("sub")
        if sub is None:
            raise credentials_exception
        try:
            user_id = int(sub)
        except (TypeError, ValueError):
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise credentials_exception

    return user
