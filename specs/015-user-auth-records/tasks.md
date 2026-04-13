# Tasks: 用户认证系统与用户数据关联记录

**Input**: Design documents from `/specs/015-user-auth-records/`  
**Branch**: `015-user-auth-records`  
**Total Tasks**: 63  
**交付顺序**: 后端优先 → 契约验证 → 前端实现

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件，无未完成依赖）
- **[Story]**: 对应 spec.md 中的用户故事（US1–US7）
- 无 Story 标签 = Setup / Foundational / Polish 阶段

---

## Phase 1: Setup（环境与依赖配置）

**Purpose**: 安装新依赖、配置环境变量、创建目录结构

- [X] T001 安装后端新 Python 依赖：`poetry add "passlib[bcrypt]" "python-jose[cryptography]" authlib httpx fastapi-mail` （在 `Backend/` 目录执行）
- [X] T002 在 `Backend/.env` 追加 auth 相关环境变量：`JWT_SECRET`、`JWT_ALGORITHM`、`ACCESS_TOKEN_EXPIRE_MINUTES`、`REFRESH_TOKEN_EXPIRE_DAYS`、`GOOGLE_CLIENT_ID`、`GOOGLE_CLIENT_SECRET`、`GOOGLE_REDIRECT_URI`、`MAIL_*`、`APP_BASE_URL`（参考 quickstart.md 模板）
- [X] T003 [P] 创建目录 `Backend/app/middleware/`，添加空 `__init__.py`
- [X] T004 [P] 创建目录 `Backend/app/models/`（若不存在），添加空 `__init__.py`

---

## Phase 2: Foundational（后端核心基础设施，阻塞所有用户故事）

**Purpose**: 所有用户故事依赖的核心层——必须在任何用户故事开始前全部完成

**⚠️ CRITICAL**: 此阶段未完成，禁止开始任何用户故事实现

- [X] T005 扩展 `Backend/app/core/config.py`：新增 `get_jwt_secret()`、`get_jwt_algorithm()`、`get_google_client_id()`、`get_google_client_secret()`、`get_app_base_url()` 等配置函数，读取对应环境变量
- [X] T006 [P] 创建 `Backend/app/models/auth_models.py`：定义所有 Pydantic 请求/响应模型（`RegisterRequest`、`LoginRequest`、`ForgotPasswordRequest`、`ResetPasswordRequest`、`UserPublic`、`AuthResponse`、`AreaRecordCreate`、`QuoteRecordCreate`、`RoomArea`、`QuoteLineItem`）
- [X] T007 创建 `Backend/app/services/user_store.py`：封装 MongoDB `users` 集合 CRUD（`get_user_by_email`、`get_user_by_id`、`get_user_by_google_id`、`create_user`、`update_user`），在函数内建立索引（email unique、google_id sparse、verification_token sparse、reset_token sparse）
- [X] T008 创建 `Backend/app/services/auth_service.py`：实现 `hash_password()`、`verify_password()`（passlib bcrypt）、`create_access_token()`、`create_refresh_token()`、`decode_token()`（python-jose）、`generate_verification_token()`、`generate_reset_token()`
- [X] T009 创建 `Backend/app/middleware/auth_deps.py`：实现 `get_current_user(access_token: str | None = Cookie(None)) -> dict`（JWT 验证，失败抛 401）和 `get_optional_user(access_token: str | None = Cookie(None)) -> dict | None`（未登录返回 None，不抛错）
- [X] T010 [P] 创建 `Frontend/src/services/authClient.ts`：封装所有 auth API 调用（`login`、`register`、`logout`、`me`、`forgotPassword`、`resetPassword`），所有请求使用 `credentials: 'include'`（传送 httpOnly Cookie）；`saveAreaRecord` 和 `saveQuoteRecord` 先留 stub
- [X] T011 [P] 创建 `Frontend/src/app/authStore.tsx`：使用 React Context 定义 `useAuthStore`（`currentUser`、`isAuthenticated`、`isLoading`、`setCurrentUser`、`checkAuth`、`logout` actions），`checkAuth` 调用 `authClient.me()` 初始化状态

**Checkpoint**: 后端基础层就绪——user_store、auth_service、auth_deps 全部可独立 import 且无语法错误

---

