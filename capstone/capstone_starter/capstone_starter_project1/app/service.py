from app.models import OrderRequest, OrderResponse
from app.repository import OrderRepository


class OrderService:
    def __init__(self, repository: OrderRepository) -> None:
        self.repository = repository

    def create_order(self, request: OrderRequest) -> OrderResponse:
        total = round(
            sum(item.quantity * item.unit_price for item in request.items),
            2,
        )
        order = OrderResponse(
            order_id=0,
            customer_name=request.customer_name,
            items=request.items,
            total=total,
        )
        return self.repository.save(order)

    def list_orders(self) -> list[OrderResponse]:
        return self.repository.list_all()
