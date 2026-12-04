import asyncio
from datetime import timezone
from typing import Literal
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Query
import structlog
from sqlalchemy.orm import Session
from app.db.database import get_session
from app.models import DeviceCreate, DeviceResponse, DeviceSummaryResponse, StatusUpdate
from app.repositories.device_repository import DeviceRepository

router = APIRouter()
DEFAULT_PAGE_SIZE = 50


@router.post("/devices", response_model=DeviceResponse, status_code=201)
def register_device(payload: DeviceCreate, session: Session = Depends(get_session, scope="function")):
    structlog.get_logger("netpulse.service").info("device_registration_requested", device_id=payload.device_id)
    repository = DeviceRepository(session)
    existing = repository.get_by_name_or_ip(payload.name, payload.ip_address)
    if existing:
        raise HTTPException(status_code=409, detail=f"Device {existing.device_id} already exists")
    device_id = payload.device_id or str(uuid4())
    if repository.get_device(device_id):
        raise HTTPException(status_code=409, detail=f"Device {device_id} already exists")
    device = repository.add(payload, device_id)
    structlog.get_logger("netpulse.service").info("device_registered", device_id=device_id)
    return device


@router.get("/devices", response_model=list[DeviceResponse])
def list_devices(
    status: Literal["online", "offline"] | None = None,
    device_type: Literal["router", "switch", "server"] | None = None,
    search: str | None = None,
    limit: int | None = Query(default=None, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    session: Session = Depends(get_session, scope="function"),
):
    repository = DeviceRepository(session)
    rows = repository.list_rows(status, device_type, search)
    effective_limit = limit if limit is not None else (DEFAULT_PAGE_SIZE if offset else None)
    if effective_limit is not None:
        rows = rows[offset:offset + effective_limit]
    else:
        rows = rows[offset:]
    return [
        DeviceResponse(
            device_id=row.device_id,
            name=row.name,
            device_type=row.device_type,
            ip_address=row.ip_address,
            status=row.status,
        )
        for row in rows
    ]


@router.get("/devices/summary", response_model=DeviceSummaryResponse)
def summary(session: Session = Depends(get_session, scope="function")):
    repository = DeviceRepository(session)
    rows = repository.list_rows()
    online = sum(row.status == "online" for row in rows)
    return {
        "total_devices": len(rows),
        "online_count": online,
        "offline_count": len(rows) - online,
        "device_types": sorted({row.device_type for row in rows}),
    }


@router.get("/devices/{device_id}", response_model=DeviceResponse)
def get_device(device_id: str, session: Session = Depends(get_session, scope="function")):
    repository = DeviceRepository(session)
    row = repository.get_device(device_id)
    if row is None:
        raise HTTPException(status_code=404, detail=f"Device {device_id} not found")
    return DeviceResponse(device_id=row.device_id, name=row.name, device_type=row.device_type,
                          ip_address=row.ip_address, status=row.status)


@router.patch("/devices/{device_id}/status", response_model=DeviceResponse)
def update_status(device_id: str, payload: StatusUpdate,
                  session: Session = Depends(get_session, scope="function")):
    repository = DeviceRepository(session)
    updated = repository.update_status(device_id, payload.status)
    if updated is None:
        raise HTTPException(status_code=404, detail=f"Device {device_id} not found")
    return updated


@router.get("/devices/{device_id}/probe")
async def probe_device(device_id: str, session: Session = Depends(get_session, scope="function")):
    if DeviceRepository(session).get_device(device_id) is None:
        raise HTTPException(status_code=404, detail=f"Device {device_id} not found")
    await asyncio.sleep(0.2)
    return {"device_id": device_id, "reachable": True, "simulated": True}


@router.get("/alerts")
def list_alerts(session: Session = Depends(get_session, scope="function")):
    return [{"device_id": alert.device_id, "message": alert.message,
             "timestamp": alert.created_at.replace(tzinfo=timezone.utc)}
            for alert in DeviceRepository(session).list_alerts()]
