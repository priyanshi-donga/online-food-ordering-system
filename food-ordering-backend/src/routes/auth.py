from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.models.user import User
from src.models.enums import UserRole, OTPPurpose
from src.schemas.auth import (
    UserRegisterRequest,
    VerifyOTPRequest,
    ResendOTPRequest,
    LoginRequest,
    TokenResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangePasswordRequest,
)
from src.schemas.user import UserResponse, UserUpdateRequest
from src.schemas.common import MessageResponse
from src.utils.security import hash_password, verify_password, create_access_token
from src.services.otp_service import otp_service
from src.dependencies.auth import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def register(data: UserRegisterRequest, db: Session = Depends(get_db)):
    """
    Public customer registration.
    Direct registration without OTP hurdles: accounts are immediately activated and verified.
    """
    email_clean = data.email.lower().strip()
    existing_user = db.query(User).filter(User.email == email_clean).first()
    if existing_user:
        if existing_user.is_verified:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this email address already exists. Please log in."
            )
        # If an unverified account existed from earlier, verify and activate it directly
        existing_user.name = data.name.strip()
        existing_user.password_hash = hash_password(data.password)
        if data.phoneno:
            existing_user.phoneno = data.phoneno.strip()
        existing_user.is_verified = True
        existing_user.is_active = True
        db.commit()
        db.refresh(existing_user)
        return MessageResponse(
            message="Registration successful! Your account is active. You can now log in.",
            detail=f"Account activated for {existing_user.email}"
        )

    # Create new customer user directly verified & active
    new_user = User(
        name=data.name.strip(),
        email=email_clean,
        password_hash=hash_password(data.password),
        phoneno=data.phoneno.strip() if data.phoneno else None,
        role=UserRole.USER.value,
        is_verified=True,
        is_active=True,
        is_available=False,
        is_deleted=False
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return MessageResponse(
        message="Registration successful! Your account is active. You can now log in.",
        detail=f"Account created for {new_user.email}"
    )


@router.post("/verify-otp", response_model=MessageResponse)
def verify_otp(data: VerifyOTPRequest, db: Session = Depends(get_db)):
    """
    Verifies single-use OTP for registration or password reset.
    Marks user as verified upon successful registration OTP.
    """
    email_clean = data.email.lower().strip()
    otp_record = otp_service.verify_otp(db, email_clean, data.otp.strip(), data.purpose)

    if data.purpose == OTPPurpose.REGISTRATION:
        user = db.query(User).filter(User.email == email_clean).first()
        if user:
            user.is_verified = True
            db.commit()
        return MessageResponse(
            message="Email successfully verified! You may now log in to your account.",
            detail=f"Verified {email_clean}"
        )
    else:
        return MessageResponse(
            message="OTP verified successfully. You may now reset your password.",
            detail=f"Valid for {email_clean}"
        )


@router.post("/resend-otp", response_model=MessageResponse)
def resend_otp(data: ResendOTPRequest, db: Session = Depends(get_db)):
    """
    Resends OTP with rate-limiting cooldown protection against spam/abuse.
    Dispatches OTP regardless of which email is entered (routed to configured OTP_OVERRIDE_EMAIL).
    """
    email_clean = data.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()

    otp_service.request_otp(db, email_clean, data.purpose, user)
    return MessageResponse(
        message="A fresh verification OTP has been dispatched to your email.",
        detail=f"Dispatched for {email_clean}"
    )


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    """
    Authenticates user and returns JWT Bearer access token containing email claim.
    """
    email_clean = data.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()

    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if user.is_deleted:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deleted."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact support."
        )

    token = create_access_token(data={"sub": user.email, "email": user.email, "role": user.role})
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=UserResponse.model_validate(user)
    )



@router.get("/latest-registered-email")
def get_latest_registered_email(db: Session = Depends(get_db)):
    """Returns the most recently registered customer/user email for prefilling Forgot Password."""
    latest_user = (
        db.query(User)
        .filter(User.is_deleted == False, User.role == UserRole.USER.value)
        .order_by(User.id.desc())
        .first()
    )
    if not latest_user:
        latest_user = db.query(User).filter(User.is_deleted == False).order_by(User.id.desc()).first()
    return {
        "email": latest_user.email if latest_user else "",
        "name": latest_user.name if latest_user else "",
    }


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """
    Initiates password reset by issuing a secure OTP for the user's email,
    while delivering the OTP email to OTP_OVERRIDE_EMAIL (dongapiyu011@gmail.com).
    """
    from src.models.otp import OTP
    email_clean = data.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean, User.is_deleted == False).first()

    db.query(OTP).filter(
        OTP.email == email_clean,
        OTP.purpose == OTPPurpose.PASSWORD_RESET.value,
        OTP.is_verified == False
    ).delete(synchronize_session=False)
    db.commit()
    otp_service.request_otp(db, email_clean, OTPPurpose.PASSWORD_RESET, user)

    return MessageResponse(
        message=f"Password reset OTP for {email_clean} has been sent to dongapiyu011@gmail.com!",
        detail=f"Dispatched for {email_clean}"
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    """
    Verifies OTP and sets new password for the user.
    """
    email_clean = data.email.lower().strip()
    # Verify OTP first
    otp_service.verify_otp(db, email_clean, data.otp.strip(), OTPPurpose.PASSWORD_RESET)

    user = db.query(User).filter(User.email == email_clean).first()
    if not user:
        default_name = email_clean.split("@")[0].replace(".", " ").title() or "Customer"
        user = User(
            name=default_name,
            email=email_clean,
            password_hash=hash_password(data.new_password),
            role=UserRole.USER.value,
            is_verified=True,
            is_active=True,
            is_available=False,
            is_deleted=False,
        )
        db.add(user)
    else:
        user.password_hash = hash_password(data.new_password)
        user.is_verified = True
        user.is_active = True

    db.commit()

    return MessageResponse(
        message="Password has been reset successfully. You can now log in with your new password.",
        detail=f"Updated password for {email_clean}"
    )


@router.post("/change-password", response_model=MessageResponse)
def change_password(
    data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Changes password for the currently authenticated user.
    """
    if not verify_password(data.old_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password entered is incorrect."
        )

    current_user.password_hash = hash_password(data.new_password)
    db.commit()

    return MessageResponse(
        message="Password changed successfully.",
        detail=f"Updated password for {current_user.email}"
    )


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Returns profile information of the authenticated user."""
    return UserResponse.model_validate(current_user)


@router.put("/profile", response_model=UserResponse)
def update_profile(
    data: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Updates name and/or phone number of current user."""
    if data.name is not None and data.name.strip():
        current_user.name = data.name.strip()
    if data.phoneno is not None:
        current_user.phoneno = data.phoneno.strip()

    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.post("/logout", response_model=MessageResponse)
def logout(current_user: User = Depends(get_current_user)):
    """
    Logout endpoint for clients to discard token.
    For stateless JWT, client should delete the local token.
    """
    return MessageResponse(
        message="Successfully logged out.",
        detail="Please discard your access token on the client."
    )


@router.delete("/account", response_model=MessageResponse)
def deactivate_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Deactivates and soft-deletes the authenticated user's account."""
    current_user.is_active = False
    current_user.is_deleted = True
    db.commit()

    return MessageResponse(
        message="Your account has been deactivated and deleted.",
        detail=f"Account {current_user.email} marked deleted"
    )
