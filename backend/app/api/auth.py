# backend/app/api/auth.py
import re
import secrets
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.config import settings
from app.core.security import create_access_token, get_password_hash, verify_password
from app.db.database import get_database
from app.models.user import (
    ForgotPasswordRequest,
    ResetPasswordRequest,
    UserCreate,
    UserResponse,
    UserUpdate,
)
from app.services.email import send_password_reset_email

router = APIRouter()


def _normalize_email(email: str) -> str:
    return email.strip().lower()


async def _find_user_by_email(db: AsyncIOMotorDatabase, email: str) -> dict | None:
    normalized = _normalize_email(email)
    user = await db["users"].find_one({"email": normalized})
    if user:
        return user
    # Fallback for legacy accounts stored with mixed-case emails
    return await db["users"].find_one(
        {"email": {"$regex": f"^{re.escape(normalized)}$", "$options": "i"}}
    )


@router.post(
    "/signup", response_model=UserResponse, status_code=status.HTTP_201_CREATED
)
async def signup(user_in: UserCreate, db: AsyncIOMotorDatabase = Depends(get_database)):
    normalized_email = _normalize_email(user_in.email)
    existing_user = await _find_user_by_email(db, normalized_email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User with this email already exists",
        )

    user_dict = user_in.model_dump()
    password = user_dict.pop("password")
    user_dict["email"] = normalized_email
    user_dict["hashed_password"] = get_password_hash(password)
    user_dict["role"] = "ENGINEER"
    user_dict["created_at"] = datetime.now(UTC)

    new_user = await db["users"].insert_one(user_dict)
    created_user = await db["users"].find_one({"_id": new_user.inserted_id})

    return UserResponse.from_mongo(created_user)


@router.post("/login")
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    user = await _find_user_by_email(db, form_data.username)
    if not user or not verify_password(
        form_data.password, user.get("hashed_password", "")
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if user.get("is_active") is False:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated",
        )

    canonical_email = _normalize_email(user["email"])
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        subject=canonical_email, expires_delta=access_token_expires
    )

    user_response = UserResponse.from_mongo(user)
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": user_response.model_dump(mode="json"),
    }


# --- AUTH DEPENDENCIES & PROFILE ENDPOINTS ---

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        email: str | None = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError as e:
        raise credentials_exception from e

    user = await _find_user_by_email(db, email)
    if user is None or user.get("is_active") is False:
        raise credentials_exception
    return user


@router.get("/me", response_model=UserResponse)
async def read_users_me(current_user=Depends(get_current_user)):
    """
    Fetch the current logged-in user's profile.
    Used for session verification and the Player Card / RPG Sheet.
    """
    return UserResponse.from_mongo(current_user)


@router.patch("/me", response_model=UserResponse)
async def update_user_me(
    user_update: UserUpdate,
    current_user=Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """
    Update profile fields (bio, specialization, etc.)
    """
    update_data = user_update.model_dump(exclude_unset=True)

    if update_data:
        await db["users"].update_one(
            {"_id": current_user["_id"]}, {"$set": update_data}
        )

    updated_user = await db["users"].find_one({"_id": current_user["_id"]})
    return UserResponse.from_mongo(updated_user)


@router.post("/forgot-password")
async def forgot_password(
    payload: ForgotPasswordRequest,
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """
    Send a password reset email to the user.
    """
    user = await _find_user_by_email(db, payload.email)
    if not user:
        # Return success even if user doesn't exist to avoid email enumeration
        return {
            "message": "If this email is registered, you will receive a reset link shortly."
        }

    token = secrets.token_urlsafe(32)
    expiry = datetime.now(UTC) + timedelta(hours=1)

    await db["users"].update_one(
        {"_id": user["_id"]},
        {"$set": {"reset_token": token, "reset_token_expiry": expiry}},
    )

    send_password_reset_email(user["email"], token)

    return {
        "message": "If this email is registered, you will receive a reset link shortly."
    }


@router.post("/reset-password")
async def reset_password(
    payload: ResetPasswordRequest,
    db: AsyncIOMotorDatabase = Depends(get_database),
):
    """
    Reset password using a valid token.
    """
    user = await db["users"].find_one(
        {
            "reset_token": payload.token,
            "reset_token_expiry": {"$gt": datetime.now(UTC)},
        }
    )

    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token",
        )

    hashed_password = get_password_hash(payload.new_password)
    await db["users"].update_one(
        {"_id": user["_id"]},
        {
            "$set": {"hashed_password": hashed_password},
            "$unset": {"reset_token": "", "reset_token_expiry": ""},
        },
    )

    return {"message": "Password updated successfully"}
