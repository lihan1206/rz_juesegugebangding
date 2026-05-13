import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # 数据库
    DATABASE_URL: str = "postgresql+pg8000://jsgb_user:jsgb_pass@localhost:5432/jsgb"

    # JWT
    SECRET_KEY: str = "change-this-in-production-very-long-secret-key-2024"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Redis / Celery
    REDIS_URL: str = "redis://localhost:6379/0"

    # 文件上传
    MAX_UPLOAD_SIZE: int = 209715200  # 200MB
    UPLOAD_DIR: str = "/app/uploads"
    OUTPUT_DIR: str = "/app/outputs"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
