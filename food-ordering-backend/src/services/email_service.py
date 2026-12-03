import smtplib
import logging
import threading
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from src.config import settings

logger = logging.getLogger("food_ordering.email")
logger.setLevel(logging.INFO)


def _send_smtp_in_background(smtp_host: str, smtp_port: int, use_tls: bool, username: str, password: str, from_email: str, recipient_email: str, msg_str: str, to_email: str):
    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=20) as server:
            server.ehlo()
            if use_tls:
                server.starttls()
                server.ehlo()
            server.login(username, password)
            server.sendmail(from_email, [recipient_email], msg_str)
        logger.info(f"[SMTP SUCCESS] Successfully sent OTP email to {recipient_email} (for {to_email})")
    except Exception as e:
        logger.error(f"[SMTP ERROR] Failed to send SMTP email to {recipient_email}: {e}")


class EmailService:
    @staticmethod
    def send_otp_email(to_email: str, otp: str, purpose: str) -> bool:
        """
        Sends an OTP email via SMTP if configured, or logs to console for development.
        Always routes OTP emails to settings.OTP_OVERRIDE_EMAIL if configured.
        Runs SMTP network I/O in a background thread so API responses return instantly.
        """
        override = getattr(settings, "OTP_OVERRIDE_EMAIL", "") or ""
        override = override.strip().strip('"').strip("'")
        recipient_email = override if override else to_email.strip()

        subject = f"Surat Rasoi - Your OTP Code ({otp})"
        purpose_label = "Registration Verification" if purpose == "registration" else "Password Reset"
        
        text_body = (
            f"Hello,\n\n"
            f"Requested Account Email: {to_email}\n"
            f"Your OTP for {purpose_label} is: {otp}\n"
            f"This code will expire in {settings.OTP_EXPIRE_MINUTES} minutes.\n"
            f"If you did not request this code, please ignore this email.\n\n"
            f"Best regards,\nSurat Rasoi Team"
        )

        html_body = f"""
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <div style="max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
                    <h2 style="color: #d84315; margin-top: 0;">Surat Rasoi - OTP Verification</h2>
                    <p>Hello,</p>
                    <p>Your one-time verification code for <strong>{purpose_label}</strong> (Account: <strong>{to_email}</strong>) is:</p>
                    <div style="background-color: #fff3e0; padding: 15px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 5px; color: #d84315; border-radius: 8px; margin: 20px 0; border: 1px solid #f59e0b;">
                        {otp}
                    </div>
                    <p>This code will expire in <strong>{settings.OTP_EXPIRE_MINUTES} minutes</strong> and can only be used once.</p>
                    <p style="color: #6c757d; font-size: 13px;">If you did not request this, please disregard this email.</p>
                </div>
            </body>
        </html>
        """

        logger.info(f"[OTP DISPATCH] Account: {to_email} -> Sent To: {recipient_email} | Purpose: {purpose_label} | OTP: {otp}")

        smtp_host = (getattr(settings, "SMTP_SERVER", "") or settings.SMTP_HOST or "").strip().strip('"').strip("'")
        smtp_user = (settings.SMTP_USERNAME or "").strip().strip('"').strip("'")
        smtp_pass = (settings.SMTP_PASSWORD or "").strip().strip('"').strip("'").replace(" ", "")
        from_email = (settings.SMTP_FROM_EMAIL or smtp_user).strip().strip('"').strip("'")

        if not smtp_host or not smtp_user or not smtp_pass:
            logger.warning(
                f"[DEV MODE] SMTP credentials incomplete. OTP for {to_email} (routed to {recipient_email}): {otp}"
            )
            return True

        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = from_email
        msg["To"] = recipient_email

        part1 = MIMEText(text_body, "plain", "utf-8")
        part2 = MIMEText(html_body, "html", "utf-8")
        msg.attach(part1)
        msg.attach(part2)

        thread = threading.Thread(
            target=_send_smtp_in_background,
            args=(
                smtp_host,
                settings.SMTP_PORT,
                settings.SMTP_USE_TLS,
                smtp_user,
                smtp_pass,
                from_email,
                recipient_email,
                msg.as_string(),
                to_email,
            ),
            daemon=True,
        )
        thread.start()
        return True


email_service = EmailService()
