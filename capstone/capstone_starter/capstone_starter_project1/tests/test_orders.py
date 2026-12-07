from fastapi.testclient import TestClient

from app.main import app, repository, order_service


client = TestClient(app)


def setup_function() -> None:
    repository._orders.clear()
    repository._next_order_id = 1


def test_health() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_create_and_list_order() -> None:
    payload = {
        "customer_name": "Anu",
        "items": [
            {"name": "Notebook", "quantity": 2, "unit_price": 50},
            {"name": "Pen", "quantity": 1, "unit_price": 20},
        ],
    }
    created = client.post("/orders", json=payload)
    assert created.status_code == 201
    assert created.json()["order_id"] == 1
    assert created.json()["total"] == 120.0

    listed = client.get("/orders")
    assert listed.status_code == 200
    assert listed.json() == [created.json()]


def test_quantity_must_be_positive() -> None:
    payload = {
        "customer_name": "Anu",
        "items": [{"name": "Notebook", "quantity": 0, "unit_price": 50}],
    }
    response = client.post("/orders", json=payload)
    assert response.status_code == 422
