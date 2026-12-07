# Employee CRUD API

A FastAPI and MySQL employee API using HTTP Basic authentication.

## Setup

1. Start MySQL and create or choose a MySQL account with permission to create
   the database and tables, and read and write their rows.
2. Update `.env` with the MySQL host, port, user and password. The supplied
   local `.env` seeds the application user `admin` with password `Admin123`.
   If `.env` is absent, copy `.env.example` to `.env` and set `ADMIN_PASSWORD`.
   The MySQL account is separate from the application user.
3. From this directory:

   ```sh
   python3 -m venv .venv
   .venv/bin/pip install -r requirements.txt
   .venv/bin/uvicorn main:app --reload
   ```

## React frontend

The [frontend](frontend) folder contains a React (Vite) app with register,
login and employee management screens. With the API running:

```sh
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Only registered users can log in; unregistered or
wrong credentials are rejected by the API with `401`. Credentials are kept in
memory only, so refreshing the page logs you out.

The frontend calls `http://127.0.0.1:8000` by default; override with
`VITE_API_URL`. The API allows CORS from `http://localhost:5173` and
`http://127.0.0.1:5173`; override with a comma-separated `FRONTEND_ORIGINS` in
`.env`.

On startup the app creates the configured database and the `users` and
`employees` tables if they do not exist. It adds the configured admin user if
the username is not already present; it does not overwrite existing passwords.
Changing `ADMIN_PASSWORD` later does not change an existing user's password.
Startup fails if MySQL is unavailable or the account lacks the required
permissions.

Visit http://127.0.0.1:8000/docs to try the endpoints.

Public endpoints:

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/register` | Register a user: `{"username": "venkat", "password": "secret123"}` (username 3+ chars of letters, digits, `.`, `_`, `-`; password 6+ chars). Duplicate usernames return `409`. |

Authenticated endpoints (HTTP Basic, registered users only):

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/login` | Verify credentials; returns `{"username": ...}` |
| GET | `/employees` | List employees |
| GET | `/employees/{id}` | Get an employee |
| POST | `/employees` | Create an employee |
| PUT | `/employees/{id}` | Replace an employee |
| DELETE | `/employees/{id}` | Delete an employee |

Example request body for POST (the employee ID must be a unique positive
integer up to 2147483647):

```json
{"id": 101, "name": "Venkat", "age": 22, "department": "Software", "salary": 38000}
```

For PUT, the employee ID is supplied in the URL instead:

```json
{"name": "Venkat", "age": 22, "department": "Software", "salary": 38000}
```

Missing or invalid credentials return `401` with `{"detail":"Invalid credentials"}`
and a Basic authentication challenge. Missing employees return `404`.
Creating an employee with an existing ID returns `409`.
Existing tables are not altered at startup; even if an existing `employees`
table still has `AUTO_INCREMENT`, the API requires an ID for every creation.

**Security:** Passwords are stored as plaintext as requested. HTTP Basic also
transmits credentials with every request. This is suitable only for a trusted
demo; use HTTPS and a proper password-hashing scheme for real deployments.
The local `.env` file is ignored by Git and should not be committed.
