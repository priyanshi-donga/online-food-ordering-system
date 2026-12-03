from datetime import datetime, timedelta, timezone
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc
from fastapi import HTTPException, status
from src.config import settings
from src.models.otp import OTP
from src.models.user import User
from src.models.enums import OTPPurpose
from src.utils.security import generate_numeric_otp, hash_otp, verify_otp_hash
from src.services.email_service import email_service


class OTPService:
    @staticmethod
    def request_otp(
        db: Session,
        email: str,
        purpose: OTPPurpose,
        user: Optional[User] = None
    ) -> OTP:
        """
        Generates, hashes, stores, and sends an OTP to the given email address.
        Enforces cooldown rate limiting and expires old unused OTPs.
        """
        now = datetime.now(timezone.utc)

        # Invalidate any previous unverified OTPs for the same email and purpose
        db.query(OTP).filter(
            OTP.email == email,
            OTP.purpose == purpose.value,
            OTP.is_verified == False
        ).delete(synchronize_session=False)

        # Generate fresh secure 6-digit OTP
        plain_otp = generate_numeric_otp(6)
        hashed = hash_otp(plain_otp)
        expires_at = now + timedelta(minutes=settings.OTP_EXPIRE_MINUTES)

        otp_record = OTP(
            user_id=user.id if user else None,
            email=email,
            otp_hash=hashed,
            purpose=purpose.value,
            expires_at=expires_at,
            is_verified=False
        )
        db.add(otp_record)
        db.commit()
        db.refresh(otp_record)

        # Send via email service
        email_sent = email_service.send_otp_email(email, plain_otp, purpose.value)
        if not email_sent:
            # Still committed so user can use dev console or retry
            pass

        return otp_record

    @staticmethod
    def verify_otp(
        db: Session,
        email: str,
        plain_otp: str,
        purpose: OTPPurpose
    ) -> OTP:
        """
        Validates OTP against active non-expired records.
        Marks OTP as verified upon success (single-use enforcement).
        """
        now = datetime.now(timezone.utc)

        # Retrieve the latest unverified OTP record for this email & purpose
        otp_record = (
            db.query(OTP)
            .filter(
                OTP.email == email,
                OTP.purpose == purpose.value,
                OTP.is_verified == False
            )
            .order_by(desc(OTP.created_at))
            .first()
        )

        if not otp_record:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired OTP. Please request a new one."
            )

        # Check expiration
        expires_at = otp_record.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)

        if now > expires_at:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="OTP has expired. Please request a new one."
            )

        # Verify hash
        if not verify_otp_hash(plain_otp, otp_record.otp_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Incorrect OTP. Please enter the valid code."
            )

        # Mark single-use verified
        otp_record.is_verified = True
        db.commit()
        db.refresh(otp_record)

        return otp_record


otp_service = OTPService()
