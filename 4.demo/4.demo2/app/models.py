import ipaddress
import uuid
from typing import Literal
from pydantic import BaseModel, Field, field_validator

DeviceType = Literal["router", "switch", "server"]
DeviceStatus = Literal["online", "offline"]


class DeviceCreate(BaseModel):
    device_id: str | None = None
    name: str = Field(min_length=1)
    device_type: DeviceType
    ip_address: str
    status: DeviceStatus = "online"

    @field_validator("ip_address")
    @classmethod
    def validate_ip(cls, value: str) -> str:
        ipaddress.IPv4Address(value)
        return value


class DeviceResponse(BaseModel):
    device_id: str
    name: str
    device_type: DeviceType
    ip_address: str
    status: DeviceStatus


class StatusUpdate(BaseModel):
    status: DeviceStatus


class DeviceSummaryResponse(BaseModel):
    total_devices: int
    online_count: int
    offline_count: int
    device_types: list[str]
