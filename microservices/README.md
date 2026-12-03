# Employee and Department Microservices

Two small Python FastAPI services with MySQL persistence. Only **add (POST)** and
**get (GET)** operations are implemented. No update or delete endpoints.

| Service | Port | MySQL database | API docs |
| --- | --- | --- | --- |
| gateway | 8000 | none | http://127.0.0.1:8000/docs |
| emp | 8001 | employees_db | http://127.0.0.1:8001/docs |
| departments | 8002 | departments_db | http://127.0.0.1:8002/docs |

A React frontend in `frontend/` provides employee and department directories,
search, department filtering, sorting, pagination, record details, and forms for
adding records. It uses only the API gateway, never the individual services.

Each service owns its database. Employees store a department ID; the employee
service validates it through the departments HTTP API before inserting a record.
Employee reads do not depend on the departments service being available.

The API gateway is the single client entry point. It forwards `/employees`
requests to emp and `/departments` requests to departments using HTTPX. It has no
database and preserves upstream response bodies and status codes. The employee
service still calls the departments service directly when checking a department.

## Setup

Requires Python 3.10+ and a running MySQL 8+ server on localhost:3306.
Run the following from this directory:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
mysql -u admin -p < setup.sql
```

Enter `Admin123` at the MySQL password prompt. The application defaults to user
`admin` and password `Admin123`; change connection settings in `.env` as needed.
The MySQL account must already exist and have permission to create the two
databases and their tables, and read/write their data. If it cannot create
databases, ask your database administrator to run `setup.sql` and grant this
account the necessary access. Tables are created automatically on service startup.
These are local development credentials; do not use them in production.
The HTTP APIs have no authentication and should only be exposed locally.

On Debian/Ubuntu, if pip or venv is missing, install `python3-venv` and
`python3-pip` using your system package manager first.

## Run

Start the departments service in one terminal:

```bash
source .venv/bin/activate
uvicorn departments:app --reload --host 127.0.0.1 --port 8002
```

Start the employee service in another terminal, from the same directory:

```bash
source .venv/bin/activate
uvicorn emp:app --reload --host 127.0.0.1 --port 8001
```

Start the gateway in a third terminal, from the same directory:

```bash
source .venv/bin/activate
uvicorn gateway:app --reload --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000/docs to call both services from one Swagger page.
POST bodies use the same JSON fields shown below. GET list endpoints also accept
`offset` and `limit` query parameters through the gateway. Set
`EMPLOYEE_SERVICE_URL` and `DEPARTMENT_SERVICE_URL` in `.env` to change the upstream
addresses. An unreachable upstream returns 503; an upstream timeout returns 504.

## React Frontend

Requires Node.js 20.19+ and npm. Keep all three Python services running as shown
above, then start the frontend in a fourth terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://127.0.0.1:5173 (or the URL Vite prints if that port is in use).
Create a department first, then select it when adding an employee. The interface
displays backend validation and duplicate-record errors; editing and deleting are
not offered because the backend does not implement those operations.

The request path is:

```text
React browser -> /api/employees or /api/departments
              -> Vite proxy -> API gateway :8000
                            -> employee :8001 / departments :8002 -> MySQL
```

Vite strips `/api` before forwarding to the gateway. This same-origin proxy
avoids needing CORS changes in the Python applications. To use a different
gateway address, copy `frontend/.env.example` to `frontend/.env`, set
`GATEWAY_URL`, and restart Vite. Do not point it at an individual service.

From `frontend/`, run:

```bash
npm test
npm run build
npm run preview
```

The preview server also proxies `/api` to the gateway. For production, serve
`frontend/dist` behind a web server configured to forward `/api/*` to the gateway
with the `/api` prefix removed. `GATEWAY_URL` configures Vite, not the compiled
browser bundle; a static file host alone cannot proxy API requests. Add
authentication and HTTPS before exposing this application publicly. Google Fonts
are optional; the UI falls back to local sans-serif fonts without internet.

## Try the APIs

Add a department first, then use its returned ID when adding an employee:

```bash
curl -X POST http://127.0.0.1:8000/departments \
  -H 'Content-Type: application/json' \
  -d '{"name":"Engineering"}'

curl http://127.0.0.1:8000/departments
curl http://127.0.0.1:8000/departments/1

curl -X POST http://127.0.0.1:8000/employees \
  -H 'Content-Type: application/json' \
  -d '{"name":"Alex","email":"alex@example.com","department_id":1}'

curl http://127.0.0.1:8000/employees
curl http://127.0.0.1:8000/employees/1
```

List endpoints accept `offset` (default 0) and `limit` (default 100, max 1000).
Department names and employee emails must be unique. Invalid input returns 422,
duplicates return 409, missing records return 404, a nonexistent department during
employee creation returns 400, and an unavailable departments service returns 503.

## Tests

```bash
python -m pytest -q
```

Tests use isolated SQLite databases and route department lookups to the department
test client. Gateway tests use HTTPX mock transports connected to these service
clients. They do not require or modify MySQL; live MySQL setup must be checked
separately.