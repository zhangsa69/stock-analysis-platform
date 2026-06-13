"""
卡密相关的 Pydantic 请求/响应模型
"""
from pydantic import BaseModel, Field
from typing import Optional, List
from uuid import UUID
from datetime import datetime


class RechargeRequest(BaseModel):
    code: str = Field(..., min_length=8, max_length=32, description="卡密")


class RechargeResponse(BaseModel):
    success: bool
    message: str = ""
    points: float = 0.0
    card_type: str = ""
    card_value: float = 0.0


class GenerateCardsRequest(BaseModel):
    """批量生成卡密请求"""
    type: str = Field(..., description="卡密类型: us_stock / cn_stock / points")
    value: float = Field(..., gt=0, description="面值（点数）")
    count: int = Field(..., ge=1, le=1000, description="生成数量（1-1000）")
    prefix: str = Field(default="STOCK", min_length=1, max_length=8, description="卡密前缀")


class CardKeyItem(BaseModel):
    id: UUID
    code: str
    type: str
    value: float
    status: str
    created_at: Optional[datetime] = None
    used_at: Optional[datetime] = None
    used_by: Optional[UUID] = None

    model_config = {"from_attributes": True}


class CardKeyListResponse(BaseModel):
    items: List[CardKeyItem]
    total: int


class CardExportResponse(BaseModel):
    csv_content: str
    filename: str
