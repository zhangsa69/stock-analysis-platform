"""
认证服务 - 注册、登录
"""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException, status

from app.models.user import User
from app.core.security import hash_password, verify_password, create_access_token
from app.core.config import settings
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse, UserInfoResponse


def _user_to_info(user: User) -> UserInfoResponse:
    return UserInfoResponse(
        id=user.id,
        email=user.email,
        points=float(user.points),
        is_admin=user.is_admin,
        is_verified=user.is_verified,
        created_at=user.created_at.isoformat() if user.created_at else None,
    )


async def register(db: AsyncSession, req: RegisterRequest) -> TokenResponse:
    """用户注册"""
    # 检查邮箱是否已注册
    result = await db.execute(select(User).where(User.email == req.email))
    if result.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="该邮箱已被注册",
        )

    # 创建用户
    user = User(
        email=req.email,
        password_hash=hash_password(req.password),
        points=0.00,
        is_admin=False,
        is_verified=False,
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)

    # 生成 Token
    access_token = create_access_token(data={"sub": str(user.id), "email": user.email})
    return TokenResponse(
        access_token=access_token,
        expires_in=settings.JWT_EXPIRE_MINUTES * 60,
        user=_user_to_info(user),
    )


async def login(db: AsyncSession, req: LoginRequest) -> TokenResponse:
    """用户登录"""
    result = await db.execute(select(User).where(User.email == req.email))
    user = result.scalar_one_or_none()

    if user is None or not verify_password(req.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="邮箱或密码错误",
        )

    access_token = create_access_token(data={"sub": str(user.id), "email": user.email})
    return TokenResponse(
        access_token=access_token,
        expires_in=settings.JWT_EXPIRE_MINUTES * 60,
        user=_user_to_info(user),
    )


async def get_me(user: User) -> UserInfoResponse:
    """获取当前用户信息"""
    return _user_to_info(user)
