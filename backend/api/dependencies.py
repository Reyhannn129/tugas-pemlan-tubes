from fastapi import Depends
from sqlalchemy.orm import Session

from backend.auth.security import get_current_user
from backend.data_access.database import get_db
from backend.models import User


def db_session(db: Session = Depends(get_db)) -> Session:
    return db


def current_user(user: User = Depends(get_current_user)) -> User:
    return user
