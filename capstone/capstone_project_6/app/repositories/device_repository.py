from sqlalchemy import select
from sqlalchemy.orm import Session
import structlog
from app.db.models import AlertRow, DeviceRow
from app.models import DeviceCreate, DeviceResponse, DeviceStatus


class DeviceRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_device(self, device_id: str) -> DeviceRow | None:
        return self.session.get(DeviceRow, device_id)

    def get_by_name_or_ip(self, name: str, ip_address: str) -> DeviceRow | None:
        return self.session.scalar(
            select(DeviceRow).where((DeviceRow.name == name) | (DeviceRow.ip_address == ip_address))
        )

    def add(self, payload: DeviceCreate, device_id: str) -> DeviceResponse:
        row = DeviceRow(device_id=device_id, **payload.model_dump(exclude={"device_id"}))
        self.session.add(row)
        self.session.flush()
        return _to_response(row)

    def update_status(self, device_id: str, status: DeviceStatus) -> DeviceResponse | None:
        row = self.get_device(device_id)
        if row is None:
            return None
        if row.status == "online" and status == "offline":
            self.session.add(AlertRow(device_id=device_id, severity="warning", message=f"Device {device_id} changed from online to offline"))
            structlog.get_logger("netpulse.events").info("offline_alert_created", device_id=device_id)
        if row.status != status:
            structlog.get_logger("netpulse.service").info("device_status_changed", device_id=device_id, old_status=row.status, new_status=status)
        row.status = status
        self.session.flush()
        return _to_response(row)

    def list_alerts(self) -> list[AlertRow]:
        return list(self.session.scalars(select(AlertRow).order_by(AlertRow.alert_id)))

    def list_rows(self, status: str | None = None, device_type: str | None = None,
                  search: str | None = None) -> list[DeviceRow]:
        statement = select(DeviceRow)
        if status:
            statement = statement.where(DeviceRow.status == status)
        if device_type:
            statement = statement.where(DeviceRow.device_type == device_type)
        if search:
            pattern = f"%{search}%"
            statement = statement.where(
                (DeviceRow.name.ilike(pattern)) | (DeviceRow.ip_address.ilike(pattern))
            )
        statement = statement.order_by(DeviceRow.device_id)
        return list(self.session.scalars(statement))


def _to_response(row: DeviceRow) -> DeviceResponse:
    return DeviceResponse(
        device_id=row.device_id,
        name=row.name,
        device_type=row.device_type,
        ip_address=row.ip_address,
        status=row.status,
    )
