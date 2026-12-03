import os
import pytest
from decimal import Decimal
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from fastapi.testclient import TestClient

# Set testing environment variables before importing app
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["SECRET_KEY"] = "test-secret-key-at-least-32-characters-long-12345"
os.environ["OTP_RESEND_COOLDOWN_SECONDS"] = "2"
os.environ["OTP_EXPIRE_MINUTES"] = "5"
os.environ["DELIVERY_CITY"] = "Surat"
os.environ["DELIVERY_STATE"] = "Gujarat"

from src.models import (
    Base, User, Category, Food, Address, Cart, CartItem, Order, OrderItem,
    Payment, Delivery, Review, OTP
)
from src.models.enums import UserRole, OrderStatus, PaymentStatus, PaymentMethod, DeliveryStatus
from src.database.database import get_db
from src.main import app
from src.utils.security import hash_password, create_access_token

# In-memory SQLite engine for tests with StaticPool
TEST_SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    TEST_SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function")
def db():
    """Creates a fresh, isolated database schema for each test."""
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db):
    """Test client with get_db overridden to use test session."""
    def override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def customer_user(db):
    """Creates a verified customer user."""
    user = User(
        name="John Doe",
        email="customer@example.com",
        password_hash=hash_password("CustomerPass123"),
        phoneno="9876543210",
        role=UserRole.USER.value,
        is_verified=True,
        is_active=True,
        is_available=False,
        is_deleted=False
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture
def customer_headers(customer_user):
    token = create_access_token(data={"sub": customer_user.email, "email": customer_user.email, "role": customer_user.role})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def admin_user(db):
    """Creates a system administrator."""
    admin = User(
        name="Admin Boss",
        email="admin@example.com",
        password_hash=hash_password("AdminPass123"),
        phoneno="9876500000",
        role=UserRole.ADMIN.value,
        is_verified=True,
        is_active=True,
        is_available=False,
        is_deleted=False
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin


@pytest.fixture
def admin_headers(admin_user):
    token = create_access_token(data={"sub": admin_user.email, "email": admin_user.email, "role": admin_user.role})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def delivery_boy_1(db):
    """Creates an active, available delivery boy 1."""
    boy = User(
        name="Ramesh Kumar",
        email="delivery1@example.com",
        password_hash=hash_password("DeliveryPass123"),
        phoneno="9876511111",
        role=UserRole.DELIVERY_BOY.value,
        is_verified=True,
        is_active=True,
        is_available=True,
        is_deleted=False
    )
    db.add(boy)
    db.commit()
    db.refresh(boy)
    return boy


@pytest.fixture
def delivery_boy_headers_1(delivery_boy_1):
    token = create_access_token(data={"sub": delivery_boy_1.email, "email": delivery_boy_1.email, "role": delivery_boy_1.role})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def delivery_boy_2(db):
    """Creates an active, available delivery boy 2."""
    boy = User(
        name="Suresh Patel",
        email="delivery2@example.com",
        password_hash=hash_password("DeliveryPass123"),
        phoneno="9876522222",
        role=UserRole.DELIVERY_BOY.value,
        is_verified=True,
        is_active=True,
        is_available=True,
        is_deleted=False
    )
    db.add(boy)
    db.commit()
    db.refresh(boy)
    return boy


@pytest.fixture
def delivery_boy_headers_2(delivery_boy_2):
    token = create_access_token(data={"sub": delivery_boy_2.email, "email": delivery_boy_2.email, "role": delivery_boy_2.role})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def sample_category(db):
    cat = Category(
        name="South Indian",
        description="Fresh dosas and idlis",
        is_active=True
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@pytest.fixture
def sample_food(db, sample_category):
    food = Food(
        category_id=sample_category.id,
        name="Masala Dosa",
        description="Crispy rice crepe with potato filling",
        price=Decimal("120.00"),
        is_available=True,
        is_deleted=False
    )
    db.add(food)
    db.commit()
    db.refresh(food)
    return food


@pytest.fixture
def sample_address(db, customer_user):
    addr = Address(
        user_id=customer_user.id,
        address="Flat 402, Royal Residency, Ring Road",
        city="Surat",
        state="Gujarat",
        pincode="395002",
        is_default=True
    )
    db.add(addr)
    db.commit()
    db.refresh(addr)
    return addr
