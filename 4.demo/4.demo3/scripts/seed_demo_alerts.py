import argparse
from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
import sqlite3
from sqlalchemy import select
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session
from app.db.database import build_engine
from app.db.models import AlertRow, DeviceRow

DEMO_PREFIX = "[DEMO][hands-on-7:"


def seed_demo_alerts(session: Session) -> list[AlertRow]:
    devices = list(
        session.scalars(select(DeviceRow).order_by(DeviceRow.device_id).limit(2))
    )
    if not devices:
        return []

    existing = set(
        session.scalars(select(AlertRow.message).where(AlertRow.message.like(f"{DEMO_PREFIX}%")))
    )
    now = datetime.now(timezone.utc)
    events = [
        (devices[0], "packet-loss", "warning", "Packet loss detected", 5),
        (devices[0], "interface-flap", "critical", "Interface flapping detected", 3),
        (devices[0], "interface-down", "critical", "Interface went down", 1),
    ]
    if len(devices) > 1:
        events.append((devices[1], "link-recovery", "info", "Link recovered", 2))

    created = []
    for device, key, severity, description, minutes_ago in events:
        message = f"{DEMO_PREFIX}{device.device_id}:{key}] {description}"
        if message in existing:
            continue
        alert = AlertRow(
            device_id=device.device_id,
            severity=severity,
            message=message,
            created_at=now - timedelta(minutes=minutes_ago),
        )
        session.add(alert)
        created.append(alert)
    session.flush()
    return created


def remove_demo_alerts(session: Session) -> list[int]:
    alerts = list(
        session.scalars(select(AlertRow).where(AlertRow.message.like(f"{DEMO_PREFIX}%")))
    )
    alert_ids = [alert.alert_id for alert in alerts]
    for alert in alerts:
        session.delete(alert)
    session.flush()
    return alert_ids


def backup_database(database_url: str) -> Path:
    url = make_url(database_url)
    if url.get_backend_name() != "sqlite" or not url.database or url.database == ":memory:":
        raise ValueError("Demo alerts require an existing file-backed SQLite database")

    database_path = Path(url.database).resolve()
    if not database_path.is_file():
        raise FileNotFoundError(f"SQLite database not found: {database_path}")
    timestamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    backup_path = database_path.with_name(f"{database_path.name}.backup-{timestamp}")
    with sqlite3.connect(database_path) as source, sqlite3.connect(backup_path) as backup:
        source.backup(backup)
    return backup_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed or remove only Hands-on 7 demo alerts.")
    parser.add_argument("--cleanup", action="store_true", help="Remove only marked Hands-on 7 alerts")
    args = parser.parse_args()
    database_url = os.environ.get("NETPULSE_DATABASE_URL", "sqlite:///./netpulse.db")
    backup_path = backup_database(database_url)

    engine = build_engine(database_url)
    try:
        with Session(engine) as session:
            if args.cleanup:
                affected = remove_demo_alerts(session)
                action = "removed alert IDs"
            else:
                affected = [alert.alert_id for alert in seed_demo_alerts(session)]
                action = "created alert IDs"
            session.commit()
    finally:
        engine.dispose()

    print(f"Backup: {backup_path}")
    print(f"{action}: {affected}")


if __name__ == "__main__":
    main()