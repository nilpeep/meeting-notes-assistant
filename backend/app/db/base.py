# app/db/base.py
from app.db.session import Base  # noqa

# Modeller buraya import edilecek ki Alembic görsün
from app.models.user import User  # noqa
# ileride: Session, Transcript, Note, Audio...

from app.db.session import Base  # noqa

from app.models.user import User  # noqa
from app.models.session import Session  # noqa
# ileride: Transcript, Note, Audio vs.
