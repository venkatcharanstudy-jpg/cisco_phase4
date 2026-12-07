from app.models import OrderItem, OrderRequest
from app.repository import InMemoryOrderRepository
from app.service import OrderService


def test_calculate_sample_total() -> None:
    repository = InMemoryOrderRepository()
    service = OrderService(repository)
    items = [
        OrderItem(name="Notebook", quantity=2, unit_price=50),
        OrderItem(name="Pen", quantity=1, unit_price=20),
    ]

    assert service.calculate_total(items) == 120.0


def test_create_and_list_order() -> None:
    repository = InMemoryOrderRepository()
    service = OrderService(repository)
    request = OrderRequest(
        customer_name="Anu",
        items=[
            {"name": "Notebook", "quantity": 2, "unit_price": 50},
            {"name": "Pen", "quantity": 1, "unit_price": 20},
        ],
    )

    created = service.create_order(request)

    assert created.order_id == 1
    assert created.total == 120.0
    assert service.list_orders() == [created]
