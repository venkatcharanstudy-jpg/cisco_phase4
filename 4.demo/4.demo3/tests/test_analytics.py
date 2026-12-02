from datetime import datetime, timedelta, timezone
import sqlite3
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from app.db.database import Base, build_engine
from app.db.models import AlertRow, DeviceRow
from app.main import create_app
from scripts.seed_demo_alerts import backup_database, remove_demo_alerts, seed_demo_alerts


@pytest.fixture
def client(tmp_path):
    database = f"sqlite:///{tmp_path / 'analytics.db'}"
    engine = build_engine(database)
    Base.metadata.create_all(engine)
    engine.dispose()
    with TestClient(create_app(database)) as test_client:
        yield test_client


def add_device(session, device_id, name, device_type, ip_address, status):
    row = DeviceRow(
        device_id=device_id,
        name=name,
        device_type=device_type,
        ip_address=ip_address,
        status=status,
    )
    session.add(row)


def add_alert(session, device_id, severity, message, created_at):
    session.add(
        AlertRow(
            device_id=device_id,
            severity=severity,
            message=message,
            created_at=created_at,
        )
    )


def test_analytics_empty_database(client):
    response = client.get("/analytics/devices")

    assert response.status_code == 200
    assert response.json() == {
        "total_devices": 0,
        "online_count": 0,
        "offline_count": 0,
        "devices_by_type": [
            {"device_type": kind, "online_count": 0, "offline_count": 0, "total_count": 0}
            for kind in ("router", "switch", "server")
        ],
        "total_alerts": 0,
        "alert_counts_per_device": [],
        "repeated_alert_devices": [],
        "latest_alerts": [],
    }


def test_analytics_grouped_counts_repeats_joins_and_latest_alerts(client):
    session = client.app.state.session_factory()
    try:
        add_device(session, "RTR-103", "Edge Router", "router", "192.168.10.3", "online")
        add_device(session, "SW-201", "Core Switch", "switch", "192.168.20.1", "offline")
        add_device(session, "SRV-301", "Build Server", "server", "192.168.30.1", "online")
        current_time = datetime.now(timezone.utc)
        add_alert(session, "RTR-103", "warning", "[DEMO] packet loss", current_time - timedelta(minutes=3))
        add_alert(session, "RTR-103", "critical", "[DEMO] interface down", current_time - timedelta(minutes=1))
        add_alert(session, "SW-201", "info", "[DEMO] link restored", current_time - timedelta(minutes=2))
        session.commit()
    finally:
        session.close()

    response = client.get("/analytics/devices")
    assert response.status_code == 200
    analytics = response.json()
    assert (analytics["total_devices"], analytics["online_count"], analytics["offline_count"]) == (3, 2, 1)
    assert analytics["devices_by_type"] == [
        {"device_type": "router", "online_count": 1, "offline_count": 0, "total_count": 1},
        {"device_type": "switch", "online_count": 0, "offline_count": 1, "total_count": 1},
        {"device_type": "server", "online_count": 1, "offline_count": 0, "total_count": 1},
    ]
    assert analytics["total_alerts"] == 3
    assert [(row["device_id"], row["alert_count"]) for row in analytics["alert_counts_per_device"]] == [
        ("RTR-103", 2), ("SRV-301", 0), ("SW-201", 1)
    ]
    assert analytics["repeated_alert_devices"] == [
        {"device_id": "RTR-103", "name": "Edge Router", "alert_count": 2}
    ]
    assert [row["message"] for row in analytics["latest_alerts"]] == [
        "[DEMO] interface down", "[DEMO] link restored", "[DEMO] packet loss"
    ]


def test_demo_alert_seed_is_repeatable_and_cleanup_is_scoped(client):
    session = client.app.state.session_factory()
    try:
        add_device(session, "RTR-103", "Edge Router", "router", "192.168.10.3", "online")
        add_alert(
            session,
            "RTR-103",
            "info",
            "Operator-created alert",
            datetime.now(timezone.utc),
        )
        session.commit()

        first_run = seed_demo_alerts(session)
        session.commit()
        second_run = seed_demo_alerts(session)
        session.commit()
        all_alerts = list(session.scalars(select(AlertRow).order_by(AlertRow.alert_id)))
        removed_ids = remove_demo_alerts(session)
        session.commit()
        remaining = list(session.scalars(select(AlertRow)))

        assert len(first_run) == 3
        assert second_run == []
        assert len(all_alerts) == 4
        assert len(removed_ids) == 3
        assert [alert.message for alert in remaining] == ["Operator-created alert"]
    finally:
        session.close()


def test_backup_database_copies_sqlite_file(tmp_path):
    database_path = tmp_path / "netpulse.db"
    engine = build_engine(f"sqlite:///{database_path}")
    Base.metadata.create_all(engine)
    engine.dispose()

    backup_path = backup_database(f"sqlite:///{database_path}")

    assert backup_path.is_file()
    with sqlite3.connect(backup_path) as connection:
        tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    assert {"devices", "alerts"}.issubset(tables)