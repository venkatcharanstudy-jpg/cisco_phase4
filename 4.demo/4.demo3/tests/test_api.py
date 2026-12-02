import pytest
from fastapi.testclient import TestClient
from app.db.database import Base, build_engine
from app.main import create_app


@pytest.fixture
def client(tmp_path):
    database = f"sqlite:///{tmp_path / 'test.db'}"
    engine = build_engine(database)
    Base.metadata.create_all(engine)
    engine.dispose()
    with TestClient(create_app(database)) as test_client:
        yield test_client


def test_seeded_filters_and_pagination(client):
    device = client.post("/devices", json={
        "name": "Cisco-Test-Router",
        "device_type": "router",
        "ip_address": "192.168.60.99",
        "status": "online",
    })
    assert device.status_code == 201
    assert device.json()["device_id"]

    assert len(client.get("/devices").json()) == 1
    assert len(client.get("/devices?status=online").json()) == 1
    assert len(client.get("/devices?device_type=router").json()) == 1
    assert len(client.get("/devices?search=Cisco").json()) == 1


@pytest.mark.parametrize("limit", [0, 101])
def test_invalid_limit(client, limit):
    assert client.get("/devices", params={"limit": limit}).status_code == 422


def test_invalid_offset(client):
    assert client.get("/devices", params={"offset": -1}).status_code == 422


def test_registration_duplicate_and_combined_filters(client):
    payload = {
        "name": "Chennai-Edge-Router",
        "device_type": "router",
        "ip_address": "192.168.80.10",
        "status": "online",
    }
    created = client.post("/devices", json=payload)
    assert created.status_code == 201
    duplicate = client.post("/devices", json=payload)
    assert duplicate.status_code == 409
    assert "already exists" in duplicate.json()["detail"]

    rows = client.get("/devices", params={
        "search": "Chennai",
        "status": "online",
        "device_type": "router",
    })
    assert rows.status_code == 200
    assert [row["name"] for row in rows.json()] == ["Chennai-Edge-Router"]
