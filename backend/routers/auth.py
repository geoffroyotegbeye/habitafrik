"""
Authentification email/password — seul mode d'authentification.
"""
import logging
import uuid

from core.auth import hash_password, verify_password, validate_password_strength, _is_sha1_hash
from core.database import get_db
from dependencies.auth import get_current_user
from fastapi import APIRouter, Depends, HTTPException, Request, status
from models.auth import User
from pydantic import BaseModel, EmailStr
from schemas.auth import UserResponse
from services.auth import AuthService
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/auth", tags=["authentication"])

limiter = Limiter(key_func=get_remote_address)


class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AuthResponse(BaseModel):
    token: str
    user_id: str
    email: str
    name: str | None
    role: str


@router.post("/register", response_model=AuthResponse, status_code=201)
@limiter.limit("10/minute")
async def register(request: Request, payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    """Créer un nouveau compte utilisateur."""
    try:
        validate_password_strength(payload.password)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    result = await db.execute(select(User).where(User.email == payload.email))
    if result.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Un compte avec cet email existe déjà")

    user_id = f"local-{uuid.uuid4().hex[:12]}"
    user = User(
        id=user_id,
        email=payload.email,
        name=payload.name,
        role="user",
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    auth_service = AuthService(db)
    token, _, _ = await auth_service.issue_app_token(user=user)

    logger.info("New user registered: %s", user_id)
    return AuthResponse(token=token, user_id=user_id, email=user.email, name=user.name, role=user.role)


@router.post("/login", response_model=AuthResponse)
@limiter.limit("20/minute")
async def login(request: Request, payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Connexion par email/password."""
    result = await db.execute(select(User).where(User.email == payload.email))
    user = result.scalar_one_or_none()

    if not user or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")

    # Migration automatique SHA-1 → bcrypt
    if _is_sha1_hash(user.password_hash):
        user.password_hash = hash_password(payload.password)
        await db.commit()
        logger.info("Migrated password hash to bcrypt for user: %s", user.id)
    auth_service = AuthService(db)
    token, _, _ = await auth_service.issue_app_token(user=user)

    logger.info("User logged in: %s", user.id)
    return AuthResponse(token=token, user_id=user.id, email=user.email, name=user.name, role=user.role)


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: UserResponse = Depends(get_current_user)):
    """Retourne les informations de l'utilisateur connecté."""
    return current_user


@router.post("/logout")
async def logout():
    """Déconnexion — le client doit supprimer le token côté frontend."""
    return {"message": "Déconnecté avec succès"}
