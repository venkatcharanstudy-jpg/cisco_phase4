from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column
from app.db.database import Base


class DeviceRow(Base):
    __tablename__ = "devices"

    device_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    device_type: Mapped[str] = mapped_column(String(50))
    ip_address: Mapped[str] = mapped_column(String(45), unique=True)
    status: Mapped[str] = mapped_column(String(20))
