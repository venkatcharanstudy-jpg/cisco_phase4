from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.main import create_app
from app.models import Employee  # noqa: F401


@pytest.fixture
def client() -> Iterator[TestClient]:
    engine = create_engine(
        "sqlite+pysqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    app = create_app(database_url="sqlite+pysqlite://", engine=engine)
    with TestClient(app) as test_client:
        yield test_client


def employee_payload(**overrides: object) -> dict[str, object]:
    return {
        "eid": 1001,
        "name": "Asha Kumar",
        "age": 32,
        "salary": 75000.00,
        "designation": "Software Engineer",
        **overrides,
    }


def test_add_and_get_employees(client: TestClient) -> None:
    created = client.post("/employees", json=employee_payload())
    assert created.status_code == 201
    employee = created.json()
    eid = employee["eid"]
    assert eid == 1001
    assert employee["salary"] == 75000.0

    assert client.get("/employees").json() == [employee]
    assert client.get(f"/employees/{eid}").json() == employee

    second = client.post("/employees", json=employee_payload(eid=1002, name="Ravi Shah"))
    assert second.status_code == 201
    assert client.get("/employees").json() == [employee, second.json()]


def test_get_by_id_not_found(client: TestClient) -> None:
    missing = client.get("/employees/2001")
    assert missing.status_code == 404
    assert missing.json() == {"detail": "Employee with eid 2001 was not found."}


def test_update_and_delete_are_not_allowed(client: TestClient) -> None:
    created = client.post("/employees", json=employee_payload())
    assert created.status_code == 201
    assert client.put("/employees/1001", json=employee_payload(name="Changed Name")).status_code == 405
    assert client.delete("/employees/1001").status_code == 405
    assert client.delete("/employees").status_code == 405
    assert client.get("/employees/1001").json() == created.json()


def test_duplicate_employee_id_returns_conflict(client: TestClient) -> None:
    assert client.post("/employees", json=employee_payload(eid=3001)).status_code == 201
    duplicate = client.post("/employees", json=employee_payload(eid=3001, name="Another Person"))
    assert duplicate.status_code == 409
    assert duplicate.json() == {"detail": "Employee with eid 3001 already exists."}


@pytest.mark.parametrize(
    "overrides",
    [
        {"name": " "},
        {"age": 17},
        {"age": 101},
        {"salary": -1},
        {"designation": " "},
        {"eid": 0},
    ],
)
def test_create_validation_returns_422(client: TestClient, overrides: dict[str, object]) -> None:
    response = client.post("/employees", json=employee_payload(**overrides))
    assert response.status_code == 422


def test_invalid_employee_id_is_rejected(client: TestClient) -> None:
    assert client.get("/employees/0").status_code == 422