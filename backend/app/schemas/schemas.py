from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator


# ─────── 用户 ───────
class UserRegister(BaseModel):
    username: str
    email: EmailStr
    password: str

    @field_validator("username")
    @classmethod
    def username_valid(cls, v: str) -> str:
        if len(v) < 2 or len(v) > 50:
            raise ValueError("用户名长度须在2-50字符之间")
        return v

    @field_validator("password")
    @classmethod
    def password_valid(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("密码至少6位")
        return v


class UserLogin(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    id: str
    username: str
    email: str
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ─────── 角色模型 ───────
class CharacterModelOut(BaseModel):
    id: str
    name: str
    file_size: int
    format: str
    created_at: datetime

    class Config:
        from_attributes = True


class CharacterModelRename(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def name_valid(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("名称不能为空")
        return v.strip()


# ─────── 骨骼 ───────
class SkeletonOut(BaseModel):
    id: str
    name: str
    file_path: Optional[str] = None
    file_size: Optional[int] = None
    format: Optional[str] = None
    bone_count: Optional[int] = None
    preset_type: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class SkeletonRename(BaseModel):
    name: str


# ─────── 绑定任务 ───────
class TaskCreate(BaseModel):
    model_id: str
    skeleton_id: str


class TaskOut(BaseModel):
    id: str
    model_id: str
    skeleton_id: str
    status: str
    progress: int
    output_path: Optional[str] = None
    error_msg: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    model_name: Optional[str] = None
    skeleton_name: Optional[str] = None
    # 前端使用的别名字段
    result_url: Optional[str] = None
    error_message: Optional[str] = None
    log: Optional[str] = None

    class Config:
        from_attributes = True

