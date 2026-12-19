from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import AdminUser
from app.core.database import get_db
from app.models.user import User, UserRole
from app.schemas.user import UserListResponse, UserResponse, UserUpdate


router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=UserListResponse)
async def list_users(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: AdminUser,
    page: int = Query(1, ge=1),
    size: int = Query(50, ge=1, le=100),
):
    total = await db.scalar(select(func.count(User.id)))
    result = await db.execute(
        select(User).order_by(User.full_name).offset((page - 1) * size).limit(size)
    )
    return UserListResponse(
        items=list(result.scalars().all()),
        total=total or 0,
        page=page,
        size=size,
    )


@router.put("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    user_data: UserUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: AdminUser,
):
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    updates = user_data.model_dump(exclude_unset=True)
    new_role = updates.get("role", user.role)
    new_active = updates.get("is_active", user.is_active)
    if user.role == UserRole.ADMIN and user.is_active and (
        new_role != UserRole.ADMIN or not new_active
    ):
        active_admins = await db.scalar(
            select(func.count(User.id)).where(
                User.role == UserRole.ADMIN,
                User.is_active.is_(True),
            )
        )
        if active_admins == 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least one active administrator must remain",
            )

    for field, value in updates.items():
        setattr(user, field, value)
    await db.commit()
    await db.refresh(user)
    return user
