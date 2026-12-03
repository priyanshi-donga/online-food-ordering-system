from decimal import Decimal
from src.models.order import Order
from src.models.enums import OrderStatus, UserRole


def test_review_eligibility_enforced(
    client, customer_headers, admin_headers, sample_food, sample_address, db
):
    # Customer orders food
    client.post("/api/v1/cart/items", headers=customer_headers, json={"food_id": sample_food.id, "quantity": 1})
    o = client.post("/api/v1/orders", headers=customer_headers, json={"address_id": sample_address.id, "payment_method": "COD"}).json()["id"]

    # Attempt to review before Delivered (order is Pending): must be rejected
    early_review = client.post("/api/v1/reviews", headers=customer_headers, json={
        "food_id": sample_food.id,
        "order_id": o,
        "rating": 5,
        "comment": "Tasted great!"
    })
    assert early_review.status_code == 400
    assert "after your order is delivered" in early_review.json()["detail"].lower()

    # Manually mark order as Delivered
    order = db.query(Order).filter(Order.id == o).first()
    order.status = OrderStatus.DELIVERED.value
    db.commit()

    # Now review succeeds
    valid_review = client.post("/api/v1/reviews", headers=customer_headers, json={
        "food_id": sample_food.id,
        "order_id": o,
        "rating": 5,
        "comment": "Crispy and authentic!"
    })
    assert valid_review.status_code == 201
    assert valid_review.json()["rating"] == 5

    # Duplicate review for same food/order must be rejected
    dup_review = client.post("/api/v1/reviews", headers=customer_headers, json={
        "food_id": sample_food.id,
        "order_id": o,
        "rating": 4,
        "comment": "Duplicate attempt"
    })
    assert dup_review.status_code == 400
    assert "already submitted a review" in dup_review.json()["detail"].lower()


def test_review_rating_bounds(client, customer_headers, sample_food, sample_address, db):
    # Create delivered order
    client.post("/api/v1/cart/items", headers=customer_headers, json={"food_id": sample_food.id, "quantity": 1})
    o = client.post("/api/v1/orders", headers=customer_headers, json={"address_id": sample_address.id, "payment_method": "COD"}).json()["id"]
    order = db.query(Order).filter(Order.id == o).first()
    order.status = OrderStatus.DELIVERED.value
    db.commit()

    # Rating 0 must fail
    res0 = client.post("/api/v1/reviews", headers=customer_headers, json={
        "food_id": sample_food.id,
        "order_id": o,
        "rating": 0
    })
    assert res0.status_code == 422

    # Rating 6 must fail
    res6 = client.post("/api/v1/reviews", headers=customer_headers, json={
        "food_id": sample_food.id,
        "order_id": o,
        "rating": 6
    })
    assert res6.status_code == 422


def test_admin_dashboard_metrics(client, admin_headers, customer_user, delivery_boy_1):
    res = client.get("/api/v1/admin/dashboard", headers=admin_headers)
    assert res.status_code == 200
    data = res.json()
    assert "total_users" in data
    assert "total_customers" in data
    assert "total_delivery_boys" in data
    assert "total_revenue" in data
    assert data["total_delivery_boys"] >= 1


def test_admin_user_block_and_role_management(client, admin_headers, customer_user, db):
    # Admin blocks user
    block_res = client.put(f"/api/v1/admin/users/{customer_user.id}/status", headers=admin_headers, json={
        "is_active": False
    })
    assert block_res.status_code == 200
    assert block_res.json()["is_active"] is False

    # Blocked user cannot log in
    login_res = client.post("/api/v1/auth/login", json={
        "email": customer_user.email,
        "password": "CustomerPass123"
    })
    assert login_res.status_code == 403

    # Admin unblocks user and promotes to delivery boy
    unblock_res = client.put(f"/api/v1/admin/users/{customer_user.id}/status", headers=admin_headers, json={
        "is_active": True
    })
    assert unblock_res.status_code == 200

    role_res = client.put(f"/api/v1/admin/users/{customer_user.id}/role", headers=admin_headers, json={
        "role": "delivery_boy"
    })
    assert role_res.status_code == 200
    assert role_res.json()["role"] == "delivery_boy"
