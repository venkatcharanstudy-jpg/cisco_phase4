import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL, create_engine

load_dotenv(Path(__file__).with_name(".env"))


def make_engine(database_name):
    url = URL.create(
        "mysql+pymysql",
        username=os.getenv("DB_USER", "admin"),
        password=os.getenv("DB_PASSWORD", "Admin123"),
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        database=database_name,
        query={"charset": "utf8mb4"},
    )
    return create_engine(url, pool_pre_ping=True)