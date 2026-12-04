# NetPulse

Hands-on 3 persists devices and alerts in SQLite. The request-scoped session
commits or rolls back the status change and alert together. SQLite requires no
username or password.

## Endpoints

- `POST /devices` - register a device (409 if the ID already exists)
- `GET /devices` - list devices
- `GET /devices/summary` - totals, online/offline counts, sorted unique device types
- `GET /devices/{device_id}` - get one device (404 if missing)
- `PATCH /devices/{device_id}/status` - update status; online to offline creates one alert
- `GET /devices/{device_id}/probe` - simulated probe; does not change status or alerts
- `GET /alerts` - list alerts
- `GET /health` - health check

## Running

```bash
pip install -r requirements.txt
uvicorn app.main:app --reload
python -m pytest -q
python -m examples.async_probe_demo
python -m examples.sqlite_crud_demo
```

## Persistent data and runtime

Data in `netpulse.db` survives restarts; tests use isolated temporary databases.
Uvicorn is an ASGI server and FastAPI is an ASGI application; ASGI supports async
endpoints, unlike traditional synchronous WSGI. The simulated async probe uses a
synchronous database lookup, which can briefly block the event loop.
