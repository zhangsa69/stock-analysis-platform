"""
分析 API - 提交股票分析、查询历史
"""
from uuid import UUID
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.models.user import User
from app.core.dependencies import get_current_user, get_redis
from app.schemas.analysis import (
    AnalysisSubmitRequest, AnalysisSubmitResponse,
    TaskListResponse, TaskDetailResponse,
)
from app.services import task_service
import redis.asyncio as aioredis

router = APIRouter(prefix="/analysis", tags=["分析"])


@router.post("/submit", response_model=AnalysisSubmitResponse)
async def submit_analysis(
    req: AnalysisSubmitRequest,
    db: AsyncSession = Depends(get_db),
    redis: aioredis.Redis = Depends(get_redis),
    current_user: User = Depends(get_current_user),
):
    """提交股票分析（检查点数 → 扣点 → 创建任务 → 入队）"""
    return await task_service.submit_analysis(db, redis, current_user, req)


@router.get("/tasks", response_model=TaskListResponse)
async def list_tasks(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """用户历史分析记录"""
    return await task_service.list_tasks(db, current_user, limit, offset)


@router.get("/tasks/{task_id}", response_model=TaskDetailResponse)
async def get_task(
    task_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """查询单个任务状态"""
    return await task_service.get_task_detail(db, current_user, task_id)
