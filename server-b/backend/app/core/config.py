"""
应用配置管理 - 从环境变量读取所有配置
"""
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # ========== 应用 ==========
    APP_ENV: str = "development"
    DEBUG: bool = True
    APP_NAME: str = "Stock Analysis Platform"
    APP_VERSION: str = "1.0.0"

    # ========== 数据库 ==========
    DATABASE_URL: str = "postgresql+asyncpg://stock_user:stock_pass_2024@localhost:5432/stock_analysis"

    # ========== Redis ==========
    REDIS_URL: str = "redis://localhost:6379/0"
    REDIS_TASK_QUEUE: str = "stock:task:queue"

    # ========== Hermes API Server ==========
    HERMES_API_URL: str = "http://localhost:8642/v1/chat/completions"
    HERMES_API_KEY: str = "hermes-secret-key-change-me"
    HERMES_TIMEOUT: int = 600  # 10 分钟超时
    HERMES_MAX_RETRIES: int = 3

    # ========== JWT ==========
    JWT_SECRET_KEY: str = "dev-jwt-secret-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440  # 24 小时

    # ========== 分析定价（点数） ==========
    PRICE_US_STOCK: float = 3.0   # 美股分析：3 点/次
    PRICE_CN_STOCK: float = 1.0   # A股分析：1 点/次

    # ========== 调度器 ==========
    SCHEDULER_POLL_TIMEOUT: int = 5          # BLPOP 阻塞超时（秒）
    MAX_RETRY_COUNT: int = 3                  # 最大重试次数
    TASK_TIMEOUT_SECONDS: int = 600           # 单任务超时（秒）

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": True,
    }


settings = Settings()
