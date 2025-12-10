# app/schemas/auth.py
from pydantic import BaseModel

from app.schemas.user import (
    UserCreate,
    UserLogin,
    UserRead,
    Token as BaseToken,
)


# Register ve Login payload'ları aslında user şemalarının aynısı
class RegisterPayload(UserCreate):
    # UserCreate: email, full_name, password
    pass


class LoginPayload(UserLogin):
    # UserLogin: email, password
    pass


class TokenResponse(BaseToken):
    """
    Login dönüşü:
      - access_token
      - token_type
      - user (UserRead)
    """
    user: UserRead
