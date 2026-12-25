"""Password reset email helper (SMTP optional, safe logger fallback in development)."""

from __future__ import annotations

import logging
import smtplib
from email.message import EmailMessage

from app.config import get_settings

logger = logging.getLogger("mindbloom.email")


def send_password_reset_email(to_email: str, reset_url: str) -> bool:
    settings = get_settings()
    if not settings.SMTP_HOST or not settings.SMTP_USER:
        logger.info("Password reset requested for %s (dev reset link generated).", to_email)
        return False

    try:
        msg = EmailMessage()
        msg["Subject"] = "Reset your MindBloom AI password"
        msg["From"] = settings.SMTP_FROM
        msg["To"] = to_email
        msg.set_content(
            f"Hello,\n\n"
            f"We received a request to reset your MindBloom AI password.\n"
            f"Use the link below (valid for 1 hour):\n\n{reset_url}\n\n"
            f"If you didn't request this, you can safely ignore this email.\n\n"
            f"Warmly,\nMindBloom AI"
        )
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            server.starttls()
            if settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.warning("SMTP send failed (%s).", exc)
        return False
