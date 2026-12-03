from decimal import Decimal
from src.models.user import User
from src.models.order import Order
from src.models.enums import UserRole, OrderStatus, PaymentStatus, PaymentMethod
from src.utils.security import hash_password, create_access_token


def test_order_creation_and_cart_cleared(client, customer_headers, sample_food, sample_address):
    # Add food to cart (2 x 120.00 = 240.00)
    client.post("/api/v1/cart/items", headers=customer_headers, json={
        "food_id": sample_food.id,
        "quantity": 2
    })

    # Checkout order
    res = client.post("/api/v1/orders", headers=customer_headers, json={
        "address_id": sample_address.id,
        "payment_method": "COD"
    })
    assert res.status_code == 201
    order_data = res.json()
    assert float(order_data["total_amount"]) == 240.00
    assert order_data["status"] == "Pending"
    assert order_data["payment"]["payment_method"] == "COD"
    assert order_data["payment"]["status"] == "Pending"
    assert len(order_data["items"]) == 1
    assert order_data["items"][0]["quantity"] == 2

    # Verify cart was cleared after successful checkout
    cart_res = client.get("/api/v1/cart", headers=customer_headers)
    assert cart_res.status_code == 200
    assert cart_res.json()["total_items"] == 0
    assert len(cart_res.json()["items"]) == 0


def test_order_cancellation_rules(client, customer_headers, sample_food, sample_address, admin_headers):
    # Add item and checkout
    client.post("/api/v1/cart/items", headers=customer_headers, json={
        "food_id": sample_food.id,
        "quantity": 1
    })
    order_res = client.post("/api/v1/orders", headers=customer_headers, json={
        "address_id": sample_address.id,
        "payment_method": "COD"
    })
    order_id = order_res.json()["id"]

    # 1. Permitted cancellation when Pending
    cancel_res = client.post(f"/api/v1/orders/{order_id}/cancel", headers=customer_headers)
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "Cancelled"

    # 2. Cannot cancel if already Cancelled
    re_cancel = client.post(f"/api/v1/orders/{order_id}/cancel", headers=customer_headers)
    assert re_cancel.status_code == 400

    # Create another order and advance to Preparing
    client.post("/api/v1/cart/items", headers=customer_headers, json={
        "food_id": sample_food.id,
        "quantity": 1
    })
    o2_res = client.post("/api/v1/orders", headers=customer_headers, json={
        "address_id": sample_address.id,
        "payment_method": "COD"
    })
    o2_id = o2_res.json()["id"]

    # Admin confirms and sets Preparing
    client.put(f"/api/v1/admin/orders/{o2_id}/status", headers=admin_headers, json={"status": "Confirmed"})
    client.put(f"/api/v1/admin/orders/{o2_id}/status", headers=admin_headers, json={"status": "Preparing"})

    # Customer tries to cancel while Preparing: must be rejected
    preparing_cancel = client.post(f"/api/v1/orders/{o2_id}/cancel", headers=customer_headers)
    assert preparing_cancel.status_code == 400
    assert "kitchen preparation" in preparing_cancel.json()["detail"].lower()


def test_order_ownership_isolation(client, customer_headers, sample_food, sample_address, db):
    # Customer A creates order
    client.post("/api/v1/cart/items", headers=customer_headers, json={
        "food_id": sample_food.id,
        "quantity": 1
    })
    order_res = client.post("/api/v1/orders", headers=customer_headers, json={
        "address_id": sample_address.id,
        "payment_method": "COD"
    })
    order_id = order_res.json()["id"]

    # Create Customer B
    user_b = User(
        name="Bob Customer",
        email="bob@example.com",
        password_hash=hash_password("Pass123"),
        role=UserRole.USER.value,
        is_verified=True,
        is_active=True,
        is_deleted=False
    )
    db.add(user_b)
    db.commit()
    token_b = create_access_token(data={"sub": user_b.email, "email": user_b.email, "role": user_b.role})
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # Customer B attempts to view Customer A's order: 404 forbidden
    get_res = client.get(f"/api/v1/orders/{order_id}", headers=headers_b)
    assert get_res.status_code == 404

    # Customer B attempts to cancel Customer A's order: 404 forbidden
    cancel_res = client.post(f"/api/v1/orders/{order_id}/cancel", headers=headers_b)
    assert cancel_res.status_code == 404


def test_unconfigured_gateway_returns_clear_response(client, customer_headers, sample_food, sample_address):
    # Place order with UPI
    client.post("/api/v1/cart/items", headers=customer_headers, json={
        "food_id": sample_food.id,
        "quantity": 1
    })
    order_res = client.post("/api/v1/orders", headers=customer_headers, json={
        "address_id": sample_address.id,
        "payment_method": "UPI"
    })
    order_id = order_res.json()["id"]

    init_res = client.post(f"/api/v1/payments/{order_id}/initiate?method=UPI", headers=customer_headers)
    assert init_res.status_code == 200
    data = init_res.json()
    assert "not active in this environment" in data["note"]
    assert data["gateway_data"]["status"] == "gateway_not_configured"
