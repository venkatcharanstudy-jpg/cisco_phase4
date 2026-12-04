from fastapi.testclient import TestClient

from app.main import create_app


def test_alert_probe_and_request_id(tmp_path):
    app = create_app(f"sqlite:///{tmp_path / 'workflow.db'}")
    with TestClient(app) as client:
        payload = {"device_id": "RTR-1", "name": "Router", "device_type": "router", "ip_address": "10.0.0.1"}
        assert client.post("/devices", json=payload).status_code == 201
        for _ in range(2):
            response = client.patch("/devices/RTR-1/status", json={"status": "offline"}, headers={"X-Request-ID": "lab-1"})
            assert response.headers["X-Request-ID"] == "lab-1"
        assert len(client.get("/alerts").json()) == 1
        assert client.get("/devices/RTR-1/probe").json()["simulated"] is True
        assert client.get("/devices/RTR-1").json()["status"] == "offline"