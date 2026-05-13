# 🦴 角色骨骼绑定自动化智能处理平台

> 面向3D动画师和游戏开发者的骨骼绑定自动化平台，支持 FBX / OBJ 模型上传，使用距离权重（LBS）算法自动完成蒙皮绑定。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + Vite + Ant Design 5 + Zustand |
| 后端 | FastAPI + SQLAlchemy + Celery |
| 算法 | NumPy + SciPy + trimesh（距离权重蒙皮）|
| 数据库 | PostgreSQL 15 |
| 缓存/队列 | Redis 7 |
| 容器化 | Docker + Docker Compose |

## 快速启动（Docker Compose）

```bash
# 1. 克隆并进入项目
cd juesegugebangding

# 2. 复制环境变量（按需修改 .env）
cp .env .env.local

# 3. 一键启动所有服务
docker-compose up -d --build

# 4. 初始化演示账号（首次启动后执行）
docker exec jsgb_backend python -m app.seed
```

服务启动后访问：
- **前端**：http://localhost:3300
- **后端 API 文档**：http://localhost:8800/api/docs

> 演示账号：`admin` / `admin123`

## 本地开发

### 后端

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
pip install -r requirements.txt

# 启动 PostgreSQL 和 Redis（可使用 docker-compose 单独启动）
docker-compose up -d db redis

# 运行数据库初始化
python -m app.seed

# 启动 API 服务
uvicorn app.main:app --reload --port 8800

# 启动 Celery Worker（新终端）
celery -A app.worker.celery_app worker --loglevel=info
```

### 前端

```bash
cd frontend
npm install
npm run dev
# 访问 http://localhost:5173
```

## 项目结构

```
juesegugebangding/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI 应用入口
│   │   ├── config.py        # 配置（环境变量）
│   │   ├── database.py      # SQLAlchemy 引擎
│   │   ├── auth.py          # JWT 认证
│   │   ├── seed.py          # 初始数据
│   │   ├── models/          # ORM 模型
│   │   ├── schemas/         # Pydantic DTO
│   │   ├── routers/         # API 路由
│   │   │   ├── auth.py      # 注册/登录
│   │   │   ├── models.py    # 角色模型
│   │   │   ├── skeletons.py # 骨骼文件
│   │   │   └── tasks.py     # 绑定任务
│   │   ├── services/
│   │   │   └── binding.py   # 骨骼绑定算法
│   │   └── worker/
│   │       └── celery_app.py # Celery 任务
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios 封装
│   │   ├── components/      # 公共组件
│   │   ├── pages/           # 页面
│   │   │   ├── Login/
│   │   │   ├── Register/
│   │   │   ├── Dashboard/
│   │   │   ├── Models/
│   │   │   ├── Skeletons/
│   │   │   ├── Tasks/
│   │   │   └── Preview/
│   │   ├── store/           # Zustand 状态
│   │   └── styles/          # 全局样式
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml
├── .env
└── README.md
```

## 核心功能

- ✅ 用户注册/登录（JWT）
- ✅ 角色模型上传（FBX / OBJ，最大 200MB）
- ✅ 骨骼文件上传（FBX / DAE，最大 100MB）
- ✅ 一键提交骨骼绑定任务（异步队列）
- ✅ 实时任务状态轮询（5秒自动刷新）
- ✅ 绑定结果下载（输出 FBX）
- ✅ 任务日志查看
- ✅ 模型/骨骼重命名与删除

## 端口说明

| 服务 | 端口 |
|------|------|
| 前端（生产） | 3300 |
| 后端 API | 8800 |
| PostgreSQL | 内部（不暴露）|
| Redis | 内部（不暴露）|

## 环境变量（.env）

```env
POSTGRES_DB=jsgb
POSTGRES_USER=jsgb_user
POSTGRES_PASSWORD=jsgb_pass
SECRET_KEY=change-this-in-production-very-long-secret-key-2024
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
REDIS_URL=redis://redis:6379/0
UPLOAD_DIR=/app/uploads
OUTPUT_DIR=/app/outputs
```
