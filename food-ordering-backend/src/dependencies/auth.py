from typing import List, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.models.user import User
from src.models.enums import UserRole
from src.utils.security import decode_access_token

# Standard HTTP Bearer scheme for Swagger UI (Value: <JWT Token>)
http_bearer = HTTPBearer(auto_error=True)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(http_bearer),
    db: Session = Depends(get_db)
) -> User:
    token = credentials.credentials
    """
    Extracts and validates the JWT Bearer token using consistent email claim.
    Verifies user exists, is active, and is not soft-deleted.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials or token expired.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    payload = decode_access_token(token)
    if payload is None:
        raise credentials_exception

    email: Optional[str] = payload.get("email") or payload.get("sub")
    if not email:
        raise credentials_exception

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User associated with this token does not exist.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if user.is_deleted:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This user account has been deleted."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact support."
        )

    return user


def get_current_verified_user(
    current_user: User = Depends(get_current_user)
) -> User:
    """Ensures user has completed email OTP verification."""
    if not current_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email address not verified. Please verify your account via OTP."
        )
    return current_user


def require_role(allowed_roles: List[UserRole]):
    """
    Role-based authorization dependency factory.
    Enforces that current user possesses at least one of the allowed roles.
    """
    def role_checker(current_user: User = Depends(get_current_verified_user)) -> User:
        user_role_str = current_user.role
        allowed_str_roles = [r.value for r in allowed_roles]

        if user_role_str not in allowed_str_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access forbidden: requires one of roles {allowed_str_roles}."
            )
        return current_user

    return role_checker


# Convenient pre-configured role dependencies
require_admin = require_role([UserRole.ADMIN])
require_delivery_boy = require_role([UserRole.DELIVERY_BOY])
require_customer = require_role([UserRole.USER])
require_staff_or_admin = require_role([UserRole.ADMIN, UserRole.DELIVERY_BOY])
