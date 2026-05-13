import os
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, BindingTask, CharacterModel, Skeleton, TaskStatus
from app.schemas import TaskCreate, TaskOut
from app.auth import get_current_user
from app.worker.celery_app import run_binding_task
from loguru import logger

router = APIRouter(prefix="/api/tasks", tags=["绑定任务"])


def _build_task_out(task: BindingTask) -> TaskOut:
    # 构建结果文件下载 URL
    result_url = None
    if task.output_path and os.path.exists(task.output_path):
        filename = os.path.basename(task.output_path)
        result_url = f"/api/tasks/{task.id}/download"

    return TaskOut(
        id=task.id,
        model_id=task.model_id,
        skeleton_id=task.skeleton_id,
        status=task.status,
        progress=task.progress or 0,
        output_path=task.output_path,
        error_msg=task.error_msg,
        created_at=task.created_at,
        updated_at=task.updated_at,
        model_name=task.model.name if task.model else None,
        skeleton_name=task.skeleton.name if task.skeleton else None,
        result_url=result_url,
        error_message=task.error_msg,  # 前端 Preview 使用此字段名
        log=None,  # 未来可扩展存储详细日志
    )


@router.post("/", response_model=TaskOut, summary="提交骨骼绑定任务")
def create_task(
    body: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    model = db.query(CharacterModel).filter(
        CharacterModel.id == body.model_id, CharacterModel.user_id == current_user.id
    ).first()
    if not model:
        raise HTTPException(status_code=404, detail="角色模型不存在")

    skeleton = db.query(Skeleton).filter(
        Skeleton.id == body.skeleton_id, Skeleton.user_id == current_user.id
    ).first()
    if not skeleton:
        raise HTTPException(status_code=404, detail="骨骼文件不存在")

    task = BindingTask(
        user_id=current_user.id,
        model_id=model.id,
        skeleton_id=skeleton.id,
        status=TaskStatus.pending,
        progress=0,
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    # 异步分发到 Celery
    run_binding_task.delay(task.id)
    logger.info(f"任务 {task.id} 已提交，模型={model.name}, 骨骼={skeleton.name}")
    return _build_task_out(task)


@router.get("/", response_model=List[TaskOut], summary="获取我的任务列表")
def list_tasks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tasks = (
        db.query(BindingTask)
        .filter(BindingTask.user_id == current_user.id)
        .order_by(BindingTask.created_at.desc())
        .all()
    )
    return [_build_task_out(t) for t in tasks]


@router.get("/{task_id}", response_model=TaskOut, summary="查询任务详情")
def get_task(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(BindingTask).filter(
        BindingTask.id == task_id, BindingTask.user_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    return _build_task_out(task)


@router.get("/{task_id}/download", summary="下载绑定后模型")
def download_result(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(BindingTask).filter(
        BindingTask.id == task_id, BindingTask.user_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    if task.status != TaskStatus.done or not task.output_path:
        raise HTTPException(status_code=400, detail="任务尚未完成或无输出文件")
    if not os.path.exists(task.output_path):
        raise HTTPException(status_code=404, detail="输出文件已被清除")

    filename = os.path.basename(task.output_path)
    return FileResponse(
        task.output_path,
        media_type="model/gltf-binary",
        filename=filename,
    )


@router.delete("/{task_id}", summary="删除任务记录")
def delete_task(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = db.query(BindingTask).filter(
        BindingTask.id == task_id, BindingTask.user_id == current_user.id
    ).first()
    if not task:
        raise HTTPException(status_code=404, detail="任务不存在")
    if task.output_path and os.path.exists(task.output_path):
        os.remove(task.output_path)
    db.delete(task)
    db.commit()
    return {"message": "删除成功"}