## Phase 3: User Story 1 - 新用户注册账号（Priority: P1）🎯 MVP 起点

**Goal**: 用户可通过邮箱密码完成注册，收到验证邮件，点击链接后账号激活

**Independent Test**: `POST /api/auth/register` 返回 201，MongoDB `users` 集合出现新文档，`is_verified=false`；点击验证链接后 `is_verified=true`；重复邮箱返回 409

- [X] T012 [US1] 创建 `Backend/app/services/email_service.py`：实现 `send_verification_email(email, token, app_base_url)`（使用 fastapi-mail，邮件内容含验证链接 `{APP_BASE_URL}/verify-email?token={token}`）
- [X] T013 [US1] 创建 `Backend/app/routers/auth.py`（初始版）：实现 `POST /api/auth/register`——验证输入、检查邮箱唯一性（409）、`hash_password`、`create_user`（`is_verified=False`）、生成 verification_token、调用 `send_verification_email`、返回 201 + UserPublic
- [X] T014 [US1] 在 `Backend/app/routers/auth.py` 添加 `GET /api/auth/verify-email?token=`：查找 token、检查是否过期、更新 `is_verified=True` + 清除 token、生成 JWT Cookie、302 重定向到 `/dashboard`（失败重定向到 `/login?error=invalid_token`）
- [X] T015 [US1] 在 `Backend/app/main.py` 注册 `auth.router`（`app.include_router(auth.router)`）并验证 FastAPI 启动无报错
- [X] T016 [P] [US1] 创建 `Frontend/src/features/auth/auth.css`：认证页面样式，继承现有 CSS 变量（`--s-base`、`--font-display` 等），`.auth-page`、`.auth-card`、`.auth-form`、`.auth-btn-primary` 等类，响应式（375px / 768px 两断点）
- [X] T017 [P] [US1] 创建 `Frontend/src/features/auth/RegisterPage.tsx`：邮箱输入、密码输入（实时强度提示 ≥8 位）、显示名称输入、提交按钮（调用 `authClient.register`）、成功后展示"请检查邮箱"提示、错误提示（409 邮箱已存在）
- [X] T018 [US1] 创建 `Frontend/src/features/auth/VerifyEmailPage.tsx`：从 URL 读取 `?token=` 参数，页面加载时调用 `GET /api/auth/verify-email`（由后端处理重定向，前端仅作跳转），显示验证中 loading 状态
- [X] T019 [US1] 整合路由到 `Frontend/src/routes/index.tsx`（无需独立 auth.routes.tsx）：定义 `/register` → `<RegisterPage />`、`/verify-email` → `<VerifyEmailPage />`（均为公开路由，无 RouteGuard）
- [X] T020 [US1] 更新 `Frontend/src/routes/index.tsx`：import auth 页面并整合到 `<Routes>` 中

**Checkpoint**: `POST /api/auth/register` 端到端可用，邮件发送到 Mailtrap 沙盒，注册-验证流程完整

---

## Phase 4: User Story 2 - 邮箱密码登录（Priority: P1）

**Goal**: 已验证用户可登录，Cookie 持久 7 天，5 次失败后账号锁定 5 分钟，刷新页面保持登录态

**Independent Test**: 正确密码登录返回 200 + Set-Cookie；刷新页面后 `GET /api/auth/me` 返回用户信息；连续 5 次错误登录后第 6 次返回 429；未登录访问 `/dashboard` 重定向到 `/login`

