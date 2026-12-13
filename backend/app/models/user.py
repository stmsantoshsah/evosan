from datetime import UTC, datetime
from typing import Annotated

from bson import ObjectId
from pydantic import (
    BaseModel,
    BeforeValidator,
    ConfigDict,
    EmailStr,
    Field,
    PlainSerializer,
    WithJsonSchema,
)

# Pydantic v2 compatible PyObjectId
PyObjectId = Annotated[
    str,
    BeforeValidator(lambda x: str(x) if isinstance(x, ObjectId) else x),
    PlainSerializer(lambda x: str(x), return_type=str),
    WithJsonSchema({"type": "string"}, mode="validation"),
]


class UserBase(BaseModel):
    model_config = ConfigDict(arbitrary_types_allowed=True, populate_by_name=True)
    email: EmailStr
    full_name: str | None = None
    is_active: bool | None = True


class UserCreate(UserBase):
    password: str = Field(..., min_length=6, max_length=72)


class UserInDB(UserBase):
    id: PyObjectId | None = Field(default=None, alias="_id")
    hashed_password: str
    role: str = "ENGINEER"
    created_at: datetime = Field(default_factory=lambda: datetime.now(UTC))
    reset_token: str | None = None
    reset_token_expiry: datetime | None = None


class UserUpdate(BaseModel):
    full_name: str | None = None
    bio: str | None = None
    specialization: str | None = None
    avatar_url: str | None = None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=6, max_length=72)


class UserResponse(BaseModel):
    id: str
    email: EmailStr
    name: str | None = None
    full_name: str | None = None
    role: str = "ENGINEER"  # Default role
    joinedAt: datetime = Field(default_factory=lambda: datetime.now(UTC))
    bio: str | None = None
    specialization: str | None = None
    avatarUrl: str | None = None

    # Allow extra fields if DB has more
    model_config = ConfigDict(populate_by_name=True)

    @classmethod
    def from_mongo(cls, data: dict):
        """Helper to convert MongoDB document without mutating the input dict."""
        if not data:
            return data

        user_id = data.get("_id")
        full_name = data.get("full_name") or data.get("name") or "Unknown User"
        return cls(
            id=str(user_id),
            email=data.get("email"),
            name=full_name,
            full_name=full_name,
            role=data.get("role", "ENGINEER"),
            joinedAt=data.get("created_at") or datetime.now(UTC),
            bio=data.get("bio"),
            specialization=data.get("specialization"),
            avatarUrl=data.get("avatar_url"),
        )
