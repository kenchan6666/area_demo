"""Email service for 015-user-auth-records.

Uses fastapi-mail (async). Falls back to console log in development
when MAIL_USERNAME is not configured.
"""
from __future__ import annotations

import logging

logger = logging.getLogger(__name__)


async def send_verification_email(email: str, token: str, app_base_url: str) -> None:
    """Send account verification email."""
    link = f"{app_base_url}/verify-email?token={token}"
    await _send(
        to=email,
        subject="请验证您的工程报价账号",
        body=_verification_template(link),
    )


async def send_reset_password_email(email: str, token: str, app_base_url: str) -> None:
    """Send password reset email."""
    link = f"{app_base_url}/reset-password?token={token}"
    await _send(
        to=email,
        subject="重置您的工程报价账号密码",
        body=_reset_template(link),
    )


async def _send(to: str, subject: str, body: str) -> None:
    from app.core.config import get_mail_config

    cfg = get_mail_config()

    if not cfg["MAIL_USERNAME"]:
        logger.info("[DEV EMAIL] To: %s | Subject: %s\n%s", to, subject, body)
        return

    from fastapi_mail import ConnectionConfig, FastMail, MessageSchema, MessageType

    conf = ConnectionConfig(
        MAIL_USERNAME=cfg["MAIL_USERNAME"],
        MAIL_PASSWORD=cfg["MAIL_PASSWORD"],
        MAIL_FROM=cfg["MAIL_FROM"],
        MAIL_PORT=cfg["MAIL_PORT"],
        MAIL_SERVER=cfg["MAIL_SERVER"],
        MAIL_SSL_TLS=cfg["MAIL_SSL_TLS"],
        MAIL_STARTTLS=cfg["MAIL_STARTTLS"],
        USE_CREDENTIALS=True,
        VALIDATE_CERTS=True,
    )
    message = MessageSchema(
        subject=subject,
        recipients=[to],
        body=body,
        subtype=MessageType.html,
    )
    fm = FastMail(conf)
    await fm.send_message(message)


def _verification_template(link: str) -> str:
    return f"""
<html><body style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px">
  <h2 style="color:#1b1917">验证您的账号</h2>
  <p>感谢注册工程报价！请点击下方按钮完成验证：</p>
  <a href="{link}" style="display:inline-block;background:#2563eb;color:#fff;
     padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600">
    验证账号
  </a>
  <p style="color:#78716c;margin-top:24px;font-size:13px">
    链接有效期 24 小时。若非本人操作，请忽略此邮件。
  </p>
</body></html>
"""


def _reset_template(link: str) -> str:
    return f"""
<html><body style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px">
  <h2 style="color:#1b1917">重置密码</h2>
  <p>收到您的密码重置请求，请点击下方按钮设置新密码：</p>
  <a href="{link}" style="display:inline-block;background:#2563eb;color:#fff;
     padding:12px 24px;border-radius:6px;text-decoration:none;font-weight:600">
    重置密码
  </a>
  <p style="color:#78716c;margin-top:24px;font-size:13px">
    链接有效期 1 小时。若非本人操作，请忽略此邮件。
  </p>
</body></html>
"""
