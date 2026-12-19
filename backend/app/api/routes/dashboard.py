from datetime import date, datetime, time, timedelta
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import Date, cast, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.database import get_db
from app.models.inventory import Inventory
from app.models.product import Product
from app.models.transaction import Transaction, TransactionType
from app.schemas.dashboard import DashboardMovement, DashboardSummary


router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummary)
async def get_dashboard_summary(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: CurrentUser,
    days: int = Query(7, ge=7, le=365),
    location_id: Optional[int] = None,
):
    today = datetime.utcnow().date()
    start_day = today - timedelta(days=days - 1)
    start_at = datetime.combine(start_day, time.min)

    product_count = await db.scalar(
        select(func.count(Product.id)).where(Product.is_active.is_(True))
    )

    stock_value_query = (
        select(func.coalesce(func.sum(Inventory.quantity * Product.cost_price), 0))
        .join(Product, Product.id == Inventory.product_id)
        .where(Product.is_active.is_(True))
    )
    low_stock_query = (
        select(func.count(Inventory.id))
        .join(Product, Product.id == Inventory.product_id)
        .where(
            Product.is_active.is_(True),
            Inventory.quantity <= Inventory.reorder_level,
        )
    )
    if location_id is not None:
        stock_value_query = stock_value_query.where(Inventory.location_id == location_id)
        low_stock_query = low_stock_query.where(Inventory.location_id == location_id)
    stock_value = await db.scalar(stock_value_query)
    low_stock_count = await db.scalar(low_stock_query)

    transaction_query = select(func.count(Transaction.id)).where(Transaction.created_at >= start_at)
    movement_query = (
        select(
            cast(Transaction.created_at, Date),
            Transaction.type,
            func.sum(Transaction.quantity),
        )
        .where(Transaction.created_at >= start_at)
        .group_by(cast(Transaction.created_at, Date), Transaction.type)
    )
    if location_id is not None:
        transaction_query = transaction_query.where(Transaction.location_id == location_id)
        movement_query = movement_query.where(Transaction.location_id == location_id)
    transaction_count = await db.scalar(transaction_query)
    rows = (await db.execute(movement_query)).all()

    by_day: dict[date, dict[str, int]] = {}
    for row_day, transaction_type, quantity in rows:
        if transaction_type == TransactionType.STOCK_IN:
            by_day.setdefault(row_day, {"stock_in": 0, "stock_out": 0})["stock_in"] = int(quantity)
        elif transaction_type == TransactionType.STOCK_OUT:
            by_day.setdefault(row_day, {"stock_in": 0, "stock_out": 0})["stock_out"] = int(quantity)

    movement = [
        DashboardMovement(
            day=(start_day + timedelta(days=offset)).isoformat(),
            stock_in=by_day.get(start_day + timedelta(days=offset), {}).get("stock_in", 0),
            stock_out=by_day.get(start_day + timedelta(days=offset), {}).get("stock_out", 0),
        )
        for offset in range(days)
    ]
    return DashboardSummary(
        product_count=product_count or 0,
        stock_value=stock_value or 0,
        low_stock_count=low_stock_count or 0,
        transaction_count=transaction_count or 0,
        movement=movement,
    )
