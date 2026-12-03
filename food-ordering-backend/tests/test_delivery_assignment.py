from decimal import Decimal
from src.models.order import Order
from src.models.delivery import Delivery
from src.models.enums import OrderStatus, DeliveryStatus, PaymentStatus, PaymentMethod
from src.services.delivery_assignment_service import delivery_assignment_service


def test_automatic_delivery_assignment_on_ready(
    client, customer_headers, admin_headers, delivery_boy_1, sample_food, sample_address, db
):
    # Customer checks out order
    client.post("/api/v1/cart/items", headers=customer_headers, json={"food_id": sample_food.id, "quantity": 1})
    res = client.post("/api/v1/orders", headers=customer_headers, json={"address_id": sample_address.id, "payment_method": "COD"})
    order_id = res.json()["id"]

    # Order progresses: Pending -> Confirmed -> Preparing -> Ready
    client.put(f"/api/v1/admin/orders/{order_id}/status", headers=admin_headers, json={"status": "Confirmed"})
    client.put(f"/api/v1/admin/orders/{order_id}/status", headers=admin_headers, json={"status": "Preparing"})
    
    # Transitioning to 'Ready' should automatically assign Delivery Boy 1!
    ready_res = client.put(f"/api/v1/admin/orders/{order_id}/status", headers=admin_headers, json={"status": "Ready"})
    assert ready_res.status_code == 200
    order_data = ready_res.json()

    assert order_data["delivery"] is not None
    assert order_data["delivery"]["delivery_boy_id"] == delivery_boy_1.id
    assert order_data["delivery"]["status"] == "Assigned"


def test_workload_balanced_assignment(
    client, customer_headers, admin_headers, delivery_boy_1, delivery_boy_2, sample_food, sample_address, db
):
    """
    Delivery Boy 1 has 1 active delivery.
    When a new order becomes Ready, it must automatically go to Delivery Boy 2 (fewest active deliveries).
    """
    # Create first order and advance to Ready -> assigned to Delivery Boy 1
    client.post("/api/v1/cart/items", headers=customer_headers, json={"food_id": sample_food.id, "quantity": 1})
    o1 = client.post("/api/v1/orders", headers=customer_headers, json={"address_id": sample_address.id, "payment_method": "COD"}).json()["id"]
    client.put(f"/api/v1/admin/orders/{o1}/status", headers=admin_headers, json={"status": "Confirmed"})
    client.put(f"/api/v1/admin/orders/{o1}/status", headers=admin_headers, json={"status": "Preparing"})
    res1 = client.put(f"/api/v1/admin/orders/{o1}/status", headers=admin_headers, json={"status": "Ready"})
    assigned_boy_1 = res1.json()["delivery"]["delivery_boy_id"]

    # Now create second order and advance to Ready
    client.post("/api/v1/cart/items", headers=customer_headers, json={"food_id": sample_food.id, "quantity": 1})
    o2 = client.post("/api/v1/orders", headers=customer_headers, json={"address_id": sample_address.id, "payment_method": "COD"}).json()["id"]
    client.put(f"/api/v1/admin/orders/{o2}/status", headers=admin_headers, json={"status": "Confirmed"})
    client.put(f"/api/v1/admin/orders/{o2}/status", headers=admin_headers, json={"status": "Preparing"})
    res2 = client.put(f"/api/v1/admin/orders/{o2}/status", headers=admin_headers, json={"status": "Ready"})
    assigned_boy_2 = res2.json()["delivery"]["delivery_boy_id"]

    # Since Boy 1 has 1 active delivery and Boy 2 has 0, the second order must go to the other boy!
    assert assigned_boy_1 != assigned_boy_2


def test_no_delivery_boy_available_and_admin_retry(
    client, customer_headers, admin_headers, delivery_boy_1, sample_food, sample_address, db
):
    # Make delivery boy 1 unavailable
    delivery_boy_1.is_available = False
    db.commit()

    # Create order and advance to Ready
    client.post("/api/v1/cart/items", headers=customer_headers, json={"food_id": sample_food.id, "quantity": 1})
    o = client.post("/api/v1/orders", headers=customer_headers, json={"address_id": sample_address.id, "payment_method": "COD"}).json()["id"]
    client.put(f"/api/v1/admin/orders/{o}/status", headers=admin_headers, json={"status": "Confirmed"})
    client.put(f"/api/v1/admin/orders/{o}/status", headers=admin_headers, json={"status": "Preparing"})
    ready_res = client.put(f"/api/v1/admin/orders/{o}/status", headers=admin_headers, json={"status": "Ready"})

    # Order remains Ready with NO false assignment
    assert ready_res.status_code == 200
    assert ready_res.json()["status"] == "Ready"
    assert ready_res.json()["delivery"] is None

    # Check admin pending assignments endpoint
    pending_res = client.get("/api/v1/admin/delivery/pending-assignments", headers=admin_headers)
    assert pending_res.status_code == 200
    pending_ids = [item["order_id"] for item in pending_res.json()]
    assert o in pending_ids

    # Delivery Boy turns availability back on
    delivery_boy_1.is_available = True
    db.commit()

    # Admin triggers retry
    retry_res = client.post(f"/api/v1/admin/delivery/retry/{o}", headers=admin_headers)
    assert retry_res.status_code == 200
    assert retry_res.json()["delivery"] is not None
    assert retry_res.json()["delivery"]["delivery_boy_id"] == delivery_boy_1.id

    # Verify no duplicate delivery records were created
    records_count = db.query(Delivery).filter(Delivery.order_id == o).count()
    assert records_count == 1


