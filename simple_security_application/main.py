
from fastapi import FastAPI, Depends, HTTPException
from fastapi.security import HTTPBasic, HTTPBasicCredentials
import secrets

app = FastAPI()

security = HTTPBasic()


# Authentication
def authenticate(credentials: HTTPBasicCredentials = Depends(security)):

    username = secrets.compare_digest(
        credentials.username.encode(), b"admin"
    )

    password = secrets.compare_digest(
        credentials.password.encode(), b"admin123"
    )

    if not (username and password):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password",
            headers={"WWW-Authenticate": "Basic"}
        )

    return credentials.username


# Sample employee data
employees = [
    {
        "id": 1,
        "name": "Venkat",
        "age": 22,
        "department": "Software",
        "salary": 38000
    },
    {
        "id": 2,
        "name": "Rahul",
        "age": 25,
        "department": "Testing",
        "salary": 45000
    },
    {
        "id": 3,
        "name": "Priya",
        "age": 24,
        "department": "HR",
        "salary": 42000
    },
    {
        "id": 4,
        "name": "Kiran",
        "age": 26,
        "department": "Networking",
        "salary": 50000
    },
    {
        "id": 5,
        "name": "Arjun",
        "age": 23,
        "department": "Development",
        "salary": 40000
    }
]


# API 1: Get all employees
@app.get("/employees")
def get_employees(user: str = Depends(authenticate)):

    return {
        "message": "Employees fetched successfully",
        "logged_in_user": user,
        "total_employees": len(employees),
        "data": employees
    }


# API 2: Get employee by ID
@app.get("/employees/{emp_id}")
def get_employee(
    emp_id: int,
    user: str = Depends(authenticate)
):

    for emp in employees:

        if emp["id"] == emp_id:

            return {
                "message": "Employee found successfully",
                "logged_in_user": user,
                "data": emp
            }

    raise HTTPException(
        status_code=404,
        detail="Employee not found"
    )


# Home API
@app.get("/")
def home():

    return {
        "application": "Employee Security Application",
        "status": "Running"
    }
