"""
任务服务 - 创建分析任务、点数扣减、队列操作、状态查询
"""
import json
from uuid import UUID
from typing import List
from sqlalchemy import select, func, desc
from sqlalchemy.ext.asyncio import AsyncSession
import redis.asyncio as aioredis
from fastapi import HTTPException, status

from app.models.user import User
from app.models.task import AnalysisTask
from app.models.transaction import Transaction
from app.core.config import settings
from app.schemas.analysis import (
    AnalysisSubmitRequest, AnalysisSubmitResponse,
    TaskItemResponse, TaskDetailResponse, TaskListResponse, PointsCheckResponse,
)


async def get_points_info(user: User) -> PointsCheckResponse:
    """获取用户点数信息"""
    points = float(user.points)
    return PointsCheckResponse(
        points=points,
        us_stock_price=settings.PRICE_US_STOCK,
        cn_stock_price=settings.PRICE_CN_STOCK,
        can_analyze_us=points >= settings.PRICE_US_STOCK,
        can_analyze_cn=points >= settings.PRICE_CN_STOCK,
    )


async def submit_analysis(
    db: AsyncSession,
    redis: aioredis.Redis,
    user: User,
    req: AnalysisSubmitRequest,
) -> AnalysisSubmitResponse:
    """
    提交分析任务：
    1. 验证点数是否足够
    2. 事务内扣点 + 创建任务 + 记录流水
    3. 将任务推入 Redis 队列
    """
    price = settings.PRICE_US_STOCK if req.market == "US" else settings.PRICE_CN_STOCK

    # 重新查用户最新点数（避免并发问题）
    await db.refresh(user)
    current_points = float(user.points)

    if current_points < price:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=f"点数不足！需要 {price} 点，当前 {current_points} 点，请充值",
        )

    # 构建 Hermes 指令
    market_cn = "美股" if req.market == "US" else "A股"
    hermes_instruction = (
        f"使用 Hermes 分析技能分析{market_cn}的{req.stock_name}，"
        f"股票代码是{req.stock_code}。请将详细的分析结果发送至邮箱{user.email}。"
    )

    # 扣点
    user.points = current_points - price

    # 创建任务
    task = AnalysisTask(
        user_id=user.id,
        market=req.market,
        stock_name=req.stock_name,
        stock_code=req.stock_code,
        user_email=user.email,
        points_used=price,
        status="queued",
        hermes_instruction=hermes_instruction,
    )
    db.add(task)
    await db.flush()
    await db.refresh(task)

    # 刷新用户点数
    await db.refresh(user)
    new_points = float(user.points)

    # 记录消费流水
    transaction = Transaction(
        user_id=user.id,
        type="consume",
        points=-price,
        points_after=new_points,
        task_id=task.id,
        note=f"分析消费: {market_cn} {req.stock_name}({req.stock_code})",
    )
    db.add(transaction)
    await db.flush()

    # 将任务推入 Redis 队列
    task_data = {
        "task_id": str(task.id),
        "user_id": str(user.id),
        "market": task.market,
        "stock_name": task.stock_name,
        "stock_code": task.stock_code,
        "user_email": task.user_email,
        "hermes_instruction": task.hermes_instruction,
        "points_used": price,
    }
    await redis.rpush(settings.REDIS_TASK_QUEUE, json.dumps(task_data, ensure_ascii=False))

    return AnalysisSubmitResponse(
        task_id=task.id,
        status="queued",
        market=req.market,
        stock_name=req.stock_name,
        stock_code=req.stock_code,
        points_used=price,
        points_remaining=new_points,
        message="分析已提交，结果将发送至您的注册邮箱",
    )


async def list_tasks(
    db: AsyncSession,
    user: User,
    limit: int = 20,
    offset: int = 0,
) -> TaskListResponse:
    """查询用户的历史分析记录"""
    count_query = select(func.count()).select_from(
        AnalysisTask
    ).where(AnalysisTask.user_id == user.id)
    total = (await db.execute(count_query)).scalar() or 0

    query = (
        select(AnalysisTask)
        .where(AnalysisTask.user_id == user.id)
        .order_by(desc(AnalysisTask.created_at))
        .offset(offset)
        .limit(limit)
    )
    result = await db.execute(query)
    tasks = result.scalars().all()

    items = [
        TaskItemResponse(
            id=t.id,
            market=t.market,
            stock_name=t.stock_name,
            stock_code=t.stock_code,
            points_used=float(t.points_used),
            status=t.status,
            retry_count=t.retry_count,
            error_message=t.error_message,
            created_at=t.created_at,
            started_at=t.started_at,
            completed_at=t.completed_at,
        )
        for t in tasks
    ]

    return TaskListResponse(items=items, total=total)


async def get_task_detail(db: AsyncSession, user: User, task_id: UUID) -> TaskDetailResponse:
    """查询单个任务详情"""
    result = await db.execute(
        select(AnalysisTask).where(
            AnalysisTask.id == task_id,
            AnalysisTask.user_id == user.id,
        )
    )
    task = result.scalar_one_or_none()

    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="任务不存在",
        )

    return TaskDetailResponse(
        id=task.id,
        market=task.market,
        stock_name=task.stock_name,
        stock_code=task.stock_code,
        points_used=float(task.points_used),
        status=task.status,
        retry_count=task.retry_count,
        error_message=task.error_message,
        created_at=task.created_at,
        started_at=task.started_at,
        completed_at=task.completed_at,
        hermes_instruction=task.hermes_instruction,
    )
