"""
分析任务相关的 Pydantic 请求/响应模型
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from uuid import UUID
from datetime import datetime


class AnalysisSubmitRequest(BaseModel):
    market: str = Field(..., pattern="^(US|CN)$", description="市场: US(美股) / CN(A股)")
    stock_name: str = Field(..., min_length=1, max_length=255, description="股票名称")
    stock_code: str = Field(..., min_length=1, max_length=50, description="股票代码")


class AnalysisSubmitResponse(BaseModel):
    task_id: UUID
    status: str
    market: str
    stock_name: str
    stock_code: str
    points_used: float
    points_remaining: float
    message: str


class TaskItemResponse(BaseModel):
    id: UUID
    market: str
    stock_name: str
    stock_code: str
    points_used: float
    status: str
    retry_count: int
    error_message: Optional[str] = None
    created_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class TaskDetailResponse(TaskItemResponse):
    hermes_instruction: Optional[str] = None


class TaskListResponse(BaseModel):
    items: List[TaskItemResponse]
    total: int


class PointsCheckResponse(BaseModel):
    points: float
    us_stock_price: float
    cn_stock_price: float
    can_analyze_us: bool
    can_analyze_cn: bool
