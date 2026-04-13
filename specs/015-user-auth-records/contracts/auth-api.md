# Contract: 认证系统 API

**Feature**: `015-user-auth-records`  
**Contract Type**: REST API（FastAPI 后端）  
**Base URL**: `/api/auth`  
**Date**: 2026-04-10  
**Status**: 已冻结——前端实现须与本契约严格一致

---

## 通用约定

- **Content-Type**: `application/json`
- **Token 传输**: 通过 `httpOnly; Secure; SameSite=Strict` Cookie，Cookie 名：`access_token`、`refresh_token`
- **认证错误**: 统一返回 `401 Unauthorized`，body: `{"detail": "..."}`
- **验证错误**: 统一返回 `422 Unprocessable Entity`（Pydantic 自动处理）
- **时间格式**: ISO 8601（UTC），如 `"2026-04-10T08:00:00Z"`

---

## POST `/api/auth/register`

注册新账号。

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "min8chars",
  "display_name": "张三"
}
```

**Response 201**:
```json
{
  "message": "注册成功，请检查邮箱完成验证",
  "user": {
    "id": "663f...",
    "email": "user@example.com",
    "display_name": "张三",
    "role": "owner",
    "is_verified": false
  }
}
```

**Error Cases**:
| Status | detail | 触发条件 |
|--------|--------|----------|
| 409 | `"该邮箱已注册"` | 邮箱已存在 |
| 422 | validation errors | 邮箱格式非法 / 密码 < 8 位 |

---

## POST `/api/auth/login`

邮箱密码登录。成功后在响应中设置 `access_token` 和 `refresh_token` Cookie。

**Request Body**:
```json
{
  "email": "user@example.com",
  "password": "mypassword"
}
```

**Response 200** + Set-Cookie:
```json
{
  "message": "登录成功",
  "user": {
    "id": "663f...",
    "email": "user@example.com",
    "display_name": "张三",
    "role": "owner",
    "is_verified": true
  }
}
```

**Set-Cookie headers**:
```
Set-Cookie: access_token=<jwt>; HttpOnly; Secure; SameSite=Strict; Max-Age=900; Path=/
Set-Cookie: refresh_token=<jwt>; HttpOnly; Secure; SameSite=Strict; Max-Age=604800; Path=/api/auth/refresh
```

**Error Cases**:
| Status | detail | 触发条件 |
|--------|--------|----------|
| 401 | `"邮箱或密码不正确"` | 邮箱不存在或密码错误（不区分） |
| 403 | `"账号尚未验证邮箱"` | `is_verified=false` |
| 429 | `"账号已锁定，请 5 分钟后再试"` | 连续失败 ≥ 5 次 |

---

## POST `/api/auth/logout`

退出登录，清除 Cookie。

**Request**: 无 body（Cookie 自动携带）

**Response 200**:
```json
{ "message": "已退出登录" }
```
同时清除 `access_token` 和 `refresh_token` Cookie（设置 `Max-Age=0`）。

---

## POST `/api/auth/refresh`

用 `refresh_token` Cookie 换取新 `access_token`。

**Request**: 无 body（`refresh_token` Cookie 自动携带）

**Response 200** + 新 Set-Cookie（access_token）:
```json
{ "message": "Token 已刷新" }
```

**Error Cases**:
| Status | detail | 触发条件 |
|--------|--------|----------|
| 401 | `"Refresh token 无效或已过期"` | Token 过期 / 签名非法 |

---

## POST `/api/auth/forgot-password`

发送密码重置邮件。无论邮箱是否存在均返回同一提示（防枚举）。

**Request Body**:
```json
{ "email": "user@example.com" }
```

**Response 200**（无论邮箱是否存在）:
```json
{ "message": "如果该邮箱已注册，您将收到重置邮件" }
```

---

## POST `/api/auth/reset-password`

使用重置 Token 设置新密码。

**Request Body**:
```json
{
  "token": "reset-token-string",
  "new_password": "newmin8chars"
}
```

**Response 200**:
```json
{ "message": "密码已重置，请登录" }
```

**Error Cases**:
| Status | detail | 触发条件 |
|--------|--------|----------|
| 400 | `"重置链接无效或已过期"` | Token 不存在 / 超过 1 小时 |
| 422 | validation errors | 新密码 < 8 位 |

---

## GET `/api/auth/verify-email?token=<token>`

验证邮箱（用户点击邮件链接触发）。

**Response 302 Redirect** → `/dashboard`（验证成功后重定向并设置登录 Cookie）

**Error Cases**:
| Status | 行为 | 触发条件 |
|--------|------|----------|
| 302 → `/login?error=invalid_token` | 重定向到登录页带错误参数 | Token 无效 / 已使用 |

---

## GET `/api/auth/google`

发起 Google OAuth 流程。

**Response 302 Redirect** → Google OAuth 授权页

无需 Request body，前端直接 `window.location.href = '/api/auth/google'`。

---

## GET `/api/auth/google/callback`

Google OAuth 回调，由 Google 调用。

**Query Params**: `code`, `state`

**Response 302 Redirect** + Set-Cookie:
- 成功 → `/dashboard`（设置 `access_token` + `refresh_token` Cookie）
- 失败 → `/login?error=google_auth_failed`

---

## GET `/api/auth/me`

获取当前登录用户信息（需携带有效 `access_token` Cookie）。

**Response 200**:
```json
{
  "id": "663f...",
  "email": "user@example.com",
  "display_name": "张三",
  "role": "owner",
  "is_verified": true
}
```

**Error Cases**:
| Status | detail | 触发条件 |
|--------|--------|----------|
| 401 | `"未登录或 Token 已过期"` | Cookie 缺失 / Token 无效 |
