import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import departments
import emp
import gateway


@pytest.fixture
def clients(monkeypatch):
    for service in (departments, emp):
        engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        monkeypatch.setattr(service, "engine", engine)
        monkeypatch.setattr(service, "SessionLocal", sessionmaker(bind=engine))
    with TestClient(departments.app) as department_client, TestClient(emp.app) as employee_client:
        def department_get(url, **kwargs):
            return department_client.get(f"/departments/{url.rsplit('/', 1)[-1]}")

        monkeypatch.setattr(emp.httpx, "get", department_get)
        yield department_client, employee_client


def test_add_and_get(clients):
    department_client, employee_client = clients
    assert department_client.get("/departments").json() == []
    assert employee_client.get("/employees").json() == []
    department = department_client.post("/departments", json={"name": "Engineering"})
    assert department.status_code == 201
    assert department.json() == {"id": 1, "name": "Engineering"}
    assert department_client.get("/departments/1").json() == department.json()
    assert department_client.get("/departments").json() == [department.json()]

    employee = employee_client.post(
        "/employees",
        json={"name": "Alex", "email": "alex@example.com", "department_id": 1},
    )
    assert employee.status_code == 201
    assert employee.json()["department_id"] == 1
    assert employee_client.get("/employees/1").json() == employee.json()
    assert employee_client.get("/employees").json() == [employee.json()]
    assert employee_client.get("/employees?offset=1&limit=1").json() == []


def test_duplicate_records(clients):
    department_client, employee_client = clients
    payload = {"name": "Engineering"}
    assert department_client.post("/departments", json=payload).status_code == 201
    assert department_client.post("/departments", json=payload).status_code == 409
    employee = {"name": "Alex", "email": "alex@example.com", "department_id": 1}
    assert employee_client.post("/employees", json=employee).status_code == 201
    assert employee_client.post("/employees", json=employee).status_code == 409
    assert len(employee_client.get("/employees").json()) == 1


def test_missing_records_and_department(clients):
    department_client, employee_client = clients
    assert department_client.get("/departments/999").status_code == 404
    assert employee_client.get("/employees/999").status_code == 404
    response = employee_client.post(
        "/employees",
        json={"name": "Alex", "email": "alex@example.com", "department_id": 999},
    )
    assert response.status_code == 400
    assert employee_client.get("/employees").json() == []


@pytest.mark.parametrize("status", [None, 500])
def test_department_unavailable(clients, monkeypatch, status):
    _, employee_client = clients

    def unavailable(*args, **kwargs):
        if status is None:
            raise httpx.ConnectError("Connection refused")
        return httpx.Response(status)

    monkeypatch.setattr(emp.httpx, "get", unavailable)
    response = employee_client.post(
        "/employees",
        json={"name": "Alex", "email": "alex@example.com", "department_id": 1},
    )
    assert response.status_code == 503
    assert employee_client.get("/employees").json() == []


@pytest.mark.parametrize(
    "path,payload",
    [
        ("/departments", {"name": "   "}),
        ("/employees", {"name": "", "email": "alex@example.com", "department_id": 1}),
        ("/employees", {"name": "Alex", "email": "invalid", "department_id": 1}),
        ("/employees", {"name": "Alex", "email": "alex@example.com", "department_id": 0}),
    ],
)
def test_invalid_input(clients, path, payload):
    department_client, employee_client = clients
    client = department_client if path == "/departments" else employee_client
    assert client.post(path, json=payload).status_code == 422


def test_only_get_and_add(clients):
    department_client, employee_client = clients
    for client, path in ((department_client, "/departments/1"), (employee_client, "/employees/1")):
        assert client.put(path, json={}).status_code == 405
        assert client.delete(path).status_code == 405


@pytest.fixture
def gateway_client(clients, monkeypatch):
    department_client, employee_client = clients
    async_client = httpx.AsyncClient

    def upstream(request):
        client = department_client if request.url.path.startswith("/departments") else employee_client
        response = client.request(
            request.method,
            request.url.raw_path.decode(),
            content=request.content,
            headers={"content-type": "application/json"},
        )
        return httpx.Response(
            response.status_code,
            content=response.content,
            headers={"content-type": response.headers["content-type"]},
        )

    monkeypatch.setattr(
        gateway.httpx,
        "AsyncClient",
        lambda **kwargs: async_client(transport=httpx.MockTransport(upstream), **kwargs),
    )
    with TestClient(gateway.app) as client:
        yield client


def test_gateway_add_and_get(gateway_client):
    department = gateway_client.post("/departments", json={"name": "Engineering"})
    assert department.status_code == 201
    assert gateway_client.get("/departments/1").json() == department.json()
    assert gateway_client.get("/departments").json() == [department.json()]
    assert gateway_client.get("/departments?offset=1&limit=1").json() == []
    employee = gateway_client.post(
        "/employees", json={"name": "Alex", "email": "alex@example.com", "department_id": 1}
    )
    assert employee.status_code == 201
    assert gateway_client.get("/employees/1").json() == employee.json()
    assert gateway_client.get("/employees").json() == [employee.json()]
    assert gateway_client.get("/employees?offset=1&limit=1").json() == []
    assert gateway_client.get("/employees?limit=0").status_code == 422


def test_gateway_preserves_errors(gateway_client):
    assert gateway_client.post("/departments", json={"name": "Engineering"}).status_code == 201
    duplicate = gateway_client.post("/departments", json={"name": "Engineering"})
    assert duplicate.status_code == 409
    assert duplicate.json() == {"detail": "Department name already exists"}
    assert gateway_client.get("/departments/999").status_code == 404
    assert gateway_client.get("/employees/999").status_code == 404
    invalid = gateway_client.post(
        "/employees", json={"name": "Alex", "email": "invalid", "department_id": 1}
    )
    assert invalid.status_code == 422
    assert invalid.json()["detail"][0]["loc"] == ["body", "email"]
    missing = gateway_client.post(
        "/employees", json={"name": "Alex", "email": "alex@example.com", "department_id": 999}
    )
    assert missing.status_code == 400


@pytest.mark.parametrize("resource", ["employees", "departments"])
@pytest.mark.parametrize("error_type,expected", [(httpx.ConnectError, 503), (httpx.ReadTimeout, 504)])
def test_gateway_unavailable(monkeypatch, resource, error_type, expected):
    async_client = httpx.AsyncClient

    def unavailable(request):
        raise error_type("Upstream unavailable", request=request)

    monkeypatch.setattr(
        gateway.httpx,
        "AsyncClient",
        lambda **kwargs: async_client(transport=httpx.MockTransport(unavailable), **kwargs),
    )
    with TestClient(gateway.app) as client:
        assert client.get(f"/{resource}").status_code == expected


def test_gateway_only_get_and_add(gateway_client):
    for resource in ("employees", "departments"):
        assert gateway_client.put(f"/{resource}/1", json={}).status_code == 405
        assert gateway_client.delete(f"/{resource}/1").status_code == 405
        assert gateway_client.post(f"/{resource}/1", json={}).status_code == 405
    assert gateway_client.get("/unknown").status_code == 404
    assert gateway_client.get("/docs").status_code == 200