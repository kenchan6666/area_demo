# Quickstart: 用户认证系统实现指南

**Branch**: `015-user-auth-records` | **Date**: 2026-04-10  
**交付顺序**: 后端优先 → API 契约验证 → 前端实现

---

## 前置条件

```bash
# 后端
cd Backend
poetry install                          # 安装现有依赖
poetry add "passlib[bcrypt]" "python-jose[cryptography]" authlib httpx fastapi-mail

# 确认 MongoDB 运行中
mongosh mongodb://localhost:27017/      # 应能连接

# 前端（无新依赖）
cd Frontend && npm install
```

---

## 新增环境变量（Backend/.env）

```env
# JWT
JWT_SECRET=your-random-secret-min-32-chars
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=7

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:8000/api/auth/google/callback

# Email（开发阶段用 Mailtrap）
MAIL_USERNAME=your-mailtrap-username
MAIL_PASSWORD=your-mailtrap-password
MAIL_FROM=noreply@gongchengbao.com
MAIL_SERVER=smtp.mailtrap.io
MAIL_PORT=465
MAIL_SSL_TLS=true
MAIL_STARTTLS=false

# App URL（用于邮件中的链接）
APP_BASE_URL=http://localhost:5173
```

---

## 实现顺序（推荐 — 后端优先）

```
── 后端 ──────────────────────────────────────────────
Step 1: config.py 扩展（新增 auth 配置读取）
Step 2: auth_models.py（Pydantic 请求/响应模型）
Step 3: user_store.py（MongoDB users CRUD）
Step 4: records_store.py（MongoDB area/quote CRUD）
Step 5: auth_service.py（JWT、密码哈希、Google OAuth）
Step 6: email_service.py（验证邮件、重置邮件）
Step 7: auth_deps.py（FastAPI Depends：get_current_user）
Step 8: auth.py router（所有 /api/auth/* 端点）
Step 9: records.py router（所有 /api/records/* 端点）
Step 10: main.py 注册新 router
Step 11: analyze.py / budget.py 添加存储钩子（可选，已登录时）
Step 12: 后端 pytest 验证

── 前端 ──────────────────────────────────────────────
Step 13: authClient.ts（API 客户端封装）
Step 14: authStore.ts（Zustand auth 状态）
Step 15: auth.css（认证页样式）
Step 16: LoginPage.tsx
Step 17: RegisterPage.tsx
Step 18: ForgotPasswordPage.tsx + ResetPasswordPage.tsx
Step 19: VerifyEmailPage.tsx
Step 20: auth.routes.tsx（新路由文件）
Step 21: routes/index.tsx 修改（加入 auth 路由，更新 RouteGuard）
Step 22: 面积计算 & 报价页加入存储钩子调用
Step 23: 前端集成验证
```

---

## Step 1–2: 后端配置与模型

```python
# Backend/app/core/config.py 新增
import os

def get_jwt_secret() -> str:
    val = os.environ.get("JWT_SECRET", "").strip()
    if not val:
        raise RuntimeError("JWT_SECRET 未配置")
    return val

def get_jwt_algorithm() -> str:
    return os.environ.get("JWT_ALGORITHM", "HS256")

def get_google_client_id() -> str:
    return os.environ.get("GOOGLE_CLIENT_ID", "")

def get_google_client_secret() -> str:
    return os.environ.get("GOOGLE_CLIENT_SECRET", "")

def get_app_base_url() -> str:
    return os.environ.get("APP_BASE_URL", "http://localhost:5173")
```

---

## Step 3: user_store.py 关键实现

```python
# Backend/app/services/user_store.py
from functools import lru_cache
from pymongo import MongoClient
import os

@lru_cache(maxsize=1)
def _get_users_col():
    client = MongoClient(os.environ.get("MONGODB_URI", "mongodb://localhost:27017/"))
    db = client[os.environ.get("MONGODB_DB", "floorplan_analyzer")]
    col = db["users"]
    col.create_index("email", unique=True)
    col.create_index("google_id", sparse=True)
    col.create_index("verification_token", sparse=True)
    col.create_index("reset_token", sparse=True)
    return col

def get_user_by_email(email: str) -> dict | None:
    return _get_users_col().find_one({"email": email.lower()}, {"_id": 1, ...})

def create_user(email: str, hashed_password: str | None,
                google_id: str | None, display_name: str) -> dict:
    doc = {
        "email": email.lower(),
        "hashed_password": hashed_password,
        "google_id": google_id,
        "display_name": display_name,
        "role": "owner",
        "is_verified": google_id is not None,  # Google 用户直接已验证
        "login_attempts": 0,
        "locked_until": None,
        "created_at": datetime.now(timezone.utc),
        ...
    }
    result = _get_users_col().insert_one(doc)
    doc["_id"] = result.inserted_id
    return doc
```

---

## Step 5: auth_service.py 关键实现

```python
# JWT 生成
from jose import jwt
from datetime import datetime, timedelta, timezone

def create_access_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    return jwt.encode(
        {"sub": user_id, "exp": expire, "type": "access"},
        get_jwt_secret(), algorithm=get_jwt_algorithm()
    )

def create_refresh_token(user_id: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    return jwt.encode(
        {"sub": user_id, "exp": expire, "type": "refresh"},
        get_jwt_secret(), algorithm=get_jwt_algorithm()
    )

# 密码验证
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)
```

---

## Step 7: auth_deps.py（FastAPI Depends）

