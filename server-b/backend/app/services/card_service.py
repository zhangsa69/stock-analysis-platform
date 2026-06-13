"""
卡密服务 - 生成、验证、充值、查询
"""
import secrets
import string
import csv
import io
from typing import List
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.models.user import User
from app.models.card_key import CardKey
from app.models.transaction import Transaction
from app.schemas.card import (
    RechargeResponse, CardKeyItem, CardKeyListResponse,
    GenerateCardsRequest, CardExportResponse,
)


def _generate_code(prefix: str, length: int = 8) -> str:
    """生成随机卡密: {prefix}-{随机字符}"""
    chars = string.ascii_uppercase + string.digits
    random_part = "".join(secrets.choice(chars) for _ in range(length))
    return f"{prefix}-{random_part}"


async def recharge(db: AsyncSession, user: User, code: str) -> RechargeResponse:
    """
    卡密充值流程:
    1. 查询卡密
    2. 验证状态（不存在/已使用/已过期）
    3. 事务内：标记已使用 + 增加用户点数 + 记录流水
    """
    code = code.strip().upper()

    # 查询卡密
    result = await db.execute(
        select(CardKey).where(CardKey.code == code)
    )
    card = result.scalar_one_or_none()

    if card is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="卡密无效，请检查是否正确",
        )

    if card.status == "used":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="该卡密已被使用",
        )

    if card.status == "expired":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="该卡密已过期",
        )

    # 事务：标记卡密已使用 + 增加点数 + 记录流水
    card.status = "used"
    card.used_by = user.id
    card.used_at = func.now()

    old_points = float(user.points)
    user.points = old_points + float(card.value)

    await db.flush()
    await db.refresh(user)
    new_points = float(user.points)

    # 记录充值流水
    transaction = Transaction(
        user_id=user.id,
        type="recharge",
        points=float(card.value),
        points_after=new_points,
        card_code=card.code,
        note=f"卡密充值: {card.code} (类型: {card.type}, 面值: {card.value}点)",
    )
    db.add(transaction)

    return RechargeResponse(
        success=True,
        message=f"充值成功！获得 {card.value} 点",
        points=new_points,
        card_type=card.type,
        card_value=float(card.value),
    )


async def generate_cards(
    db: AsyncSession, admin: User, req: GenerateCardsRequest
) -> CardExportResponse:
    """批量生成卡密，返回 CSV 内容"""
    cards_data: List[dict] = []
    codes: List[str] = []

    for _ in range(req.count):
        code = _generate_code(req.prefix)
        codes.append(code)
        cards_data.append({
            "code": code,
            "type": req.type,
            "value": req.value,
        })

    # 批量插入
    for cd in cards_data:
        card = CardKey(
            code=cd["code"],
            type=cd["type"],
            value=cd["value"],
            status="active",
            created_by=admin.id,
        )
        db.add(card)

    await db.flush()

    # 生成 CSV
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["卡密", "类型", "面值(点数)", "状态"])
    for cd in cards_data:
        type_label = {"us_stock": "美股卡", "cn_stock": "A股卡", "points": "点数卡"}.get(cd["type"], cd["type"])
        writer.writerow([cd["code"], type_label, cd["value"], "有效"])

    csv_content = output.getvalue()
    output.close()

    return CardExportResponse(
        csv_content=csv_content,
        filename=f"card_keys_{req.prefix}_{req.count}.csv",
    )


async def list_cards(
    db: AsyncSession,
    status_filter: str = "all",
    limit: int = 50,
    offset: int = 0,
) -> CardKeyListResponse:
    """管理员查询卡密列表"""
    conditions = []
    if status_filter != "all":
        conditions.append(CardKey.status == status_filter)

    query = select(CardKey)
    if conditions:
        query = query.where(and_(*conditions))

    # 总数
    count_query = select(func.count()).select_from(CardKey)
    if conditions:
        count_query = count_query.where(and_(*conditions))
    total = (await db.execute(count_query)).scalar() or 0

    # 分页
    query = query.order_by(CardKey.created_at.desc()).offset(offset).limit(limit)
    result = await db.execute(query)
    cards = result.scalars().all()

    items = [
        CardKeyItem(
            id=c.id,
            code=c.code,
            type=c.type,
            value=float(c.value),
            status=c.status,
            created_at=c.created_at,
            used_at=c.used_at,
            used_by=c.used_by,
        )
        for c in cards
    ]

    return CardKeyListResponse(items=items, total=total)


async def export_csv(db: AsyncSession, status_filter: str = "active") -> CardExportResponse:
    """导出卡密 CSV"""
    conditions = [CardKey.status == status_filter]
    query = select(CardKey).where(and_(*conditions)).order_by(CardKey.created_at.desc())
    result = await db.execute(query)
    cards = result.scalars().all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["卡密", "类型", "面值(点数)", "状态", "创建时间"])
    for c in cards:
        type_label = {"us_stock": "美股卡", "cn_stock": "A股卡", "points": "点数卡"}.get(c.type, c.type)
        writer.writerow([
            c.code,
            type_label,
            float(c.value),
            c.status,
            c.created_at.isoformat() if c.created_at else "",
        ])

    csv_content = output.getvalue()
    output.close()

    return CardExportResponse(
        csv_content=csv_content,
        filename=f"card_keys_export_{status_filter}.csv",
    )
