# CommerceHub - Layered Architecture

FastAPI Order Management API with presentation, business, and in-memory storage layers.

## Run

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000/docs.

Data is stored only while the server is running.
