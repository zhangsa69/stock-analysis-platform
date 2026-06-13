"""
认证相关的 Pydantic 请求/响应模型
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from uuid import UUID


class RegisterRequest(BaseModel):
    email: EmailStr = Field(..., description="注册邮箱")
    password: str = Field(..., min_length=6, max_length=128, description="密码（6-128 字符）")


class LoginRequest(BaseModel):
    email: EmailStr = Field(..., description="登录邮箱")
    password: str = Field(..., description="密码")


class TokenResponse(BaseModel):
    access_token: str = Field(..., description="JWT Access Token")
    token_type: str = Field(default="bearer")
    expires_in: int = Field(..., description="过期时间（秒）")
    user: "UserInfoResponse"


class UserInfoResponse(BaseModel):
    id: UUID
    email: str
    points: float
    is_admin: bool
    is_verified: bool
    created_at: Optional[str] = None

    model_config = {"from_attributes": True}
