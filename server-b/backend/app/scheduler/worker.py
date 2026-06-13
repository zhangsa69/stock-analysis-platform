"""
单线程任务调度器 worker
- BLPOP 阻塞读取 Redis 队列
- 逐个调用 Hermes API Server
- 更新数据库任务状态
- 失败重试 + 死信队列
"""
import asyncio
import json
import logging
import traceback
from datetime import datetime, timezone
from uuid import UUID

import redis.asyncio as aioredis
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.core.config import settings
from app.db.session import engine, async_session_factory
from app.models.task import AnalysisTask
from app.models.user import User
from app.models.transaction import Transaction
from app.services.hermes_service import send_analysis

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("scheduler")


class TaskScheduler:
    """单线程任务调度器"""

    def __init__(self):
        self.redis: aioredis.Redis | None = None
        self.running = False

    async def connect(self):
        self.redis = aioredis.from_url(
            settings.REDIS_URL, encoding="utf-8", decode_responses=True
        )
        logger.info("Redis 连接成功")

    async def disconnect(self):
        if self.redis:
            await self.redis.close()
            logger.info("Redis 连接已关闭")

    async def _update_task_status(
        self, task_id: UUID, status: str, error_message: str | None = None,
        retry_count: int | None = None,
    ):
        """更新数据库任务状态"""
        async with async_session_factory() as db:
            values = {"status": status}
            if error_message is not None:
                values["error_message"] = error_message
            if retry_count is not None:
                values["retry_count"] = retry_count
            if status == "processing":
                values["started_at"] = datetime.now(timezone.utc)
            if status in ("completed", "failed", "dead"):
                values["completed_at"] = datetime.now(timezone.utc)

            await db.execute(
                update(AnalysisTask)
                .where(AnalysisTask.id == task_id)
                .values(**values)
            )
            await db.commit()

    async def _refund_points(self, task: AnalysisTask):
        """任务失败达到最大重试次数后，退还用户点数"""
        async with async_session_factory() as db:
            result = await db.execute(
                select(User).where(User.id == task.user_id)
            )
            user = result.scalar_one_or_none()
            if user:
                refund_amount = float(task.points_used)
                old_points = float(user.points)
                user.points = old_points + refund_amount

                transaction = Transaction(
                    user_id=user.id,
                    type="refund",
                    points=refund_amount,
                    points_after=float(user.points),
                    task_id=task.id,
                    note=f"任务失败自动退款: {task.stock_name}({task.stock_code})",
                )
                db.add(transaction)
                logger.info(
                    f"点数退还: 用户 {user.email} +{refund_amount} 点 "
                    f"(任务 {task.id} 已达最大重试次数)"
                )
            await db.commit()

    async def process_task(self, task_data: dict):
        """处理单个任务"""
        task_id = UUID(task_data["task_id"])
        logger.info(f"开始处理任务: {task_id} - {task_data['stock_name']}")

        # 更新为 processing
        await self._update_task_status(task_id, "processing")

        try:
            # 调用 Hermes
            result = await send_analysis(
                instruction=task_data["hermes_instruction"],
                user_email=task_data["user_email"],
            )
            logger.info(f"任务 {task_id} 完成 - Hermes 返回成功")
            await self._update_task_status(task_id, "completed")

        except Exception as e:
            error_msg = f"{type(e).__name__}: {str(e)}"
            logger.error(f"任务 {task_id} 失败: {error_msg}\n{traceback.format_exc()}")

            # 获取当前重试次数
            async with async_session_factory() as db:
                result = await db.execute(
                    select(AnalysisTask.retry_count).where(AnalysisTask.id == task_id)
                )
                current_retry = (result.scalar_one_or_none() or 0) + 1

            if current_retry < settings.MAX_RETRY_COUNT:
                # 标记 failed，重新入队
                await self._update_task_status(
                    task_id, "failed", error_message=error_msg, retry_count=current_retry
                )
                logger.info(f"任务 {task_id} 重新入队 (重试 {current_retry}/{settings.MAX_RETRY_COUNT})")
                await self.redis.rpush(
                    settings.REDIS_TASK_QUEUE,
                    json.dumps(task_data, ensure_ascii=False),
                )
            else:
                # 死信 + 退款
                await self._update_task_status(
                    task_id, "dead", error_message=error_msg, retry_count=current_retry
                )
                logger.warning(f"任务 {task_id} 进入死信队列 (已重试 {current_retry} 次)")

                # 退还点数
                async with async_session_factory() as db:
                    result = await db.execute(
                        select(AnalysisTask).where(AnalysisTask.id == task_id)
                    )
                    task = result.scalar_one_or_none()
                    if task:
                        await self._refund_points(task)

    async def run(self):
        """主循环：BLPOP 阻塞读取 Redis 队列"""
        await self.connect()
        self.running = True
        logger.info(f"调度器已启动，监听队列: {settings.REDIS_TASK_QUEUE}")

        while self.running:
            try:
                # BLPOP 阻塞读取
                result = await self.redis.blpop(
                    settings.REDIS_TASK_QUEUE,
                    timeout=settings.SCHEDULER_POLL_TIMEOUT,
                )

                if result is None:
                    continue  # 超时，无任务

                _, task_json = result
                task_data = json.loads(task_json)
                await self.process_task(task_data)

            except asyncio.CancelledError:
                logger.info("调度器被取消")
                break
            except Exception as e:
                logger.error(f"调度器异常: {e}\n{traceback.format_exc()}")
                await asyncio.sleep(5)  # 避免异常时疯狂重试

        await self.disconnect()


async def main():
    scheduler = TaskScheduler()
    try:
        await scheduler.run()
    except KeyboardInterrupt:
        logger.info("收到中断信号，正在关闭调度器...")
    finally:
        await scheduler.disconnect()


if __name__ == "__main__":
    asyncio.run(main())
