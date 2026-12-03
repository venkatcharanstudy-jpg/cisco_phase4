from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import String, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

from database import make_engine

engine = make_engine("departments_db")
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


class Department(Base):
    __tablename__ = "departments"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)


class DepartmentCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)


class DepartmentRead(DepartmentCreate):
    model_config = ConfigDict(from_attributes=True, str_strip_whitespace=True)

    id: int


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(engine)
    yield
    engine.dispose()


app = FastAPI(title="Departments Service", lifespan=lifespan)


def get_db():
    with SessionLocal() as session:
        yield session


@app.post("/departments", response_model=DepartmentRead, status_code=201)
def add_department(payload: DepartmentCreate, db: Session = Depends(get_db)):
    department = Department(name=payload.name)
    db.add(department)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Department name already exists")
    db.refresh(department)
    return department


@app.get("/departments", response_model=list[DepartmentRead])
def get_departments(
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    return db.scalars(select(Department).order_by(Department.id).offset(offset).limit(limit)).all()


@app.get("/departments/{department_id}", response_model=DepartmentRead)
def get_department(department_id: int, db: Session = Depends(get_db)):
    department = db.get(Department, department_id)
    if department is None:
        raise HTTPException(status_code=404, detail="Department not found")
    return department