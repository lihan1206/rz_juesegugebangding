import os
from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, Skeleton
from app.schemas import SkeletonOut, SkeletonRename
from app.auth import get_current_user
from app.config import settings
from loguru import logger

router = APIRouter(prefix="/api/skeletons", tags=["骨骼文件"])

ALLOWED_FORMATS = {"fbx", "dae"}

# 预设骨架列表（系统内置）
PRESET_SKELETONS = [
    {"id": "preset_humanoid", "name": "人形骨架（标准）", "preset_type": "humanoid"},
    {"id": "preset_quadruped", "name": "四足动物骨架", "preset_type": "quadruped"},
    {"id": "preset_hand", "name": "手部骨架（精细）", "preset_type": "hand"},
]


@router.get("/presets", summary="获取预设骨架列表")
def get_presets():
    return PRESET_SKELETONS


@router.post("/upload", response_model=SkeletonOut, summary="上传骨骼文件")
def upload_skeleton(
    name: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_FORMATS:
        raise HTTPException(status_code=400, detail="仅支持 .fbx 和 .dae 格式")

    user_dir = os.path.join(settings.UPLOAD_DIR, "skeletons", current_user.id)
    Path(user_dir).mkdir(parents=True, exist_ok=True)
    dest = os.path.join(user_dir, file.filename)

    content = file.file.read()
    with open(dest, "wb") as f:
        f.write(content)

    skeleton = Skeleton(
        user_id=current_user.id,
        name=name.strip() or file.filename,
        file_path=dest,
        file_size=len(content),
        format=ext,
        preset_type=None,
    )
    db.add(skeleton)
    db.commit()
    db.refresh(skeleton)
    logger.info(f"用户 {current_user.username} 上传骨骼: {skeleton.name}")
    return SkeletonOut.model_validate(skeleton)


@router.post("/use-preset", response_model=SkeletonOut, summary="使用预设骨架")
def use_preset(
    preset_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    preset = next((p for p in PRESET_SKELETONS if p["id"] == preset_id), None)
    if not preset:
        raise HTTPException(status_code=404, detail="预设骨架不存在")

    skeleton = Skeleton(
        user_id=current_user.id,
        name=preset["name"],
        file_path=None,
        preset_type=preset["preset_type"],
    )
    db.add(skeleton)
    db.commit()
    db.refresh(skeleton)
    return SkeletonOut.model_validate(skeleton)


@router.get("/", response_model=List[SkeletonOut], summary="获取我的骨骼列表")
def list_skeletons(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    skeletons = (
        db.query(Skeleton)
        .filter(Skeleton.user_id == current_user.id)
        .order_by(Skeleton.created_at.desc())
        .all()
    )
    return [SkeletonOut.model_validate(s) for s in skeletons]


@router.put("/{skeleton_id}/rename", response_model=SkeletonOut, summary="重命名骨骼")
def rename_skeleton(
    skeleton_id: str,
    body: SkeletonRename,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sk = db.query(Skeleton).filter(
        Skeleton.id == skeleton_id, Skeleton.user_id == current_user.id
    ).first()
    if not sk:
        raise HTTPException(status_code=404, detail="骨骼不存在")
    sk.name = body.name
    db.commit()
    db.refresh(sk)
    return SkeletonOut.model_validate(sk)


@router.delete("/{skeleton_id}", summary="删除骨骼文件")
def delete_skeleton(
    skeleton_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sk = db.query(Skeleton).filter(
        Skeleton.id == skeleton_id, Skeleton.user_id == current_user.id
    ).first()
    if not sk:
        raise HTTPException(status_code=404, detail="骨骼不存在")
    if sk.file_path and os.path.exists(sk.file_path):
        os.remove(sk.file_path)
    db.delete(sk)
    db.commit()
    return {"message": "删除成功"}
