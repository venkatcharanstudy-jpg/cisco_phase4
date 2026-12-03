import os
from contextlib import asynccontextmanager

import httpx
from fastapi import Depends, FastAPI, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import String, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

from database import make_engine

engine = make_engine("employees_db")
SessionLocal = sessionmaker(bind=engine)
DEPARTMENT_SERVICE_URL = os.getenv("DEPARTMENT_SERVICE_URL", "http://127.0.0.1:8002").rstrip("/")


class Base(DeclarativeBase):
    pass


class Employee(Base):
    __tablename__ = "employees"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    department_id: Mapped[int]


class EmployeeCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    email: str = Field(max_length=254, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    department_id: int = Field(gt=0)


class EmployeeRead(EmployeeCreate):
    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True)

    id: int


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    yield
    engine.dispose()


app = FastAPI(title="Employee Service", lifespan=lifespan)


def get_db():
    with SessionLocal() as session:
        yield session


def check_department(department_id: int):
    try:
        response = httpx.get(
            f"{DEPARTMENT_SERVICE_URL}/departments/{department_id}", timeout=5.0
        )
    except httpx.RequestError:
        raise HTTPException(status_code=503, detail="Departments service unavailable")
    if response.status_code == 404:
        raise HTTPException(status_code=400, detail="Department does not exist")
    if response.status_code != 200:
        raise HTTPException(status_code=503, detail="Departments service unavailable")


@app.post("/employees", response_model=EmployeeRead, status_code=201)
def add_employee(payload: EmployeeCreate, db: Session = Depends(get_db)):
    check_department(payload.department_id)
    employee = Employee(**payload.model_dump())
    db.add(employee)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Employee email already exists")
    db.refresh(employee)
    return employee


@app.get("/employees", response_model=list[EmployeeRead])
def get_employees(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    return db.scalars(select(Employee).order_by(Employee.id).offset(offset).limit(limit)).all()


@app.get("/employees/{employee_id}", response_model=EmployeeRead)
def get_employee(employee_id: int, db: Session = Depends(get_db)):
    employee = db.get(Employee, employee_id)
    if employee is None:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee