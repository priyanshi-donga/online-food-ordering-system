from decimal import Decimal
from src.models.food import Food


def test_category_crud_and_role_protection(client, admin_headers, customer_headers):
    # Customer cannot create category
    res_forbidden = client.post("/api/v1/categories", headers=customer_headers, json={
        "name": "Chinese",
        "description": "Noodles and Manchurian"
    })
    assert res_forbidden.status_code == 403

    # Admin creates category
    res_admin = client.post("/api/v1/categories", headers=admin_headers, json={
        "name": "Chinese",
        "description": "Noodles and Manchurian"
    })
    assert res_admin.status_code == 201
    cat_id = res_admin.json()["id"]

    # Public lists category
    list_res = client.get("/api/v1/categories")
    assert list_res.status_code == 200
    assert any(c["name"] == "Chinese" for c in list_res.json())

    # Admin updates category
    upd_res = client.put(f"/api/v1/categories/{cat_id}", headers=admin_headers, json={
        "name": "Indo-Chinese Delights"
    })
    assert upd_res.status_code == 200
    assert upd_res.json()["name"] == "Indo-Chinese Delights"

    # Admin deactivates category
    del_res = client.delete(f"/api/v1/categories/{cat_id}", headers=admin_headers)
    assert del_res.status_code == 200
    assert "deactivated" in del_res.json()["message"]


def test_food_filters_and_sorting(client, admin_headers, sample_category, db):
    # Create several test foods with different prices
    f1 = Food(category_id=sample_category.id, name="Paneer Butter Masala", price=Decimal("250.00"), is_available=True)
    f2 = Food(category_id=sample_category.id, name="Veg Biryani", price=Decimal("180.00"), is_available=True)
    f3 = Food(category_id=sample_category.id, name="Gulab Jamun", price=Decimal("60.00"), is_available=True)
    f4 = Food(category_id=sample_category.id, name="Unavailable Samosa", price=Decimal("30.00"), is_available=False)
    db.add_all([f1, f2, f3, f4])
    db.commit()

    # 1. Search filter
    res_search = client.get("/api/v1/foods?search=Biryani")
    assert res_search.status_code == 200
    assert res_search.json()["total"] == 1
    assert res_search.json()["items"][0]["name"] == "Veg Biryani"

    # 2. Min & Max price filter
    res_price = client.get("/api/v1/foods?min_price=100&max_price=200")
    assert res_price.status_code == 200
    items = res_price.json()["items"]
    assert all(Decimal("100") <= Decimal(str(i["price"])) <= Decimal("200") for i in items)

    # 3. Availability filter
    res_avail = client.get("/api/v1/foods?is_available=false")
    assert res_avail.status_code == 200
    assert any(i["name"] == "Unavailable Samosa" for i in res_avail.json()["items"])

    # 4. Sorting price_asc
    res_asc = client.get("/api/v1/foods?sort=price_asc")
    assert res_asc.status_code == 200
    prices = [float(i["price"]) for i in res_asc.json()["items"]]
    assert prices == sorted(prices)

    # 5. Sorting price_desc
    res_desc = client.get("/api/v1/foods?sort=price_desc")
    assert res_desc.status_code == 200
    prices_desc = [float(i["price"]) for i in res_desc.json()["items"]]
    assert prices_desc == sorted(prices_desc, reverse=True)


def test_food_admin_crud_and_soft_delete(client, admin_headers, sample_category):
    # Admin creates food
    create_res = client.post("/api/v1/foods", headers=admin_headers, json={
        "category_id": sample_category.id,
        "name": "Idli Sambar",
        "description": "Steamed savory rice cakes",
        "price": 80.00,
        "is_available": True
    })
    assert create_res.status_code == 201
    food_id = create_res.json()["id"]

    # Admin updates food
    update_res = client.put(f"/api/v1/foods/{food_id}", headers=admin_headers, json={
        "price": 95.00
    })
    assert update_res.status_code == 200
    assert float(update_res.json()["price"]) == 95.00

    # Admin soft deletes food
    del_res = client.delete(f"/api/v1/foods/{food_id}", headers=admin_headers)
    assert del_res.status_code == 200

    # Public get should now return 404
    get_res = client.get(f"/api/v1/foods/{food_id}")
    assert get_res.status_code == 404
