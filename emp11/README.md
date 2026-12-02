# Emp11 Employee Management API

A layered FastAPI service for adding employees, getting all employees, and getting an employee by ID. The React frontend uses Axios. Supply the employee ID (`eid`) manually when creating a record.

This project is copied from `employee_management`. Its copied `.env` uses the same MySQL database and `employees` table. Existing records are shared, and adding an employee here also makes it visible in the original project. Update and delete endpoints are not exposed in this copy.

## Setup

1. Keep the copied `.env` to use the original MySQL database. `.env` is ignored by Git.
2. Create and activate a virtual environment, then install dependencies:

   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```

3. Ensure MySQL is running. The existing database and `employees` table are reused; no data import or table reset is required.

4. Start the API:

   ```bash
   cd /home/venkave7615/Desktop/cisco/emp11
   .venv/bin/python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
   ```

5. Open Swagger UI at [http://127.0.0.1:8001/docs](http://127.0.0.1:8001/docs).

The API also initializes the database and table on startup, so the explicit setup command is optional after configuring MySQL.

## Layers

- `app/routes`: HTTP endpoints and dependency wiring.
- `app/services`: employee use cases and not-found handling.
- `app/repositories`: SQLAlchemy persistence operations.
- `app/models` and `app/db`: ORM model, engine, sessions, and schema setup.
- `app/schemas`: Pydantic request/response validation.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/employees` | Add an employee with a manually supplied `eid` |
| `GET` | `/employees` | Get all employees |
| `GET` | `/employees/{eid}` | Get one employee |
| `GET` | `/health` | Health check |

Validation rules: `eid` must be positive; names and designation are 2-100 non-blank characters; age is 18-100; salary must be non-negative with at most two decimal places. Invalid input returns `422`, duplicate IDs return `409`, and missing employee IDs return `404`.

## Tests

Run `.venv/bin/python -m pytest`. Tests use an in-memory SQLite database and do not modify the MySQL database. They also verify that update and delete requests return `405 Method Not Allowed`.

## React frontend

Start the FastAPI server on port `8001`, then in a second terminal run:

```bash
cd /home/venkave7615/Desktop/cisco/emp11/frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally [http://localhost:5174](http://localhost:5174)). The Vite dev server proxies `/employees` and `/health` to the copied API on port `8001`, so the original project can keep running on ports `5173` and `8000`. Axios sends `POST /employees`, `GET /employees`, and `GET /employees/{eid}` requests. The frontend validates employee IDs, names, age, salary, and designation before sending requests. Click an employee's name or view icon to load that record by ID.

Employee records and statistics are hidden initially. Use the **Employee action** dropdown to choose **Add employee**, **Display all employees**, **Get employee by ID**, or **Hide employees**. The ID lookup validates the entered ID and displays the matching profile or a not-found message.

### Proxy connection refused

`ECONNREFUSED 127.0.0.1:8001` means the frontend cannot connect to the API. Keep Vite running and start the backend in a separate terminal from the project directory:

```bash
cd /home/venkave7615/Desktop/cisco/emp11
.venv/bin/python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Verify [http://127.0.0.1:8001/health](http://127.0.0.1:8001/health) returns `{"status":"ok"}`, then reload the frontend. If the API exits during startup, check its terminal output and confirm MySQL is running and the connection settings in `.env` are correct.