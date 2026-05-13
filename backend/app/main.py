import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from loguru import logger

from app.database import engine
from app.models.models import Base
from app.routers import auth, models, skeletons, tasks
from app.config import settings

# 创建数据库表
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="角色骨骼绑定自动化智能处理平台",
    description="面向3D动画师的骨骼绑定自动化工具，支持距离权重蒙皮算法",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(auth.router)
app.include_router(models.router)
app.include_router(skeletons.router)
app.include_router(tasks.router)

# 静态文件服务（输出模型文件预览）
os.makedirs(settings.OUTPUT_DIR, exist_ok=True)
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/outputs", StaticFiles(directory=settings.OUTPUT_DIR), name="outputs")


@app.get("/api/health", tags=["系统"])
def health_check():
    return {"status": "ok", "service": "角色骨骼绑定自动化智能处理平台 API"}


logger.info("🚀 角色骨骼绑定自动化智能处理平台 API 启动完成")
