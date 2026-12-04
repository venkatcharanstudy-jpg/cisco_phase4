# NetPulse Hands-on 7

This project extends the FastAPI, SQLAlchemy, SQLite, and React dashboard with device and alert analytics. The API creates missing tables on startup; existing device rows are not reset.

## Run

From this directory, install the Python requirements and start the API:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q
uvicorn app.main:app --reload --port 8001
```

In another terminal, start the dashboard:

```bash
cd frontend
npm ci
npm run dev
```

The dashboard is served at `http://localhost:5174/`; the API documentation is at `http://127.0.0.1:8001/docs`.

## Demo Alerts

Add at least one device in the dashboard first. From the project root, the seed command backs up the existing SQLite file before inserting clearly marked alerts. A second run does not duplicate them:

```bash
python -m scripts.seed_demo_alerts
```

The command prints the backup path and inserted alert IDs. Remove only these marked demo alerts with:

```bash
python -m scripts.seed_demo_alerts --cleanup
```

Set `NETPULSE_DATABASE_URL` when using a database file other than `./netpulse.db`. The seed utility intentionally rejects non-SQLite and in-memory databases, and does not create or modify device records.