- [X] T021 [US2] 在 `Backend/app/routers/auth.py` 添加 `POST /api/auth/login`：查找用户（邮箱不存在返回 401 通用提示）、检查锁定状态（`locked_until`，返回 429）、`verify_password`（失败则 `$inc login_attempts`，≥5 时 `$set locked_until=now+5min`）、检查 `is_verified`（返回 403）、生成 access + refresh JWT、`response.set_cookie` 设置两个 httpOnly Cookie、重置 `login_attempts=0`、更新 `last_login`
- [X] T022 [US2] 在 `Backend/app/routers/auth.py` 添加 `POST /api/auth/refresh`：从 `refresh_token` Cookie 解码 JWT（type=refresh）、查找用户、生成新 access_token 并 set_cookie
- [X] T023 [US2] 在 `Backend/app/routers/auth.py` 添加 `GET /api/auth/me`：使用 `Depends(get_current_user)` 注入当前用户，返回 `UserPublic`
- [X] T024 [P] [US2] 创建 `Frontend/src/features/auth/LoginPage.tsx`：邮箱输入、密码输入（切换显示/隐藏）、「忘记密码」链接、提交按钮（调用 `authClient.login`）、成功后跳转 `/dashboard`、错误提示（401/403/429 各自展示对应提示）、Google 登录按钮
- [X] T025 [US2] 更新 `Frontend/src/app/authStore.tsx`：`checkAuth()` 在 AuthProvider 挂载时自动调用；`isLoading=true` 期间 RouteGuard 返回 null（防闪白屏）
- [X] T026 [US2] 更新 `Frontend/src/features/access-control/routeGuard.tsx`：在现有检查前新增 `if (!isAuthenticated && !isLoading) return <Navigate to="/login" replace />`；在 `routes/index.tsx` 添加 `/login` → `<LoginPage />` 路由（公开）

**Checkpoint**: 完整登录流程可用；刷新页面保持登录态；未登录访问受保护页面重定向到 `/login`

---

## Phase 5: User Story 3 - Google 账号一键登录/注册（Priority: P1）

**Goal**: 用户可通过 Google 授权完成注册或登录，首次自动创建账号，已有邮箱账号自动关联

**Independent Test**: 点击 Google 登录 → 跳转 Google 授权页 → 回调后进入 `/dashboard`，MongoDB `users` 中可见 `google_id` 字段；取消授权返回 `/login` 无错误

- [X] T027 [US3] 在 `Backend/app/services/auth_service.py` 添加 Google OAuth 方法：`get_google_user_info(code, redirect_uri)` 用 httpx 换取 Google 用户信息（email、sub、name）
- [X] T028 [US3] 在 `Backend/app/routers/auth.py` 添加 `GET /api/auth/google/login`：构建 Google 授权 URL，返回 `RedirectResponse` 到 Google 授权页
- [X] T029 [US3] 在 `Backend/app/routers/auth.py` 添加 `GET /api/auth/google/callback`：接收 `code` 参数、调用 `get_google_user_info` 获取 Google 用户信息、查找邮箱是否已存在（存在则更新 `google_id`，不存在则创建新用户 `is_verified=True`）、生成 JWT Cookie、302 重定向到 `/dashboard`
- [X] T030 [P] [US3] 更新 `Frontend/src/features/auth/LoginPage.tsx`：Google 登录按钮已实现（`startGoogleLogin()` → 跳转后端授权页）
- [X] T031 [P] [US3] 更新 `Frontend/src/features/auth/RegisterPage.tsx`：Google 注册按钮已实现

**Checkpoint**: Google OAuth 完整流程可用（需 Google Cloud Console 配置）；可在 Google 账号与邮箱账号之间切换登录

---

## Phase 6: User Story 4 - 找回密码（Priority: P2）

**Goal**: 用户可申请重置密码，1 小时内有效，提示信息不透露邮箱是否存在

**Independent Test**: `POST /api/auth/forgot-password` 无论邮箱是否存在均返回 200 相同提示；Mailtrap 收到含重置链接的邮件；使用有效 token `POST /api/auth/reset-password` 成功，可用新密码登录；过期 token 返回 400

- [X] T032 [US4] 在 `Backend/app/services/email_service.py` 添加 `send_reset_password_email(email, token, app_base_url)`：邮件内容含重置链接 `{APP_BASE_URL}/reset-password?token={token}`，1 小时有效期提示
- [X] T033 [US4] 在 `Backend/app/routers/auth.py` 添加 `POST /api/auth/forgot-password`：查找用户（不存在也返回 200 相同提示）、生成 reset_token + reset_token_exp(+1h)、更新用户文档、调用 `send_reset_password_email`
- [X] T034 [US4] 在 `Backend/app/routers/auth.py` 添加 `POST /api/auth/reset-password`：查找 reset_token、检查是否过期（400）、`hash_password(new_password)`、更新密码、清除 reset_token 字段
- [X] T035 [P] [US4] 创建 `Frontend/src/features/auth/ForgotPasswordPage.tsx`：邮箱输入、提交按钮（调用 `authClient.forgotPassword`）、成功后展示"邮件已发送"提示（不论邮箱是否存在）、「返回登录」链接
- [X] T036 [P] [US4] 创建 `Frontend/src/features/auth/ResetPasswordPage.tsx`：从 URL 读取 `?token=`、新密码输入（含强度提示）、提交（调用 `authClient.resetPassword`）、成功后跳转 `/login`、token 无效展示错误提示
- [X] T037 [US4] 更新 `Frontend/src/routes/index.tsx`：添加 `/forgot-password` → `<ForgotPasswordPage />` 和 `/reset-password` → `<ResetPasswordPage />`（均为公开路由）

