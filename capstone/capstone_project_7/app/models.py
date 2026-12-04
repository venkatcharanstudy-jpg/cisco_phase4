import ipaddress
import uuid
from datetime import datetime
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


class DeviceTypeAnalytics(BaseModel):
    device_type: DeviceType
    online_count: int
    offline_count: int
    total_count: int


class DeviceAlertCount(BaseModel):
    device_id: str
    name: str
    alert_count: int


class LatestAlert(BaseModel):
    alert_id: int
    device_id: str
    device_name: str
    severity: Literal["info", "warning", "critical"]
    message: str
    created_at: datetime


class DeviceAnalyticsResponse(BaseModel):
    total_devices: int
    online_count: int
    offline_count: int
    devices_by_type: list[DeviceTypeAnalytics]
    total_alerts: int
    alert_counts_per_device: list[DeviceAlertCount]
    repeated_alert_devices: list[DeviceAlertCount]
    latest_alerts: list[LatestAlert]
