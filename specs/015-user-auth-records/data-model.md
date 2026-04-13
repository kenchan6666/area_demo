# Data Model: 用户认证系统与用户数据关联记录

**Branch**: `015-user-auth-records` | **Date**: 2026-04-10  
**Database**: MongoDB — `floorplan_analyzer` DB（现有实例）  
**New Collections**: `users`、`area_records`、`quote_records`

---

## Collection 1: `users`

### MongoDB Document Schema

```python
{
  "_id": ObjectId,                    # MongoDB 自动生成
  "email": str,                       # 唯一索引，小写存储
  "hashed_password": str | None,      # bcrypt hash；Google 用户为 None
  "google_id": str | None,            # Google sub 字段；普通注册为 None
  "display_name": str,                # 显示名称
  "role": str,                        # "owner" | "contractor" | "admin"（默认 "owner"）
  "is_verified": bool,                # 邮箱是否已验证（默认 False）
  "verification_token": str | None,   # 邮箱验证 token（验证后置 None）
  "verification_token_exp": datetime | None,
  "reset_token": str | None,          # 密码重置 token
  "reset_token_exp": datetime | None, # 重置 token 过期时间（1 小时后）
  "login_attempts": int,              # 连续登录失败次数（默认 0）
  "locked_until": datetime | None,    # 账号锁定截止时间（None 表示未锁定）
  "created_at": datetime,
  "last_login": datetime | None,
  "deleted_at": datetime | None       # 预留：软删除（本期不实现）
}
```

### Indexes

```python
collection.create_index("email", unique=True)
collection.create_index("google_id", sparse=True)        # google_id 可为 None
collection.create_index("verification_token", sparse=True)
collection.create_index("reset_token", sparse=True)
```

### Validation Rules

| 字段 | 规则 |
|------|------|
| `email` | RFC 5322 格式，强制小写，唯一 |
| `hashed_password` | bcrypt 哈希，原始密码 ≥ 8 位（前端+后端双重校验） |
| `role` | 枚举值：`owner`、`contractor`、`admin` |
| `login_attempts` | 整数 ≥ 0；达到 5 时设置 `locked_until = now + 5min` |
| `reset_token_exp` | 创建时 = `now + 1h`，过期后失效 |

### State Transitions（用户账号状态）

```
[新创建]
  is_verified=False, login_attempts=0, locked_until=None
       ↓ 点击验证邮件
[已验证]
  is_verified=True
       ↓ 连续 5 次登录失败
[已锁定]
  locked_until = now + 5min
       ↓ 5 分钟后自动解锁（查询时判断）
[已验证]（恢复）
```

---

## Collection 2: `area_records`

### MongoDB Document Schema

```python
{
  "_id": ObjectId,
  "user_id": ObjectId,             # 外键 → users._id（必填，已登录用户才存储）
  "analysis_id": str | None,       # 关联现有 floorplan 分析 ID（可选）
  "total_area_sqft": float,        # 总面积（平方尺）
  "total_area_sqm": float,         # 总面积（平方米）
  "rooms": [                       # 各房间面积列表
    {
      "name": str,                 # 房间名称（如"主卧"、"客厅"）
      "area_sqft": float,
      "area_sqm": float,
      "label": str | None          # 原始标签（OCR 识别结果）
    }
  ],
  "floor_plan_filename": str | None, # 上传图像文件名（不存图像本体）
  "created_at": datetime
}
```

### Indexes

```python
collection.create_index("user_id")           # 按用户查询历史记录
collection.create_index([("user_id", 1), ("created_at", -1)])  # 按时间倒序
collection.create_index("analysis_id", sparse=True)
```

### Validation Rules

| 字段 | 规则 |
|------|------|
| `user_id` | 必填，必须存在于 `users` 集合 |
| `total_area_sqft` | > 0 |
| `rooms` | 列表非空，每项 `name` 非空，`area_sqft` > 0 |

---

## Collection 3: `quote_records`

### MongoDB Document Schema

```python
{
  "_id": ObjectId,
  "user_id": ObjectId,             # 外键 → users._id（必填）
  "area_record_id": ObjectId | None, # 外键 → area_records._id（可选关联）
  "total_low": float,              # 报价下限（港元）
  "total_high": float,             # 报价上限（港元）
  "currency": str,                 # "HKD"（默认）
  "line_items": [                  # 报价明细
    {
      "room_name": str,            # 房间名称
      "category": str,             # 工程类别（如"地板"、"油漆"、"水电"）
      "unit": str,                 # 单位（如"sqft"、"项"）
      "quantity": float,
      "unit_cost_low": float,
      "unit_cost_high": float,
      "subtotal_low": float,
      "subtotal_high": float
    }
  ],
  "notes": str | None,             # 备注
  "created_at": datetime
}
```

### Indexes

```python
collection.create_index("user_id")
collection.create_index([("user_id", 1), ("created_at", -1)])
collection.create_index("area_record_id", sparse=True)
```

### Validation Rules

| 字段 | 规则 |
|------|------|
| `user_id` | 必填，必须存在于 `users` 集合 |
| `total_low` | > 0，≤ `total_high` |
| `line_items` | 列表非空 |
| `currency` | 枚举：`HKD`（本期仅支持港元） |

---

## 实体关系图

```
users (_id)
  │
  ├──── area_records (user_id → users._id)
  │         │
  │         └──── quote_records (area_record_id → area_records._id)
  │
  └──── quote_records (user_id → users._id)
              （无 area_record 时直接关联 user）

profile_center [SQLite, 现有]
  │
  └──── 通过 email 或未来 user_id 字段与 users 关联（本期不实现，预留）
```

---

## Pydantic 模型（后端 `auth_models.py`）

```python
# 请求体
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    display_name: str = Field(min_length=1, max_length=50)

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8)

# 响应体
class UserPublic(BaseModel):
    id: str           # str(ObjectId)
    email: str
    display_name: str
    role: str
    is_verified: bool

class AuthResponse(BaseModel):
    user: UserPublic
    message: str

# 记录存储请求
class AreaRecordCreate(BaseModel):
    analysis_id: str | None = None
    total_area_sqft: float
    total_area_sqm: float
    rooms: list[RoomArea]
    floor_plan_filename: str | None = None

class QuoteRecordCreate(BaseModel):
    area_record_id: str | None = None
    total_low: float
    total_high: float
    line_items: list[QuoteLineItem]
    notes: str | None = None
```

---

## 前端认证状态（`authStore.ts`）

```typescript
interface CurrentUser {
  id: string
  email: string
  displayName: string
  role: 'owner' | 'contractor' | 'admin'
  isVerified: boolean
}

interface AuthState {
  currentUser: CurrentUser | null
  isAuthenticated: boolean
  isLoading: boolean           // App 启动时检查 /api/auth/me 的加载态

  // Actions
  setCurrentUser: (user: CurrentUser | null) => void
  logout: () => Promise<void>
  checkAuth: () => Promise<void>  // 调用 /api/auth/me 初始化状态
}
```