**Checkpoint**: 完整找回密码流程可用；重置链接点击后可成功设置新密码并登录

---

## Phase 7: User Story 5 - 面积计算记录自动保存（Priority: P2）

**Goal**: 已登录用户完成面积计算后，结果自动保存到 MongoDB `area_records` 并关联 user_id；未登录用户不影响计算流程

**Independent Test**: 登录后触发面积计算，Network 可见 `POST /api/records/area` 200；退出再登录，`GET /api/records/area` 返回该条记录；未登录时无 POST 请求发出；两个不同用户的记录互不可见

- [X] T038 [US5] 创建 `Backend/app/services/records_store.py`：封装 `area_records` 集合 CRUD（`save_area_record(user_id, ...)` 、`list_area_records(user_id, limit, offset)`、`get_area_record(record_id, user_id)`）；建立索引（`[user_id, created_at desc]`）
- [X] T039 [US5] 创建 `Backend/app/routers/records.py`：实现 `POST /api/records/area`（需 `Depends(get_current_user)`）——接收 `AreaRecordCreate`、调用 `records_store.save_area_record`、返回 201 + 完整文档
- [X] T040 [US5] 在 `Backend/app/routers/records.py` 添加 `GET /api/records/area`：分页列表，仅返回 `user_id` 匹配的记录，支持 `limit`/`offset` 参数
- [X] T041 [US5] 在 `Backend/app/routers/records.py` 添加 `GET /api/records/area/{record_id}`：查找记录，验证 `user_id` 匹配（不匹配返回 404），返回完整文档含 rooms 列表
- [X] T042 [US5] 在 `Backend/app/main.py` 注册 `records.router`（`app.include_router(records.router)`）
- [X] T043 [US5] 修改 `Backend/app/routers/analyze.py`：添加 `current_user: Optional[dict] = Depends(get_optional_user)`；在 `return result_schema` 前添加 `asyncio.create_task(_save_area_record())`（不阻塞响应）；不改变现有返回值和计算逻辑
- [X] T044 [P] [US5] 在 `Frontend/src/services/authClient.ts` 实现 `saveAreaRecord(data)`（调用 `POST /api/records/area`）
- [X] T045 [US5] 修改 `Frontend/src/features/area-calculation/AreaCalculationPage.tsx`：未登录时在结果区展示"登录后可保存此记录"提示；已登录时后端自动保存（analyze.py asyncio.create_task）

**Checkpoint**: 面积计算结果自动保存到 MongoDB，数据隔离测试通过（用户 A 无法读取用户 B 记录）

---

## Phase 8: User Story 6 - 报价记录自动保存与关联（Priority: P2）

**Goal**: 已登录用户生成报价后，报价明细自动保存并与 area_record 关联；`area_record_id` 可选

**Independent Test**: 登录后生成报价，Network 可见 `POST /api/records/quote` 200；`GET /api/records/quote/{id}` 返回完整明细；`area_record_id` 字段指向正确的面积记录；两用户数据互不可见

