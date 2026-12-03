from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, ConfigDict
from src.models.enums import UserRole


class UserBase(BaseModel):
    name: str
    email: EmailStr
    phoneno: Optional[str] = None


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    phoneno: Optional[str] = None
    role: UserRole
    is_verified: bool
    is_active: bool
    is_available: bool
    is_deleted: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class UserUpdateRequest(BaseModel):
    name: Optional[str] = None
    phoneno: Optional[str] = None


class AdminUserUpdateRequest(BaseModel):
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None
    is_available: Optional[bool] = None
