from typing import Protocol

from app.models import OrderResponse


class OrderRepository(Protocol):
    def save(self, order: OrderResponse) -> OrderResponse:
        ...

    def list_all(self) -> list[OrderResponse]:
        ...


class InMemoryOrderRepository:
    def __init__(self) -> None:
        self._orders: list[OrderResponse] = []
        self._next_order_id = 1

    def save(self, order: OrderResponse) -> OrderResponse:
        saved_order = order.model_copy(update={"order_id": self._next_order_id})
        self._next_order_id += 1
        self._orders.append(saved_order)
        return saved_order

    def list_all(self) -> list[OrderResponse]:
        return list(self._orders)