- [X] T046 [US6] 在 `Backend/app/services/records_store.py` 添加 quote_records 部分：`save_quote_record(user_id, ...)`、`list_quote_records(user_id, limit, offset)`、`get_quote_record(record_id, user_id)`；建立索引（`[user_id, created_at desc]`）
- [X] T047 [US6] 在 `Backend/app/routers/records.py` 添加 `POST /api/records/quote`：接收 `QuoteRecordCreate`、调用 `records_store.save_quote_record`、返回 201
- [X] T048 [US6] 在 `Backend/app/routers/records.py` 添加 `GET /api/records/quote`：分页列表，支持 `limit`/`offset`
- [X] T049 [US6] 在 `Backend/app/routers/records.py` 添加 `GET /api/records/quote/{record_id}`：完整详情含 line_items，验证 user_id 匹配
- [X] T050 [US6] 修改 `Backend/app/routers/budget.py`：添加 `get_optional_user` 依赖；报价生成后 `asyncio.create_task` 触发 `_save_quote()`；不改变现有返回值和计算逻辑
- [X] T051 [P] [US6] 在 `Frontend/src/services/authClient.ts` 实现 `saveQuoteRecord(data)`（调用 `POST /api/records/quote`）
- [X] T052 [US6] 修改 `Frontend/src/features/budget/BudgetQuotePage.tsx`：未登录展示"登录后可保存报价记录"提示；已登录时后端自动保存（budget.py asyncio.create_task）

**Checkpoint**: 报价保存完整，`area_record_id` 关联正确；数据隔离测试通过

---

## Phase 9: User Story 7 - 退出登录（Priority: P3）

**Goal**: 用户可主动退出，Cookie 立即清除，后续访问受保护页面重定向到登录页

**Independent Test**: 点击退出 → Cookie 清除（DevTools 可见 Max-Age=0）→ 访问 `/dashboard` 重定向到 `/login`

- [X] T053 [US7] 在 `Backend/app/routers/auth.py` 添加 `POST /api/auth/logout`：`response.delete_cookie("access_token")`、`response.delete_cookie("refresh_token")`、返回 `{"message": "已退出登录"}`
- [X] T054 [US7] 更新 `Frontend/src/app/authStore.tsx`：实现 `logout()` action——调用 `authClient.logout()`、清除 `currentUser`
- [X] T055 [US7] 在门户导航中添加退出按钮：修改 `Frontend/src/routes/index.tsx` 中的 `PortalTopNav` 组件，在 `top-controls` 区域添加「退出」按钮（调用 `useAuthStore().logout()`）

**Checkpoint**: 退出后 Cookie 已清除，访问任意受保护路由均重定向到 `/login`

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: 跨用户故事的完善、安全加固、验证与集成测试

- [ ] T056 [P] 创建 `Frontend/src/routes/public.routes.tsx`：定义 `/` → `<HomePage />`（待 014 feature 提供）、`/privacy` → 隐私政策占位页、`/terms` → 使用条款占位页（均为公开路由，无 RouteGuard）；更新 `Frontend/src/routes/index.tsx` 整合
- [ ] T057 [P] 创建 `Frontend/src/features/onboarding/OnboardingPage.tsx`：注册后的首次引导页（基础版：欢迎语 + 进入 App 按钮），路由 `/onboarding`；`VerifyEmailPage` 验证成功后重定向到 `/onboarding` 代替直接进入 `/dashboard`
- [X] T058 验证 `Backend/app/main.py` CORS 配置：确认 `allow_credentials=True` 已设置（现有代码已有），确认 `allow_origins` 包含前端开发地址（`http://localhost:5173`，默认 `*`）
- [ ] T059 [P] 创建 `Backend/tests/test_auth.py`：关键测试用例——注册成功、重复邮箱 409、正确密码登录 200 + Cookie、错误密码 401、5 次失败后 429 锁定、`/api/auth/me` 有效 Token / 无 Token 两种情况、数据隔离（用户 A 无法读取用户 B 的 area_records / quote_records）
- [ ] T060 [P] 创建 `Backend/tests/test_records.py`：测试 `POST /api/records/area` 成功 201、未登录 401、`GET /api/records/area` 仅返回当前用户记录、`GET /api/records/area/{id}` 跨用户访问返回 404（不透露存在性）；quote_records 同理
- [ ] T061 运行后端构建验证：`cd Backend && poetry run pytest tests/ -v`（需通过 T059、T060）
- [X] T062 运行前端构建验证：`cd Frontend && npx tsc --noEmit && npm run build`（0 错误）
- [ ] T063 端到端集成验证（手动）：注册 → Mailtrap 收邮件 → 验证链接 → OnboardingPage → 登录 → 面积计算 → Network 可见 `POST /api/records/area` → 报价 → Network 可见 `POST /api/records/quote` → 退出 → 再登录 → `GET /api/records/area` + `GET /api/records/quote` 均返回历史记录

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 无依赖，立即开始
- **Phase 2 (Foundational)**: 依赖 Phase 1 完成 → **阻塞所有用户故事**
- **Phase 3 (US1 注册)**: 依赖 Phase 2 完成
- **Phase 4 (US2 登录)**: 依赖 Phase 3 完成（登录需要先有注册用户）
- **Phase 5 (US3 Google OAuth)**: 依赖 Phase 4 完成（共用 auth.py 路由文件）
- **Phase 6 (US4 找回密码)**: 依赖 Phase 2 完成，可与 Phase 5 并行
- **Phase 7 (US5 面积记录)**: 依赖 Phase 2 完成，可与 Phase 5/6 并行（不同文件）
- **Phase 8 (US6 报价记录)**: 依赖 Phase 7 完成（复用 records_store.py）
- **Phase 9 (US7 退出)**: 依赖 Phase 4 完成，可在任意时间插入
- **Phase 10 (Polish)**: 依赖所有期望实现的用户故事完成

