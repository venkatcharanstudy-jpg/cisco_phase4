# CommerceHub - SOLID and Design Patterns

Refactored FastAPI order API using SRP, dependency inversion, a repository
protocol, and FastAPI dependency injection.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m pytest -q
python -m uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs.
