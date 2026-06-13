"""
用户 API - 用户信息、交易流水
"""
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.user import User
from app.models.transaction import Transaction
from app.core.dependencies import get_current_user
from app.schemas.auth import UserInfoResponse
from app.schemas.analysis import PointsCheckResponse
from app.services import auth_service, task_service

router = APIRouter(prefix="/user", tags=["用户"])


@router.get("/me", response_model=UserInfoResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    """获取当前用户信息"""
    return await auth_service.get_me(current_user)


@router.get("/points", response_model=PointsCheckResponse)
async def get_points(current_user: User = Depends(get_current_user)):
    """获取当前点数信息"""
    return await task_service.get_points_info(current_user)


@router.get("/transactions", response_model=dict)
async def get_transactions(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """获取交易流水"""
    from sqlalchemy import func

    count_query = select(func.count()).select_from(
        Transaction
    ).where(Transaction.user_id == current_user.id)
    total = (await db.execute(count_query)).scalar() or 0

    query = (
        select(Transaction)
        .where(Transaction.user_id == current_user.id)
        .order_by(desc(Transaction.created_at))
        .offset(offset)
        .limit(limit)
    )
    result = await db.execute(query)
    transactions = result.scalars().all()

    items = [
        {
            "id": str(t.id),
            "type": t.type,
            "points": float(t.points),
            "points_after": float(t.points_after),
            "card_code": t.card_code,
            "task_id": str(t.task_id) if t.task_id else None,
            "note": t.note,
            "created_at": t.created_at.isoformat() if t.created_at else None,
        }
        for t in transactions
    ]

    return {"items": items, "total": total}
