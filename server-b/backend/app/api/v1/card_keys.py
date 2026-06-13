"""
卡密 API - 用户充值 + 管理员批量生成、查询、导出
"""
from fastapi import APIRouter, Depends, Query
from fastapi.responses import PlainTextResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.user import User
from app.core.dependencies import get_current_user, get_current_admin
from app.schemas.card import (
    RechargeRequest, RechargeResponse,
    GenerateCardsRequest, CardKeyListResponse, CardExportResponse,
)
from app.services import card_service

router = APIRouter(prefix="/card", tags=["卡密"])


# ========== 用户端：卡密充值 ==========

@router.post("/recharge", response_model=RechargeResponse)
async def recharge(
    req: RechargeRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """用户提交卡密充值"""
    return await card_service.recharge(db, current_user, req.code)


# ========== 管理端：卡密管理 ==========

admin_router = APIRouter(prefix="/admin/cards", tags=["管理-卡密"])


@admin_router.post("/generate", response_model=CardExportResponse)
async def generate_cards(
    req: GenerateCardsRequest,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """管理员批量生成卡密，返回 CSV"""
    return await card_service.generate_cards(db, admin, req)


@admin_router.get("", response_model=CardKeyListResponse)
async def list_cards(
    status: str = Query(default="all", description="筛选状态: all / active / used / expired"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """管理员查看卡密列表"""
    return await card_service.list_cards(db, status_filter=status, limit=limit, offset=offset)


@admin_router.get("/export", response_class=PlainTextResponse)
async def export_cards(
    status: str = Query(default="active", description="导出状态"),
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    """管理员导出卡密 CSV"""
    result = await card_service.export_csv(db, status_filter=status)
    return PlainTextResponse(
        content=result.csv_content,
        media_type="text/csv; charset=utf-8-sig",
        headers={"Content-Disposition": f"attachment; filename={result.filename}"},
    )
