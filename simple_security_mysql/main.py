import os
import re
import secrets
from contextlib import asynccontextmanager, contextmanager
from decimal import Decimal
from pathlib import Path
from typing import Annotated

import pymysql
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from pydantic import BaseModel, Field
from pymysql.cursors import DictCursor


load_dotenv(Path(__file__).with_name(".env"))

DB_NAME = os.getenv("MYSQL_DATABASE", "employee_db")
if not re.fullmatch(r"[A-Za-z0-9_]{1,64}", DB_NAME):
    raise ValueError("MYSQL_DATABASE must contain only letters, numbers, and underscores")

DB_CONFIG = {
    "host": os.getenv("MYSQL_HOST", "127.0.0.1"),
    "port": int(os.getenv("MYSQL_PORT", "3306")),
    "user": os.getenv("MYSQL_USER", "root"),
    "password": os.getenv("MYSQL_PASSWORD", ""),
    "charset": "utf8mb4",
    "cursorclass": DictCursor,
    "autocommit": True,
}


@contextmanager
def connection(database: bool = True):
    conn = pymysql.connect(**DB_CONFIG, database=DB_NAME if database else None)
    try:
        yield conn
    finally:
        conn.close()


def initialize_database():
    admin_username = os.getenv("ADMIN_USERNAME")
    admin_password = os.getenv("ADMIN_PASSWORD")
    if not admin_username or not admin_password:
        raise ValueError("ADMIN_USERNAME and ADMIN_PASSWORD must be set in .env")

    with connection(database=False) as conn, conn.cursor() as cursor:
        cursor.execute(
            f"CREATE DATABASE IF NOT EXISTS `{DB_NAME}` "
            "CHARACTER SET utf8mb4 COLLATE utf8mb4_bin"
        )

    with connection() as conn, conn.cursor() as cursor:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS employees (
                id INT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                age INT NOT NULL,
                department VARCHAR(255) NOT NULL,
                salary DECIMAL(12, 2) NOT NULL
            )
            """
        )
        cursor.execute(
            """
            INSERT INTO users (username, password) VALUES (%s, %s)
            ON DUPLICATE KEY UPDATE username = username
            """,
            (admin_username, admin_password),
        )


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database()
    yield


app = FastAPI(title="Employee CRUD API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "FRONTEND_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)


class BasicAuth(HTTPBasic):
    async def __call__(self, request: Request):
        try:
            return await super().__call__(request)
        except HTTPException as exc:
            if exc.status_code != status.HTTP_401_UNAUTHORIZED:
                raise
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials",
                headers={"WWW-Authenticate": "Basic"},
            ) from exc


security = BasicAuth(auto_error=False)


def authenticate(credentials: Annotated[HTTPBasicCredentials | None, Depends(security)]):
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid credentials",
        headers={"WWW-Authenticate": "Basic"},
    )
    if credentials is None:
        raise unauthorized

    with connection() as conn, conn.cursor() as cursor:
        cursor.execute(
            "SELECT username, password FROM users WHERE BINARY username = BINARY %s",
            (credentials.username,),
        )
        user = cursor.fetchone()

    if user is None or not secrets.compare_digest(
        user["password"].encode("utf-8"), credentials.password.encode("utf-8")
    ):
        raise unauthorized
    return user["username"]


class Employee(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    age: int = Field(ge=0, le=150)
    department: str = Field(min_length=1, max_length=255)
    salary: Decimal = Field(ge=0, max_digits=12, decimal_places=2)


class EmployeeCreate(Employee):
    id: int = Field(gt=0, le=2147483647)


Auth = Annotated[str, Depends(authenticate)]


class UserRegister(BaseModel):
    username: str = Field(min_length=3, max_length=255, pattern=r"^[A-Za-z0-9_.-]+$")
    password: str = Field(min_length=6, max_length=255)


@app.post("/register", status_code=status.HTTP_201_CREATED)
def register(new_user: UserRegister):
    with connection() as conn, conn.cursor() as cursor:
        try:
            cursor.execute(
                "INSERT INTO users (username, password) VALUES (%s, %s)",
                (new_user.username, new_user.password),
            )
        except pymysql.IntegrityError as exc:
            if exc.args and exc.args[0] == 1062:
                raise HTTPException(status_code=409, detail="Username already exists") from exc
            raise
    return {"username": new_user.username}


@app.post("/login")
def login(user: Auth):
    return {"username": user}


@app.get("/employees")
def list_employees(user: Auth):
    with connection() as conn, conn.cursor() as cursor:
        cursor.execute("SELECT id, name, age, department, salary FROM employees ORDER BY id")
        return cursor.fetchall()


@app.get("/employees/{employee_id}")
def get_employee(employee_id: int, user: Auth):
    with connection() as conn, conn.cursor() as cursor:
        cursor.execute(
            "SELECT id, name, age, department, salary FROM employees WHERE id = %s",
            (employee_id,),
        )
        employee = cursor.fetchone()
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@app.post("/employees", status_code=status.HTTP_201_CREATED)
def create_employee(employee: EmployeeCreate, user: Auth):
    with connection() as conn, conn.cursor() as cursor:
        try:
            cursor.execute(
                "INSERT INTO employees (id, name, age, department, salary) "
                "VALUES (%s, %s, %s, %s, %s)",
                (employee.id, employee.name, employee.age, employee.department, employee.salary),
            )
        except pymysql.IntegrityError as exc:
            if exc.args and exc.args[0] == 1062:
                raise HTTPException(status_code=409, detail="Employee ID already exists") from exc
            raise
    return get_employee(employee.id, user)


@app.put("/employees/{employee_id}")
def update_employee(employee_id: int, employee: Employee, user: Auth):
    with connection() as conn, conn.cursor() as cursor:
        cursor.execute(
            "UPDATE employees SET name = %s, age = %s, department = %s, salary = %s "
            "WHERE id = %s",
            (employee.name, employee.age, employee.department, employee.salary, employee_id),
        )
    return get_employee(employee_id, user)


@app.delete("/employees/{employee_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_employee(employee_id: int, user: Auth):
    with connection() as conn, conn.cursor() as cursor:
        cursor.execute("DELETE FROM employees WHERE id = %s", (employee_id,))
        deleted = cursor.rowcount
    if not deleted:
        raise HTTPException(status_code=404, detail="Employee not found")
