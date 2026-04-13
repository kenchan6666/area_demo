# Research: 用户认证系统与用户数据关联记录

**Branch**: `015-user-auth-records` | **Date**: 2026-04-10  
**Status**: Complete — 所有技术决策已解决

---

## 1. 存储策略：MongoDB vs SQLite 统一问题

**发现**: 现有后端存储混用——MongoDB（`progress_tracking`）+ SQLite（`profile_center`）+ 文件系统（analysis records）。

**Decision**: 新增认证相关数据（users、area_records、quote_records）全部写入 **MongoDB**（现有 `floorplan_analyzer` DB），不引入新的 SQLite 文件。  
**Rationale**:
- MongoDB 已在运行，`pymongo` 已安装，无新依赖
- User 文档结构灵活（optional google_id、optional hashed_password），MongoDB document model 更自然
- 面积/报价记录数据结构嵌套（含房间列表），MongoDB 优于关系表
- `profile_center`（SQLite）现阶段不迁移，后续独立 feature 再统一（profile_center 与 users 通过 user_id 关联）

**Alternatives considered**: 全部迁移到 PostgreSQL——工作量过大且引入新服务依赖，被拒。

---

## 2. JWT 策略与 Token 存储

**Decision**: 双 Token 策略——**Access Token**（15 分钟有效）+ **Refresh Token**（7 天有效），均存储在 `httpOnly; Secure; SameSite=Strict` Cookie 中。  
**Rationale**:
- `httpOnly` Cookie 防止 XSS 脚本读取 Token
- `SameSite=Strict` 防止 CSRF
- 双 Token 平衡安全性与用户体验：Access Token 短期失效降低泄露风险，Refresh Token 维持登录状态
- FastAPI 通过 `Response` 对象设置 Cookie，`Depends` 从 Cookie 读取并验证

**Library**: `python-jose[cryptography]`（JWT 生成/验证），`passlib[bcrypt]`（密码哈希）  
**Alternatives considered**: 单 Token（7 天）存 `localStorage`——XSS 风险高，被拒；Auth0 等 SaaS——宪法禁止，被拒。

---

## 3. Google OAuth 实现方案

**Decision**: 使用 `authlib` + `httpx`，服务端处理整个 OAuth 流程（Authorization Code Flow），前端仅跳转 `/api/auth/google` 发起，回调在后端处理并设置 Cookie。  
**Rationale**:
- Authorization Code Flow 比 Implicit Flow 更安全（Token 不暴露在前端 URL）
- `authlib` 与 FastAPI 集成成熟，支持 PKCE
- 后端处理回调避免前端持有 Google Access Token

**Flow**:
```
用户点击「使用 Google 登录」
  → 前端跳转 GET /api/auth/google
  → 后端构建 Google OAuth URL 并 302 重定向
  → 用户在 Google 完成授权
  → Google 回调 GET /api/auth/google/callback?code=xxx
  → 后端用 code 换取 Google 用户信息
  → 后端查找/创建 User，生成 JWT
  → 后端设置 httpOnly Cookie，302 重定向到 /dashboard
```

**New env vars needed**:
```
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
GOOGLE_REDIRECT_URI=http://localhost:8000/api/auth/google/callback
```

---

## 4. 邮件发送方案

**Decision**: 使用 `fastapi-mail`（基于 `aiosmtplib`），支持 async 发送，与 FastAPI 完全兼容。开发阶段使用 Mailtrap（免费沙盒）或本地 SMTP，生产环境切换 SMTP 配置即可。  
**Rationale**: `fastapi-mail` 是 FastAPI 生态的标准邮件库，内置 Jinja2 模板支持，适合发送验证邮件与重置邮件。

**New env vars needed**:
```
MAIL_USERNAME=xxx
MAIL_PASSWORD=xxx
MAIL_FROM=noreply@gongchengbao.com
MAIL_SERVER=smtp.mailtrap.io   # 开发阶段
MAIL_PORT=465
MAIL_STARTTLS=false
MAIL_SSL_TLS=true
```

---

## 5. 登录失败锁定机制

**Decision**: 在 MongoDB `users` 集合中记录 `login_attempts`（连续失败次数）和 `locked_until`（锁定截止时间），无需 Redis。  
**Rationale**: 早期规模（< 10,000 用户）下，MongoDB 原子更新（`$inc`、`$set`）足够处理登录失败计数，无需引入 Redis 额外依赖。  
**Alternatives considered**: 内存 dict（多进程不共享，被拒）；Redis（引入新服务，过度设计，被拒）。

---

## 6. 面积计算 & 报价存储钩子位置

**Decision**: 在 `analyze.py` 和 `budget.py` 路由的**响应返回前**，检查请求头中是否携带有效 JWT Cookie，若有则异步触发存储钩子（`asyncio.create_task`），不阻塞响应返回。  
**Rationale**:
- 规格明确：存储不得阻塞主流程（SC-004、SC-005）
- `asyncio.create_task` 在 FastAPI 异步环境下是最轻量的后台任务方式
- 无需引入 Celery / BackgroundTasks 队列，降低复杂度

**Error handling**: 存储失败时记录日志（`logger.warning`），不向客户端报错，前端不感知（静默降级）。

---

## 7. 前端认证状态管理

**Decision**: 使用 Zustand（已在项目中用于 `useUiStore`）新增 `useAuthStore`，存储 `currentUser`（从 `/api/auth/me` 获取）和 `isAuthenticated` 状态。  
**Rationale**: 项目已有 `useUiStore` 使用 Zustand 模式，保持一致性，无需引入新状态管理库。

**Auth 状态初始化流程**:
```
App 启动
  → authStore 调用 GET /api/auth/me（携带 Cookie）
  → 成功：setCurrentUser(user) → isAuthenticated = true
  → 失败（401）：currentUser = null → isAuthenticated = false
  → RouteGuard 基于 isAuthenticated 决定重定向到 /login
```

---

## 8. 现有 RouteGuard 改造方案

**Decision**: 保留现有 `RouteGuard` 的角色/权限逻辑，新增 `isAuthenticated` 检查作为第一道门——未认证时重定向到 `/login`（替换原来的 `/forbidden`）。  
**Rationale**: 原 RouteGuard 针对已认证用户的角色控制，现在在其前面加一层 auth 检查，符合最小改动原则。

---

## 所有技术决策汇总

| 决策点 | 选择 | 关键理由 |
|--------|------|----------|
| 用户存储 | MongoDB `users` 集合 | 已有实例，文档结构灵活 |
| JWT 存储 | httpOnly Cookie | 防 XSS，符合安全标准 |
| Token 策略 | Access(15min) + Refresh(7d) | 安全与体验平衡 |
| Google OAuth | authlib + Authorization Code Flow | 服务端安全处理 |
| 邮件 | fastapi-mail + SMTP | FastAPI 生态标准 |
| 登录锁定 | MongoDB 原子计数 | 无需 Redis，早期足够 |
| 存储钩子 | asyncio.create_task（不阻塞） | 符合 SC-004/SC-005 |
| 前端状态 | Zustand useAuthStore | 与现有 useUiStore 一致 |
