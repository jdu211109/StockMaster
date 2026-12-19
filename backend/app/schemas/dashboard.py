from decimal import Decimal

from pydantic import BaseModel


class DashboardMovement(BaseModel):
    day: str
    stock_in: int
    stock_out: int


class DashboardSummary(BaseModel):
    product_count: int
    stock_value: Decimal
    low_stock_count: int
    transaction_count: int
    movement: list[DashboardMovement]
