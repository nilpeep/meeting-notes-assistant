# app/db/base.py
from app.db.session import Base  # noqa

# Modeller buraya import edilecek ki Alembic görsün
from app.models.user import User  # noqa
# ileride: Session, Transcript, Note, Audio...
