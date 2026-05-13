import os
from pathlib import Path
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, CharacterModel
from app.schemas import CharacterModelOut, CharacterModelRename
from app.auth import get_current_user
from app.config import settings
from loguru import logger

router = APIRouter(prefix="/api/models", tags=["角色模型"])

ALLOWED_FORMATS = {"fbx", "obj"}


def _save_upload(file: UploadFile, dest_dir: str) -> tuple[str, int]:
    """保存上传文件，返回 (路径, 文件大小)"""
    Path(dest_dir).mkdir(parents=True, exist_ok=True)
    dest = os.path.join(dest_dir, file.filename)
    content = file.file.read()
    if len(content) > settings.MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=413, detail="文件超过200MB限制")
    with open(dest, "wb") as f:
        f.write(content)
    return dest, len(content)


@router.post("/upload", response_model=CharacterModelOut, summary="上传角色模型")
def upload_model(
    name: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_FORMATS:
        raise HTTPException(status_code=400, detail="仅支持 .fbx 和 .obj 格式")

    user_dir = os.path.join(settings.UPLOAD_DIR, "models", current_user.id)
    try:
        file_path, file_size = _save_upload(file, user_dir)
    except Exception as e:
        logger.error(f"模型上传失败: {e}")
        raise HTTPException(status_code=500, detail="文件保存失败，请重试")

    model = CharacterModel(
        user_id=current_user.id,
        name=name.strip() or file.filename,
        file_path=file_path,
        file_size=file_size,
        format=ext,
    )
    db.add(model)
    db.commit()
    db.refresh(model)
    logger.info(f"用户 {current_user.username} 上传模型: {model.name}")
    return CharacterModelOut.model_validate(model)


@router.get("/", response_model=List[CharacterModelOut], summary="获取我的角色模型列表")
def list_models(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    models = (
        db.query(CharacterModel)
        .filter(CharacterModel.user_id == current_user.id)
        .order_by(CharacterModel.created_at.desc())
        .all()
    )
    return [CharacterModelOut.model_validate(m) for m in models]


@router.put("/{model_id}/rename", response_model=CharacterModelOut, summary="重命名模型")
def rename_model(
    model_id: str,
    body: CharacterModelRename,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    model = db.query(CharacterModel).filter(
        CharacterModel.id == model_id, CharacterModel.user_id == current_user.id
    ).first()
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在")
    model.name = body.name
    db.commit()
    db.refresh(model)
    return CharacterModelOut.model_validate(model)


@router.delete("/{model_id}", summary="删除角色模型")
def delete_model(
    model_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    model = db.query(CharacterModel).filter(
        CharacterModel.id == model_id, CharacterModel.user_id == current_user.id
    ).first()
    if not model:
        raise HTTPException(status_code=404, detail="模型不存在")

    # 删除文件
    if model.file_path and os.path.exists(model.file_path):
        os.remove(model.file_path)

    db.delete(model)
    db.commit()
    logger.info(f"用户 {current_user.username} 删除模型: {model.name}")
    return {"message": "删除成功"}