def test_delivery_boy_lifecycle_and_cod_collection(
    client, customer_headers, admin_headers, delivery_boy_1, delivery_boy_headers_1, sample_food, sample_address, db
):
    # Place order and advance to Ready -> assigned to delivery_boy_1
    client.post("/api/v1/cart/items", headers=customer_headers, json={"food_id": sample_food.id, "quantity": 1})
    o = client.post("/api/v1/orders", headers=customer_headers, json={"address_id": sample_address.id, "payment_method": "COD"}).json()["id"]
    client.put(f"/api/v1/admin/orders/{o}/status", headers=admin_headers, json={"status": "Confirmed"})
    client.put(f"/api/v1/admin/orders/{o}/status", headers=admin_headers, json={"status": "Preparing"})
    ready_res = client.put(f"/api/v1/admin/orders/{o}/status", headers=admin_headers, json={"status": "Ready"})
    delivery_id = ready_res.json()["delivery"]["id"]

    # 1. Delivery boy views active assigned orders
    assigned_orders = client.get("/api/v1/delivery/assigned-orders", headers=delivery_boy_headers_1)
    assert assigned_orders.status_code == 200
    assert any(order["id"] == o for order in assigned_orders.json())

    # 2. Accept delivery
    acc_res = client.post(f"/api/v1/delivery/{delivery_id}/accept", headers=delivery_boy_headers_1)
    assert acc_res.status_code == 200
    assert acc_res.json()["status"] == "Accepted"

    # 3. Pick up order
    pick_res = client.post(f"/api/v1/delivery/{delivery_id}/pick-up", headers=delivery_boy_headers_1)
    assert pick_res.status_code == 200
    assert pick_res.json()["status"] == "Picked_Up"

    # 4. Out for delivery
    out_res = client.post(f"/api/v1/delivery/{delivery_id}/out-for-delivery", headers=delivery_boy_headers_1)
    assert out_res.status_code == 200
    assert out_res.json()["status"] == "Out_for_Delivery"

    # 5. Mark Delivered
    deliv_res = client.post(f"/api/v1/delivery/{delivery_id}/delivered", headers=delivery_boy_headers_1)
    assert deliv_res.status_code == 200
    assert deliv_res.json()["status"] == "Delivered"

    # Verify Order is Delivered and COD Payment is now recorded as Success
    order = db.query(Order).filter(Order.id == o).first()
    assert order.status == OrderStatus.DELIVERED.value
    assert order.payment.status == PaymentStatus.SUCCESS.value
    assert order.payment_status == PaymentStatus.SUCCESS.value


def test_simultaneous_assignment_safety(
    client, customer_headers, admin_headers, delivery_boy_1, delivery_boy_2, sample_food, sample_address, db
):
    """
    Simulates consecutive rapid or simultaneous order arrivals.
    Verifies that workload distribution remains strictly balanced and
    concurrency/locking invariants prevent any order from having duplicate delivery records.
    """
    order_ids = []
    # Create 4 orders
    for _ in range(4):
        client.post("/api/v1/cart/items", headers=customer_headers, json={"food_id": sample_food.id, "quantity": 1})
        oid = client.post("/api/v1/orders", headers=customer_headers, json={"address_id": sample_address.id, "payment_method": "COD"}).json()["id"]
        client.put(f"/api/v1/admin/orders/{oid}/status", headers=admin_headers, json={"status": "Confirmed"})
        client.put(f"/api/v1/admin/orders/{oid}/status", headers=admin_headers, json={"status": "Preparing"})
        order_ids.append(oid)

    # Transition all 4 to Ready
    for oid in order_ids:
        res = client.put(f"/api/v1/admin/orders/{oid}/status", headers=admin_headers, json={"status": "Ready"})
        assert res.status_code == 200

    # Verify each order has exactly 1 delivery record
    for oid in order_ids:
        deliv_count = db.query(Delivery).filter(Delivery.order_id == oid).count()
        assert deliv_count == 1

    # Verify 4 deliveries are balanced 2 each between delivery_boy_1 and delivery_boy_2
    boy1_count = db.query(Delivery).filter(Delivery.delivery_boy_id == delivery_boy_1.id).count()
    boy2_count = db.query(Delivery).filter(Delivery.delivery_boy_id == delivery_boy_2.id).count()

    assert boy1_count == 2
    assert boy2_count == 2