```python
# Backend/app/middleware/auth_deps.py
from fastapi import Cookie, HTTPException, status
from jose import JWTError, jwt

async def get_current_user(access_token: str | None = Cookie(default=None)) -> dict:
    """FastAPI Depends：从 Cookie 提取并验证 JWT，返回用户文档。"""
    if not access_token:
        raise HTTPException(status_code=401, detail="未登录或 Token 已过期")
    try:
        payload = jwt.decode(access_token, get_jwt_secret(), algorithms=[get_jwt_algorithm()])
        user_id = payload.get("sub")
        if not user_id or payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="未登录或 Token 已过期")
    except JWTError:
        raise HTTPException(status_code=401, detail="未登录或 Token 已过期")

    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=401, detail="用户不存在")
    return user

# 可选用户（未登录不报错，用于存储钩子）
async def get_optional_user(access_token: str | None = Cookie(default=None)) -> dict | None:
    try:
        return await get_current_user(access_token)
    except HTTPException:
        return None
```

---

## Step 8: auth.py 路由结构

```python
# Backend/app/routers/auth.py
router = APIRouter(prefix="/api/auth", tags=["auth"])

@router.post("/register", status_code=201)
async def register(body: RegisterRequest): ...

@router.post("/login")
async def login(body: LoginRequest, response: Response): ...

@router.post("/logout")
async def logout(response: Response): ...

@router.post("/refresh")
async def refresh_token(response: Response, refresh_token: str | None = Cookie(None)): ...

@router.post("/forgot-password")
async def forgot_password(body: ForgotPasswordRequest): ...

@router.post("/reset-password")
async def reset_password(body: ResetPasswordRequest): ...

@router.get("/verify-email")
async def verify_email(token: str, response: Response): ...

@router.get("/google")
async def google_login(request: Request): ...

@router.get("/google/callback")
async def google_callback(request: Request, response: Response): ...

@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)): ...
```

---

## Step 10: main.py 注册新 router

```python
# Backend/app/main.py 新增
from app.routers import auth, records

app.include_router(auth.router)
app.include_router(records.router)
```

---

## Step 11: 面积计算存储钩子（analyze.py）

```python
# 在现有 analyze 端点的响应返回前新增（不改变返回值）
@router.post("/api/analyze")
async def analyze_floorplan(
    ...,
    current_user: dict | None = Depends(get_optional_user)
):
    result = await run_analysis(...)   # 现有逻辑，不变

    # 新增：已登录时异步存储记录（不阻塞响应）
    if current_user:
        asyncio.create_task(
            records_store.save_area_record(
                user_id=str(current_user["_id"]),
                analysis_id=result.analysis_id,
                total_area_sqft=result.total_area_sqft,
                rooms=result.rooms,
            )
        )

    return result   # 原样返回，不变
```

---

## Step 13: 前端 authClient.ts

```typescript
// Frontend/src/services/authClient.ts
const BASE = '/api'

export const authClient = {
  async login(email: string, password: string) {
    const res = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      credentials: 'include',  // 携带/接收 httpOnly Cookie
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    if (!res.ok) throw await res.json()
    return res.json()
  },

  async me() {
    const res = await fetch(`${BASE}/auth/me`, { credentials: 'include' })
    if (!res.ok) return null
    return res.json()
  },

  async logout() {
    await fetch(`${BASE}/auth/logout`, { method: 'POST', credentials: 'include' })
  },

  async saveAreaRecord(data: AreaRecordCreate) {
    await fetch(`${BASE}/records/area`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  },

  async saveQuoteRecord(data: QuoteRecordCreate) {
    await fetch(`${BASE}/records/quote`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  },
}
```

---

## Step 21: RouteGuard 改造

```tsx
// routes/index.tsx — 修改 / 路由
// 原: <Navigate to="/dashboard" replace />
// 改: <HomePage />（公开，014 feature 实现）

// RouteGuard 新增 isAuthenticated 检查
export function RouteGuard({ targetKey, children }) {
  const { isAuthenticated, isLoading } = useAuthStore()

  if (isLoading) return <LoadingSpinner />           // 初始化检查中

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />           // 未登录 → 登录页
  }

  // 原有角色/权限逻辑保持不变
  if (isSessionExpired) return <Navigate to="/login?reason=session_expired" replace />
  // ...
}
```

---

## 后端验证清单

```bash
cd Backend

# 类型检查（若有 mypy）
poetry run mypy app/routers/auth.py app/services/auth_service.py

# 单元测试
poetry run pytest tests/test_auth.py -v

# 关键测试用例：
# ✓ 注册成功
# ✓ 重复邮箱注册失败（409）
# ✓ 正确密码登录成功，Cookie 已设置
# ✓ 错误密码登录失败（401），不透露字段
# ✓ 5 次失败后锁定（429）
# ✓ 验证 Token 正确/过期两种情况
# ✓ get_current_user：有效 Token / 无 Token / 过期 Token
# ✓ /api/records/area：存储后只返回当前用户的数据（数据隔离测试）
```

---

## 前端验证清单

```bash
cd Frontend
npx tsc --noEmit          # 0 错误
npm run build             # Vite 构建通过
npm run test              # Vitest 通过

# 手动验证：
# ✓ 注册 → 收到验证邮件（Mailtrap 沙盒）→ 点击链接 → 自动登录
# ✓ 登录 → Cookie 已设置（DevTools → Application → Cookies）
# ✓ 刷新页面 → 保持登录状态（authStore.checkAuth 成功）
# ✓ 点击退出 → Cookie 清除 → 访问 /dashboard → 重定向到 /login
# ✓ Google 登录按钮 → 跳转 Google → 回调 → 进入 /dashboard
# ✓ 面积计算完成（已登录）→ Network 中可见 POST /api/records/area 200
# ✓ 报价生成（已登录）→ Network 中可见 POST /api/records/quote 200
# ✓ 面积计算完成（未登录）→ 无 POST /api/records/area 请求
```
