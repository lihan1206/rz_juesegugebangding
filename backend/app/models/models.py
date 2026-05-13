import uuid
from datetime import datetime
from sqlalchemy import Column, String, BigInteger, ForeignKey, Text, Integer, DateTime, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base
import enum


def gen_uuid():
    return str(uuid.uuid4())


class TaskStatus(str, enum.Enum):
    pending = "pending"
    processing = "processing"
    done = "done"
    failed = "failed"


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False)
    password_hash = Column(String(256), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    models = relationship("CharacterModel", back_populates="user", cascade="all, delete-orphan")
    skeletons = relationship("Skeleton", back_populates="user", cascade="all, delete-orphan")
    tasks = relationship("BindingTask", back_populates="user", cascade="all, delete-orphan")


class CharacterModel(Base):
    __tablename__ = "character_models"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    name = Column(String(100), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size = Column(BigInteger, default=0)
    format = Column(String(10), nullable=False)  # fbx / obj
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="models")
    tasks = relationship("BindingTask", back_populates="model", cascade="all, delete-orphan")


class Skeleton(Base):
    __tablename__ = "skeletons"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    name = Column(String(100), nullable=False)
    file_path = Column(String(500), nullable=True)  # None 表示预设骨架
    file_size = Column(BigInteger, default=0)
    format = Column(String(10), nullable=True)       # fbx / dae
    bone_count = Column(Integer, nullable=True)      # 解析后骨骼数量
    preset_type = Column(String(50), nullable=True)  # humanoid / quadruped
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="skeletons")
    tasks = relationship("BindingTask", back_populates="skeleton", cascade="all, delete-orphan")



class BindingTask(Base):
    __tablename__ = "binding_tasks"

    id = Column(UUID(as_uuid=False), primary_key=True, default=gen_uuid)
    user_id = Column(UUID(as_uuid=False), ForeignKey("users.id"), nullable=False)
    model_id = Column(UUID(as_uuid=False), ForeignKey("character_models.id"), nullable=False)
    skeleton_id = Column(UUID(as_uuid=False), ForeignKey("skeletons.id"), nullable=False)
    status = Column(Enum(TaskStatus), default=TaskStatus.pending, nullable=False)
    progress = Column(Integer, default=0)
    output_path = Column(String(500), nullable=True)
    error_msg = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="tasks")
    model = relationship("CharacterModel", back_populates="tasks")
    skeleton = relationship("Skeleton", back_populates="tasks")