### User Story Dependencies

- **US1 (注册)**: Foundational 完成后可开始
- **US2 (登录)**: 依赖 US1（需要已注册用户）
- **US3 (Google OAuth)**: 依赖 US2（共享 auth.py、auth_service.py）
- **US4 (找回密码)**: 依赖 Foundational，可与 US2/US3 并行
- **US5 (面积记录)**: 依赖 Foundational，可与 US1–US4 并行（独立文件）
- **US6 (报价记录)**: 依赖 US5（records_store.py 已建立）
- **US7 (退出)**: 依赖 US2，可任意时间插入

### Within Each Phase

- Backend: 模型 → Store → Service → Router → main.py 注册
- Frontend: authClient stub → Store → 页面组件 → 路由注册
- 标记 [P] 的任务可在同一阶段并行执行

---

## Parallel Execution Examples

### Phase 2 并行（Foundational 阶段）

```
可同时进行：
T006 auth_models.py  |  T010 authClient.ts  |  T011 authStore.ts
              ↓（均完成后）
T007 user_store.py → T008 auth_service.py → T009 auth_deps.py
```

### Phase 3 并行（US1 内部）

```
T012 email_service.py → T013 POST /register → T014 GET /verify-email
同时：T016 auth.css  |  T017 RegisterPage.tsx  |  T018 VerifyEmailPage.tsx
```

### Phase 7/8 并行（面积 + 报价与其他 US 并行）

```
Phase 5 (Google OAuth) 与 Phase 7 (US5 面积记录) 可完全并行
—— 不共享任何修改文件
```

---

## Implementation Strategy

### MVP First（仅 US1 + US2）

1. 完成 Phase 1：Setup
2. 完成 Phase 2：Foundational（后端核心层）
3. 完成 Phase 3：US1 注册流程
4. 完成 Phase 4：US2 邮箱密码登录
5. **STOP & VALIDATE**：端到端注册 → 登录 → 访问 Portal 流程完整
6. 此时首页 014 CTA 按钮已可正常跳转 `/login` 并进入 App

### Incremental Delivery

1. Phase 1–2 → 后端基础就绪
2. Phase 3 (US1) → 注册可用 → Demo
3. Phase 4 (US2) → 登录可用 → MVP 可演示
4. Phase 5 (US3) → Google OAuth → 体验提升
5. Phase 6 (US4) → 找回密码 → 安全完善
6. Phase 7–8 (US5/6) → 数据持久化 → 核心业务价值
7. Phase 9 (US7) → 退出完善 → 安全闭环
8. Phase 10 → 测试 + 验证 → 生产就绪

---

## Notes

- [P] 标记 = 不同文件 / 无未完成依赖，可并行执行
- [USn] 标记追踪任务归属的用户故事
- 后端 T043、T050 修改现有文件时**严禁改动计算逻辑**，仅添加存储钩子
- 每完成一个 Checkpoint 后提交 git
- T059、T060 测试用例中必须包含数据隔离测试（SC-007 核心验证）
- 生产部署前须将 `GOOGLE_REDIRECT_URI` 和 `APP_BASE_URL` 更新为真实域名
