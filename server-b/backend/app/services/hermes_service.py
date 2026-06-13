"""
Hermes API Server 调用服务
向服务器 A 的 Hermes API Server 发送分析请求
"""
import httpx
from app.core.config import settings


async def send_analysis(instruction: str, user_email: str) -> dict:
    """
    向 Hermes API Server 发送股票分析请求

    Args:
        instruction: 分析指令（包含股票信息和邮箱）
        user_email: 用户邮箱

    Returns:
        Hermes 的响应 JSON

    Raises:
        httpx.HTTPError: 请求失败
        httpx.TimeoutException: 超时
    """
    payload = {
        "model": "hermes-agent",
        "messages": [
            {
                "role": "system",
                "content": (
                    "你是一个专业的股票分析师。请使用 Hermes 分析技能进行深度分析，"
                    "分析完成后，请使用邮件工具将完整的分析报告发送到指定邮箱。"
                ),
            },
            {
                "role": "user",
                "content": instruction,
            },
        ],
        "stream": False,
    }

    async with httpx.AsyncClient(timeout=settings.HERMES_TIMEOUT) as client:
        response = await client.post(
            settings.HERMES_API_URL,
            headers={
                "Authorization": f"Bearer {settings.HERMES_API_KEY}",
                "Content-Type": "application/json",
            },
            json=payload,
        )
        response.raise_for_status()
        return response.json()
