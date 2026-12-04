# NetPulse Hands-on 5

FastAPI with SQLite and a React inventory dashboard. SQLite requires no login.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q
python scripts/seed_devices.py
python -m uvicorn app.main:app --reload --port 8000
```

In another terminal:

```bash
cd frontend
npm ci
npm run build
npm run dev
```

Open http://localhost:5173/ and http://127.0.0.1:8000/docs. The seed is
repeatable and does not overwrite existing devices. Screenshots are in `screenshots/`.