from decimal import Decimal
from src.models.food import Food


def test_address_delivery_scope_surat_gujarat(client, customer_headers):
    # Valid Surat address
    valid_res = client.post("/api/v1/addresses", headers=customer_headers, json={
        "address": "Shop 12, Athwa Lines",
        "city": "Surat",
        "state": "Gujarat",
        "pincode": "395001",
        "is_default": True
    })
    assert valid_res.status_code == 201
    assert valid_res.json()["city"] == "Surat"

    # Invalid City (outside Surat)
    invalid_city = client.post("/api/v1/addresses", headers=customer_headers, json={
        "address": "Bandra West",
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400050",
        "is_default": False
    })
    assert invalid_city.status_code == 400
    assert "only available in surat" in invalid_city.json()["detail"].lower()


def test_cart_totals_calculated_server_side(client, customer_headers, sample_food, db, sample_category):
    # Add food 1 (Masala Dosa @ 120.00 x 2 = 240.00)
    add1 = client.post("/api/v1/cart/items", headers=customer_headers, json={
        "food_id": sample_food.id,
        "quantity": 2
    })
    assert add1.status_code == 201
    cart = add1.json()
    assert cart["total_items"] == 2
    assert float(cart["grand_total"]) == 240.00

    # Add food 2 (Filter Coffee @ 40.00 x 3 = 120.00)
    coffee = Food(category_id=sample_category.id, name="Filter Coffee", price=Decimal("40.00"), is_available=True)
    db.add(coffee)
    db.commit()

    add2 = client.post("/api/v1/cart/items", headers=customer_headers, json={
        "food_id": coffee.id,
        "quantity": 3
    })
    assert add2.status_code == 201
    cart2 = add2.json()
    assert cart2["total_items"] == 5
    assert float(cart2["grand_total"]) == 360.00  # 240 + 120 = 360.00

    # Verify duplicate food item adds to quantity rather than creating duplicate row
    add_again = client.post("/api/v1/cart/items", headers=customer_headers, json={
        "food_id": sample_food.id,
        "quantity": 1
    })
    assert add_again.status_code == 201
    cart3 = add_again.json()
    assert len(cart3["items"]) == 2  # exactly 2 distinct rows
    dosa_item = next(i for i in cart3["items"] if i["food_id"] == sample_food.id)
    assert dosa_item["quantity"] == 3
    assert float(dosa_item["item_total"]) == 360.00


def test_cart_quantity_validation_and_clear(client, customer_headers, sample_food):
    # Quantity <= 0 must fail
    res_zero = client.post("/api/v1/cart/items", headers=customer_headers, json={
        "food_id": sample_food.id,
        "quantity": 0
    })
    assert res_zero.status_code == 422 or res_zero.status_code == 400

    # Clear cart
    clear_res = client.delete("/api/v1/cart", headers=customer_headers)
    assert clear_res.status_code == 200
    assert clear_res.json()["total_items"] == 0
    assert float(clear_res.json()["grand_total"]) == 0.00


def test_cannot_add_unavailable_food_to_cart(client, customer_headers, sample_category, db):
    out_of_stock = Food(
        category_id=sample_category.id,
        name="Seasonal Mango Shake",
        price=Decimal("150.00"),
        is_available=False
    )
    db.add(out_of_stock)
    db.commit()

    res = client.post("/api/v1/cart/items", headers=customer_headers, json={
        "food_id": out_of_stock.id,
        "quantity": 1
    })
    assert res.status_code == 400
    assert "unavailable" in res.json()["detail"].lower()
