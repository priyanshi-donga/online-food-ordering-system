"""
PostgreSQL Database Setup & Seeding Script
Creates all tables for the Single-Restaurant Food Ordering System in PostgreSQL 18.
Seeds comprehensive, realistic data for users, categories, foods, addresses, orders, reviews, and deliveries.
"""
import sys
from decimal import Decimal
from datetime import datetime, timezone, timedelta
from sqlalchemy import create_engine
from src.database.database import Base
import src.models  # Register all models with Base
from src.models import (
    User, Category, Food, Address, Cart, CartItem,
    Order, OrderItem, Payment, Delivery, Review
)
from src.models.enums import (
    UserRole, OrderStatus, PaymentStatus, PaymentMethod, DeliveryStatus
)
from src.utils.security import hash_password


def setup_and_seed_database(database_url: str, db_name: str, drop_existing: bool = False):
    print(f"\n=======================================================")
    print(f"Connecting to database: {db_name}")
    print(f"=======================================================")
    
    engine = create_engine(database_url, pool_pre_ping=True)
    
    if drop_existing:
        print(f"Dropping old tables in {db_name} to guarantee fresh schema...")
        from sqlalchemy import text
        with engine.connect() as conn:
            conn.execute(text("DROP SCHEMA public CASCADE; CREATE SCHEMA public;"))
            conn.commit()
        print("Old schema wiped cleanly.")

    print(f"Creating all 12 tables in {db_name}...")
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully:")
    for table_name in Base.metadata.tables.keys():
        print(f"  + {table_name}")

    from sqlalchemy.orm import sessionmaker
    Session = sessionmaker(bind=engine)
    db = Session()

    try:
        # 1. USERS
        print("\nSeeding Users...")
        users_to_create = [
            # Admin
            {
                "name": "Head Chef Admin",
                "email": "admin@food.com",
                "password": "Admin@123",
                "phoneno": "9876500001",
                "role": UserRole.ADMIN.value,
                "is_verified": True,
                "is_active": True,
                "is_available": False,
            },
            # Delivery Boys
            {
                "name": "Ramesh Patel",
                "email": "ramesh@food.com",
                "password": "Delivery@123",
                "phoneno": "9876511111",
                "role": UserRole.DELIVERY_BOY.value,
                "is_verified": True,
                "is_active": True,
                "is_available": True,
            },
            {
                "name": "Suresh Sharma",
                "email": "suresh@food.com",
                "password": "Delivery@123",
                "phoneno": "9876522222",
                "role": UserRole.DELIVERY_BOY.value,
                "is_verified": True,
                "is_active": True,
                "is_available": True,
            },
            # Customers
            {
                "name": "Priyanshi Customer",
                "email": "priyanshi@food.com",
                "password": "User@123",
                "phoneno": "9876533333",
                "role": UserRole.USER.value,
                "is_verified": True,
                "is_active": True,
                "is_available": False,
            },
            {
                "name": "Rohit Mehta",
                "email": "rohit@food.com",
                "password": "User@123",
                "phoneno": "9876544444",
                "role": UserRole.USER.value,
                "is_verified": True,
                "is_active": True,
                "is_available": False,
            },
        ]

        user_map = {}
        for u in users_to_create:
            existing = db.query(User).filter(User.email == u["email"]).first()
            if not existing:
                user_obj = User(
                    name=u["name"],
                    email=u["email"],
                    password_hash=hash_password(u["password"]),
                    phoneno=u["phoneno"],
                    role=u["role"],
                    is_verified=u["is_verified"],
                    is_active=u["is_active"],
                    is_available=u["is_available"],
                    is_deleted=False
                )
                db.add(user_obj)
                db.flush()
                user_map[u["email"]] = user_obj
                print(f"  + Added user: {u['name']} ({u['email']}) [{u['role']}]")
            else:
                user_map[u["email"]] = existing

        # 2. CATEGORIES
        print("\nSeeding Categories...")
        categories_data = [
            ("South Indian", "Crispy dosas, fluffy steamed idlis, and traditional vadas with homemade chutneys"),
            ("North Indian", "Rich paneer gravies, slow-simmered dal makhani, and tandoori breads"),
            ("Beverages", "Refreshing Surat special cold coco, creamy lassi, and authentic filter coffee"),
            ("Desserts", "Traditional warm gulab jamun, royal rasmalai, and authentic Indian sweets"),
        ]
        cat_map = {}
        for cname, cdesc in categories_data:
            cat = db.query(Category).filter(Category.name == cname).first()
            if not cat:
                cat = Category(name=cname, description=cdesc, is_active=True)
                db.add(cat)
                db.flush()
                print(f"  + Added category: {cname}")
            cat_map[cname] = cat

        # 3. FOODS
        print("\nSeeding Food Menu...")
        foods_data = [
            ("South Indian", "Mysore Masala Dosa", "Crispy spiced crepe layered with fiery red garlic-chutney and savory potato stuffing, served with fresh coconut chutney and piping hot sambar.", "140.00", "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&auto=format&fit=crop&q=80"),
            ("South Indian", "Rava Idli (2 Pcs)", "Steamed savory semolina cakes tempered with mustard seeds, curry leaves, ginger, and green chillies. Served with potato sagu and chutney.", "70.00", "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&auto=format&fit=crop&q=80"),
            ("South Indian", "Medu Vada (2 Pcs)", "Golden crispy fried lentil donuts with a fluffy interior, accompanied by coconut chutney and aromatic sambar.", "80.00", "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&auto=format&fit=crop&q=80"),
            ("North Indian", "Paneer Butter Masala", "Cottage cheese cubes simmered in a velvety, mildly sweet and creamy tomato-cashew gravy with aromatic kasuri methi.", "240.00", "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&auto=format&fit=crop&q=80"),
            ("North Indian", "Dal Makhani", "Slow-cooked whole black lentils and kidney beans simmered overnight on low flame with butter, cream, and subtle spices.", "190.00", "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80"),
            ("North Indian", "Garlic Butter Naan", "Clay oven-baked flatbread infused with fresh minced garlic, coriander, and generously brushed with melted salted butter.", "45.00", "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&auto=format&fit=crop&q=80"),
            ("Beverages", "Surati Cold Coco", "The iconic thick, creamy, and velvety chocolate drink of Surat made with rich milk and Belgian cocoa blend.", "80.00", "https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600&auto=format&fit=crop&q=80"),
            ("Beverages", "South Indian Filter Coffee", "Traditional decoction coffee brewed with chicory and frothy hot milk, served in traditional brass dabarah and tumbler.", "50.00", "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop&q=80"),
            ("Desserts", "Hot Gulab Jamun (2 Pcs)", "Melt-in-mouth milk solid dumplings fried to golden perfection and soaked in cardamom and rose-infused warm sugar syrup.", "60.00", "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600&auto=format&fit=crop&q=80"),
            ("Desserts", "Royal Rasmalai (2 Pcs)", "Spongy, flattened cottage cheese patties soaked in thickened sweetened saffron and cardamom milk, garnished with pistachios.", "90.00", "https://images.unsplash.com/photo-1505253758473-96b3d5ebca88?w=600&auto=format&fit=crop&q=80"),
        ]

        food_map = {}
        for cat_name, fname, fdesc, fprice, fimg in foods_data:
            food = db.query(Food).filter(Food.name == fname).first()
            if not food and cat_name in cat_map:
                food = Food(
                    category_id=cat_map[cat_name].id,
                    name=fname,
                    description=fdesc,
                    price=Decimal(fprice),
                    image=fimg,
                    is_available=True,
                    is_deleted=False
                )
                db.add(food)
                db.flush()
                print(f"  + Added food: {fname} (Rs. {fprice})")
            food_map[fname] = food

        # 4. ADDRESSES
        print("\nSeeding Addresses...")
        priyanshi = user_map.get("priyanshi@food.com")
        rohit = user_map.get("rohit@food.com")

        addr1 = None
        if priyanshi:
            addr1 = db.query(Address).filter(Address.user_id == priyanshi.id).first()
            if not addr1:
                addr1 = Address(
                    user_id=priyanshi.id,
                    address="Flat 402, Royal Residency, Ring Road",
                    city="Surat",
                    state="Gujarat",
                    pincode="395002",
                    is_default=True
                )
                db.add(addr1)
                db.flush()
                print("  + Added default address for Priyanshi")

        if rohit:
            addr2 = db.query(Address).filter(Address.user_id == rohit.id).first()
            if not addr2:
                addr2 = Address(
                    user_id=rohit.id,
                    address="Plot 18, Shree Ram Bungalows, Adajan Gam",
                    city="Surat",
                    state="Gujarat",
                    pincode="395009",
                    is_default=True
                )
                db.add(addr2)
                db.flush()
                print("  + Added default address for Rohit")

        # 5. ORDERS & DELIVERIES
        print("\nSeeding Sample Orders & Deliveries...")
        ramesh = user_map.get("ramesh@food.com")
        if priyanshi and addr1 and ramesh:
            existing_order = db.query(Order).filter(Order.user_id == priyanshi.id).first()
            if not existing_order:
                # Order 1: Delivered
                order1 = Order(
                    user_id=priyanshi.id,
                    address_id=addr1.id,
                    total_amount=Decimal("380.00"),
                    status=OrderStatus.DELIVERED.value,
                    payment_status=PaymentStatus.SUCCESS.value
                )
                db.add(order1)
                db.flush()

                paneer = food_map.get("Paneer Butter Masala")
                naan = food_map.get("Garlic Butter Naan")
                coco = food_map.get("Surati Cold Coco")

                if paneer and naan and coco:
                    db.add(OrderItem(order_id=order1.id, food_id=paneer.id, quantity=1, price=Decimal("240.00")))
                    db.add(OrderItem(order_id=order1.id, food_id=naan.id, quantity=2, price=Decimal("45.00")))
                    db.add(OrderItem(order_id=order1.id, food_id=coco.id, quantity=1, price=Decimal("50.00")))
                    db.flush()

                # Payment 1
                pay1 = Payment(
                    order_id=order1.id,
                    payment_method=PaymentMethod.UPI.value,
                    amount=Decimal("380.00"),
                    transaction_id="TXN_SURAT_982341",
                    status=PaymentStatus.SUCCESS.value
                )
                db.add(pay1)

                # Delivery 1
                del1 = Delivery(
                    order_id=order1.id,
                    delivery_boy_id=ramesh.id,
                    status=DeliveryStatus.DELIVERED.value,
                    accepted_at=datetime.now(timezone.utc) - timedelta(minutes=45),
                    picked_at=datetime.now(timezone.utc) - timedelta(minutes=30),
                    delivered_at=datetime.now(timezone.utc) - timedelta(minutes=10)
                )
                db.add(del1)

                # Review 1
                if paneer:
                    rev1 = Review(
                        user_id=priyanshi.id,
                        food_id=paneer.id,
                        order_id=order1.id,
                        rating=5,
                        comment="Super fresh paneer with rich, delicious gravy! Loved it!"
                    )
                    db.add(rev1)

                print("  + Added completed order #1 with items, payment, delivery & review.")

                # Order 2: Out for delivery
                order2 = Order(
                    user_id=priyanshi.id,
                    address_id=addr1.id,
                    total_amount=Decimal("220.00"),
                    status=OrderStatus.OUT_FOR_DELIVERY.value,
                    payment_status=PaymentStatus.PENDING.value
                )
                db.add(order2)
                db.flush()

                dosa = food_map.get("Mysore Masala Dosa")
                if dosa and coco:
                    db.add(OrderItem(order_id=order2.id, food_id=dosa.id, quantity=1, price=Decimal("140.00")))
                    db.add(OrderItem(order_id=order2.id, food_id=coco.id, quantity=1, price=Decimal("80.00")))
                    db.flush()

                pay2 = Payment(
                    order_id=order2.id,
                    payment_method=PaymentMethod.COD.value,
                    amount=Decimal("220.00"),
                    transaction_id=None,
                    status=PaymentStatus.PENDING.value
                )
                db.add(pay2)

                del2 = Delivery(
                    order_id=order2.id,
                    delivery_boy_id=ramesh.id,
                    status=DeliveryStatus.PICKED_UP.value,
                    accepted_at=datetime.now(timezone.utc) - timedelta(minutes=15),
                    picked_at=datetime.now(timezone.utc) - timedelta(minutes=5)
                )
                db.add(del2)
                print("  + Added live active order #2 (Out for Delivery).")

        db.commit()
        print(f"\n[SUCCESS] All 12 tables and complete seed data configured in {db_name}!")
    except Exception as e:
        db.rollback()
        print(f"[ERROR] Error during database setup: {e}", file=sys.stderr)
        raise
    finally:
        db.close()


if __name__ == "__main__":
    # Setup online_food_db
    setup_and_seed_database(
        "postgresql+psycopg2://postgres:Admin123@localhost:5432/online_food_db",
        "online_food_db",
        drop_existing=False
    )
    # Also setup food_ordering_db with clean wipe of old schema
    setup_and_seed_database(
        "postgresql+psycopg2://postgres:Admin123@localhost:5432/food_ordering_db",
        "food_ordering_db",
        drop_existing=True
    )
