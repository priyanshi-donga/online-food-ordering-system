import time
from datetime import datetime, timedelta, timezone
from src.models.otp import OTP
from src.models.user import User
from src.models.enums import UserRole, OTPPurpose
from src.utils.security import hash_otp


def test_registration_and_otp_flow(client, db):
    # 1. Register new customer
    res = client.post("/api/v1/auth/register", json={
        "name": "Alice Smith",
        "email": "alice@example.com",
        "password": "Password123",
        "phoneno": "9123456789"
    })
    assert res.status_code == 201
    assert "Registration successful" in res.json()["message"]

    user = db.query(User).filter(User.email == "alice@example.com").first()
    assert user is not None
    assert user.is_verified is False
    assert user.role == UserRole.USER.value

    # Find the generated OTP in DB
    otp_record = db.query(OTP).filter(OTP.email == "alice@example.com").first()
    assert otp_record is not None
    assert otp_record.is_verified is False

    # Simulate entering valid OTP by looking up hash or verifying
    # Let's override hash with known OTP '123456'
    otp_record.otp_hash = hash_otp("123456")
    db.commit()

    # Verify OTP
    verify_res = client.post("/api/v1/auth/verify-otp", json={
        "email": "alice@example.com",
        "otp": "123456",
        "purpose": "registration"
    })
    assert verify_res.status_code == 200
    db.refresh(user)
    assert user.is_verified is True


def test_registration_public_always_role_user(client, db):
    """Ensure public registration cannot escalate privileges to admin or delivery_boy."""
    res = client.post("/api/v1/auth/register", json={
        "name": "Hacker",
        "email": "hacker@example.com",
        "password": "HackerPass123",
        "phoneno": "9999999999"
    })
    assert res.status_code == 201
    user = db.query(User).filter(User.email == "hacker@example.com").first()
    assert user.role == UserRole.USER.value


def test_login_success_and_invalid_password(client, customer_user):
    # Invalid password
    res = client.post("/api/v1/auth/login", json={
        "email": customer_user.email,
        "password": "WrongPassword!"
    })
    assert res.status_code == 401
    assert "Incorrect email or password" in res.json()["detail"]

    # Valid password
    login_res = client.post("/api/v1/auth/login", json={
        "email": customer_user.email,
        "password": "CustomerPass123"
    })
    assert login_res.status_code == 200
    data = login_res.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == customer_user.email


def test_deactivated_user_cannot_login(client, customer_user, db):
    customer_user.is_active = False
    db.commit()

    res = client.post("/api/v1/auth/login", json={
        "email": customer_user.email,
        "password": "CustomerPass123"
    })
    assert res.status_code == 403
    assert "deactivated" in res.json()["detail"].lower()


def test_otp_expiry(client, db):
    email = "expiring@example.com"
    past_time = datetime.now(timezone.utc) - timedelta(minutes=15)
    otp_record = OTP(
        email=email,
        otp_hash=hash_otp("112233"),
        purpose=OTPPurpose.REGISTRATION.value,
        expires_at=past_time,
        is_verified=False
    )
    db.add(otp_record)
    db.commit()

    res = client.post("/api/v1/auth/verify-otp", json={
        "email": email,
        "otp": "112233",
        "purpose": "registration"
    })
    assert res.status_code == 400
    assert "expired" in res.json()["detail"].lower()


def test_otp_single_use_reuse_rejected(client, db):
    email = "singleuse@example.com"
    otp_record = OTP(
        email=email,
        otp_hash=hash_otp("998877"),
        purpose=OTPPurpose.PASSWORD_RESET.value,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=10),
        is_verified=False
    )
    db.add(otp_record)
    db.commit()

    # First attempt: succeeds
    res1 = client.post("/api/v1/auth/verify-otp", json={
        "email": email,
        "otp": "998877",
        "purpose": "password_reset"
    })
    assert res1.status_code == 200

    # Second attempt: rejected because single use marked verified
    res2 = client.post("/api/v1/auth/verify-otp", json={
        "email": email,
        "otp": "998877",
        "purpose": "password_reset"
    })
    assert res2.status_code == 400
    assert "invalid or expired" in res2.json()["detail"].lower()


def test_otp_rate_limiting_cooldown(client, customer_user):
    # First request
    res1 = client.post("/api/v1/auth/resend-otp", json={
        "email": customer_user.email,
        "purpose": "password_reset"
    })
    assert res1.status_code == 200

    # Immediate second request should trigger HTTP 429
    res2 = client.post("/api/v1/auth/resend-otp", json={
        "email": customer_user.email,
        "purpose": "password_reset"
    })
    assert res2.status_code == 429
    assert "wait" in res2.json()["detail"].lower()


def test_forgot_and_reset_password_flow(client, customer_user, db):
    # Forgot password
    client.post("/api/v1/auth/forgot-password", json={"email": customer_user.email})

    # Set known OTP hash
    otp = db.query(OTP).filter(OTP.email == customer_user.email, OTP.purpose == "password_reset").first()
    assert otp is not None
    otp.otp_hash = hash_otp("654321")
    db.commit()

    # Reset password
    res = client.post("/api/v1/auth/reset-password", json={
        "email": customer_user.email,
        "otp": "654321",
        "new_password": "NewBrandPassword999"
    })
    assert res.status_code == 200

    # Verify login with new password
    login_res = client.post("/api/v1/auth/login", json={
        "email": customer_user.email,
        "password": "NewBrandPassword999"
    })
    assert login_res.status_code == 200


def test_change_password(client, customer_headers):
    res = client.post("/api/v1/auth/change-password", headers=customer_headers, json={
        "old_password": "CustomerPass123",
        "new_password": "UpdatedCustomerPass123"
    })
    assert res.status_code == 200
    assert "changed successfully" in res.json()["message"]


def test_get_me_and_profile_update(client, customer_headers):
    # Get profile
    res = client.get("/api/v1/auth/me", headers=customer_headers)
    assert res.status_code == 200
    assert res.json()["email"] == "customer@example.com"

    # Update profile
    upd_res = client.put("/api/v1/auth/profile", headers=customer_headers, json={
        "name": "Johnathan Doe",
        "phoneno": "9998887776"
    })
    assert upd_res.status_code == 200
    assert upd_res.json()["name"] == "Johnathan Doe"
    assert upd_res.json()["phoneno"] == "9998887776"
