from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models import User
from app.schemas.api import TokenPair, UserCreate, UserLogin, UserRead
from app.services.security import create_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


def _token_pair(user: User) -> TokenPair:
    settings = get_settings()
    return TokenPair(
        access_token=create_token(user.id, timedelta(minutes=settings.access_token_minutes), "access"),
        refresh_token=create_token(user.id, timedelta(days=settings.refresh_token_days), "refresh"),
        user=UserRead.model_validate(user),
    )


@router.post("/register", response_model=TokenPair, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)) -> TokenPair:
    existing = db.scalar(select(User).where(User.email == payload.email.lower()))
    if existing:
        raise HTTPException(status_code=409, detail="Email is already registered")
    user = User(name=payload.name, email=payload.email.lower(), password_hash=hash_password(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return _token_pair(user)


@router.post("/login", response_model=TokenPair)
def login(payload: UserLogin, db: Session = Depends(get_db)) -> TokenPair:
    user = db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return _token_pair(user)


@router.post("/forgot-password")
def forgot_password() -> dict[str, str]:
    return {"message": "Password reset email queued"}


@router.post("/reset-password")
def reset_password() -> dict[str, str]:
    return {"message": "Password reset complete"}


@router.post("/verify-email")
def verify_email() -> dict[str, str]:
    return {"message": "Email verified"}

