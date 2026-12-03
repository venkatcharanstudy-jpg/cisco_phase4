import os
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request, Response

load_dotenv(Path(__file__).with_name(".env"))

EMPLOYEE_SERVICE_URL = os.getenv("EMPLOYEE_SERVICE_URL", "http://127.0.0.1:8001").rstrip("/")
DEPARTMENT_SERVICE_URL = os.getenv("DEPARTMENT_SERVICE_URL", "http://127.0.0.1:8002").rstrip("/")


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with httpx.AsyncClient(timeout=httpx.Timeout(10.0, connect=3.0)) as client:
        app.state.client = client
        yield


app = FastAPI(title="Employee and Department API Gateway", lifespan=lifespan)


async def forward(request: Request, service_url: str, path: str, payload=None):
    try:
        response = await request.app.state.client.request(
            method=request.method,
            url=f"{service_url}{path}",
            params=request.query_params.multi_items(),
            json=payload,
        )
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="Upstream service timed out")
    except httpx.RequestError:
        raise HTTPException(status_code=503, detail="Upstream service unavailable")
    return Response(
        content=response.content,
        status_code=response.status_code,
        media_type=response.headers.get("content-type", "application/json"),
    )


@app.get("/departments", tags=["Departments"])
async def get_departments(request: Request):
    return await forward(request, DEPARTMENT_SERVICE_URL, "/departments")


@app.post("/departments", tags=["Departments"], status_code=201)
async def add_department(request: Request, payload: dict):
    return await forward(request, DEPARTMENT_SERVICE_URL, "/departments", payload)


@app.get("/departments/{department_id}", tags=["Departments"])
async def get_department(department_id: int, request: Request):
    return await forward(request, DEPARTMENT_SERVICE_URL, f"/departments/{department_id}")


@app.get("/employees", tags=["Employees"])
async def get_employees(request: Request):
    return await forward(request, EMPLOYEE_SERVICE_URL, "/employees")


@app.post("/employees", tags=["Employees"], status_code=201)
async def add_employee(request: Request, payload: dict):
    return await forward(request, EMPLOYEE_SERVICE_URL, "/employees", payload)


@app.get("/employees/{employee_id}", tags=["Employees"])
async def get_employee(employee_id: int, request: Request):
    return await forward(request, EMPLOYEE_SERVICE_URL, f"/employees/{employee_id}")