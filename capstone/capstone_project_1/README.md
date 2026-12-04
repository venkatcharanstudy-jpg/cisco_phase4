# NetPulse Hands-on 1

An in-memory FastAPI modular monolith. Routes handle HTTP, the service applies
business rules, the repository owns storage, and events record offline alerts.
The repository can later be replaced with a database implementation.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q
python -m uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs. Data resets on restart. Register an online
device, patch it offline twice, and inspect `/alerts`: only one alert is created.
FastAPI generates `/openapi.json` from the routes and Pydantic models.