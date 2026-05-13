from celery import Celery
from loguru import logger
import os

from app.config import settings

celery_app = Celery(
    "jsgb_worker",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="Asia/Shanghai",
    enable_utc=True,
    worker_log_format="%(asctime)s %(levelname)s %(message)s",
)


@celery_app.task(name="run_binding_task", bind=True)
def run_binding_task(self, task_id: str):
    """Celery 异步任务：执行骨骼绑定流程"""
    from app.database import SessionLocal
    from app.models import BindingTask, TaskStatus
    from app.services.binding import run_binding
    from datetime import datetime

    db = SessionLocal()
    try:
        task = db.query(BindingTask).filter(BindingTask.id == task_id).first()
        if not task:
            logger.error(f"任务 {task_id} 不存在")
            return

        # 更新状态为处理中
        task.status = TaskStatus.processing
        task.progress = 0
        task.updated_at = datetime.utcnow()
        db.commit()

        def update_progress(pct: int):
            task.progress = pct
            task.updated_at = datetime.utcnow()
            db.commit()
            logger.info(f"[{task_id}] 进度: {pct}%")

        # 执行绑定
        output_path = run_binding(
            model_path=task.model.file_path,
            skeleton_path=task.skeleton.file_path,
            preset_type=task.skeleton.preset_type,
            output_dir=settings.OUTPUT_DIR,
            task_id=task_id,
            progress_cb=update_progress,
        )

        task.status = TaskStatus.done
        task.progress = 100
        task.output_path = output_path
        task.updated_at = datetime.utcnow()
        db.commit()
        logger.info(f"任务 {task_id} 完成")

    except Exception as e:
        logger.exception(f"任务 {task_id} 执行失败: {e}")
        if task:
            task.status = TaskStatus.failed
            task.error_msg = str(e)
            task.updated_at = datetime.utcnow()
            db.commit()
    finally:
        db.close()
