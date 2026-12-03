"""Safe CLI script to create an initial system administrator.
Usage:
    python -m src.scripts.create_admin --email admin@example.com --name "System Admin" --password "StrongPass123"
"""
import argparse
import sys
from src.database.database import SessionLocal
from src.models.user import User
from src.models.enums import UserRole
from src.utils.security import hash_password


def create_admin(email: str, name: str, password: str, phoneno: str = None):
    db = SessionLocal()
    try:
        clean_email = email.lower().strip()
        existing = db.query(User).filter(User.email == clean_email).first()
        if existing:
            if existing.role == UserRole.ADMIN.value:
                print(f"User {clean_email} already exists and is already an Admin.")
                return
            existing.role = UserRole.ADMIN.value
            existing.is_verified = True
            existing.is_active = True
            db.commit()
            print(f"Successfully promoted existing user {clean_email} to Admin!")
            return

        admin_user = User(
            name=name.strip(),
            email=clean_email,
            password_hash=hash_password(password),
            phoneno=phoneno.strip() if phoneno else None,
            role=UserRole.ADMIN.value,
            is_verified=True,
            is_active=True,
            is_available=False,
            is_deleted=False
        )
        db.add(admin_user)
        db.commit()
        db.refresh(admin_user)
        print(f"Admin user created successfully! ID: {admin_user.id}, Email: {admin_user.email}")
    except Exception as e:
        db.rollback()
        print(f"Error creating admin: {e}", file=sys.stderr)
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create a verified system administrator user safely.")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--name", default="Super Admin", help="Admin full name")
    parser.add_argument("--password", required=True, help="Strong password for admin account")
    parser.add_argument("--phone", default=None, help="Optional contact phone number")

    args = parser.parse_args()
    create_admin(args.email, args.name, args.password, args.phone)
