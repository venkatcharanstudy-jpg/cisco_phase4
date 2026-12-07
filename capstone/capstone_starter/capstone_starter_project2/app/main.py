from fastapi import Depends, FastAPI, status

from app.models import OrderRequest, OrderResponse
from app.repository import InMemoryOrderRepository, OrderRepository
from app.service import OrderService

app = FastAPI(title="CommerceHub SOLID Order Management API")
_repository = InMemoryOrderRepository()


def get_repository() -> OrderRepository:
    return _repository


def get_order_service(repository: OrderRepository = Depends(get_repository)) -> OrderService:
    return OrderService(repository)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/orders", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    request: OrderRequest,
    service: OrderService = Depends(get_order_service),
) -> OrderResponse:
    return service.create_order(request)


@app.get("/orders", response_model=list[OrderResponse], status_code=status.HTTP_200_OK)
def list_orders(service: OrderService = Depends(get_order_service)) -> list[OrderResponse]:
    return service.list_orders()
