# NetPulse Hands-on 6

FastAPI with SQLite and a React dashboard with registration, search and filters.
SQLite requires no login.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q
python scripts/seed_devices.py
python -m uvicorn app.main:app --reload --port 8001
```

In another terminal:

```bash
cd frontend
npm ci
npm run build
npm run dev
```

Open http://localhost:5174/ and http://127.0.0.1:8001/docs. Run projects 6 and
7 separately because they use the same ports. Screenshots are in `screenshots/`.