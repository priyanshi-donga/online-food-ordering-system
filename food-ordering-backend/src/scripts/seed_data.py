"""Seed script to populate initial sample categories, menu foods, and demo delivery boy accounts."""
import sys
from decimal import Decimal
from src.database.database import SessionLocal
from src.models import User, Category, Food
from src.models.enums import UserRole
from src.utils.security import hash_password


def seed_database():
    db = SessionLocal()
    try:
        print("🌱 Seeding database...")

        # 1. Seed Demo Admin if not present
        admin = db.query(User).filter(User.email == "admin@food.com").first()
        if not admin:
            admin = User(
                name="Head Chef Admin",
                email="admin@food.com",
                password_hash=hash_password("Admin@123"),
                phoneno="9876500001",
                role=UserRole.ADMIN.value,
                is_verified=True,
                is_active=True,
                is_available=False
            )
            db.add(admin)
            print("  + Created demo admin: admin@food.com / Admin@123")

        # 2. Seed Demo Delivery Boys
        boys_data = [
            ("Ramesh Delivery", "ramesh@food.com", "9876511111"),
            ("Suresh Delivery", "suresh@food.com", "9876522222"),
        ]
        for name, email, phone in boys_data:
            boy = db.query(User).filter(User.email == email).first()
            if not boy:
                boy = User(
                    name=name,
                    email=email,
                    password_hash=hash_password("Delivery@123"),
                    phoneno=phone,
                    role=UserRole.DELIVERY_BOY.value,
                    is_verified=True,
                    is_active=True,
                    is_available=True
                )
                db.add(boy)
                print(f"  + Created delivery boy: {email} / Delivery@123 (Available)")

        # 3. Seed Menu Categories
        categories_data = [
            ("South Indian", "Crispy dosas, fluffy idlis, and vadas"),
            ("North Indian", "Rich paneer gravies, dal makhani, and naans"),
            ("Beverages", "Refreshing shakes, lassi, and hot filter coffee"),
            ("Desserts", "Traditional Indian sweets and ice creams"),
        ]
        category_map = {}
        for cname, cdesc in categories_data:
            cat = db.query(Category).filter(Category.name == cname).first()
            if not cat:
                cat = Category(name=cname, description=cdesc, is_active=True)
                db.add(cat)
                db.flush()
                print(f"  + Created category: {cname}")
            category_map[cname] = cat

        # 4. Seed Foods
        foods_data = [
            ("South Indian", "Mysore Masala Dosa", "Crispy spiced crepe with red chutney and potato stuffing", "140.00"),
            ("South Indian", "Rava Idli (2 Pcs)", "Semolina steamed cakes served with coconut chutney", "70.00"),
            ("South Indian", "Medu Vada (2 Pcs)", "Crispy lentil fritters served with hot sambar", "80.00"),
            ("North Indian", "Paneer Butter Masala", "Cottage cheese cubes simmered in rich buttery tomato gravy", "240.00"),
            ("North Indian", "Dal Makhani", "Slow cooked black lentils with fresh cream and butter", "190.00"),
            ("North Indian", "Garlic Butter Naan", "Tandoor baked flatbread with roasted garlic and butter", "45.00"),
            ("Beverages", "Surati Cold Coco", "Thick and rich chocolate drink, famous in Surat", "80.00"),
            ("Beverages", "South Indian Filter Coffee", "Aromatic brewed chicory coffee with frothy milk", "50.00"),
            ("Desserts", "Hot Gulab Jamun (2 Pcs)", "Soft fried dough dumplings in rose-scented syrup", "60.00"),
            ("Desserts", "Rasmalai", "Flattened cottage cheese patties soaked in saffron clotted milk", "90.00"),
        ]

        for cat_name, fname, fdesc, fprice in foods_data:
            existing_food = db.query(Food).filter(Food.name == fname).first()
            if not existing_food and cat_name in category_map:
                food = Food(
                    category_id=category_map[cat_name].id,
                    name=fname,
                    description=fdesc,
                    price=Decimal(fprice),
                    is_available=True,
                    is_deleted=False
                )
                db.add(food)
                print(f"  + Created food item: {fname} (Rs. {fprice})")

        db.commit()
        print("✅ Seeding completed successfully!")
    except Exception as e:
        db.rollback()
        print(f"❌ Error during seeding: {e}", file=sys.stderr)
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
