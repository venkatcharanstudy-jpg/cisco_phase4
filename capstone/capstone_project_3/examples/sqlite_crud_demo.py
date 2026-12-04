from pathlib import Path
from tempfile import TemporaryDirectory

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.db.database import Base
from app.db.models import DeviceRow


def main() -> None:
    with TemporaryDirectory() as directory:
        engine = create_engine(f"sqlite:///{Path(directory) / 'demo.db'}")
        Base.metadata.create_all(engine)
        with Session(engine) as session:
            device = DeviceRow(device_id="DEMO-1", name="Demo", device_type="router", ip_address="10.0.0.1", status="online")
            session.add(device)
            session.commit()
            print("Create:", device.device_id)
            print("Read:", session.get(DeviceRow, "DEMO-1").name)
            device.status = "offline"
            session.commit()
            print("Update:", device.status)
            session.delete(device)
            session.commit()
            print("Delete:", session.get(DeviceRow, "DEMO-1"))
        engine.dispose()


if __name__ == "__main__":
    main()