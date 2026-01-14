import logging
from typing import Optional
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import aiosmtplib

from sqlalchemy.orm import Session
from app.models import SystemSettings

logger = logging.getLogger(__name__)


async def get_smtp_settings(db: Session) -> Optional[SystemSettings]:
    return db.query(SystemSettings).first()


async def send_email(
    to_email: str,
    subject: str,
    body: str,
    smtp_host: str,
    smtp_port: int,
    smtp_user: str,
    smtp_password: str,
    from_email: str,
) -> bool:
    try:
        message = MIMEMultipart()
        message["From"] = from_email
        message["To"] = to_email
        message["Subject"] = subject
        message.attach(MIMEText(body, "html"))
        
        await aiosmtplib.send(
            message,
            hostname=smtp_host,
            port=smtp_port,
            username=smtp_user,
            password=smtp_password,
            start_tls=True,
        )
        
        logger.info(f"Email sent to {to_email}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send email: {e}")
        return False


async def send_low_file_count_notification(
    to_email: str,
    task_name: str,
    expected_count: int,
    actual_count: int,
    db: Session = None,
) -> bool:
    if not db:
        return False
    
    settings = await get_smtp_settings(db)
    if not settings or not settings.smtp_host:
        logger.warning("SMTP settings not configured")
        return False
    
    subject = f"[crawl4file] Low File Count Alert - {task_name}"
    body = f"""
    <html>
    <body>
        <h2>Crawl Task Alert</h2>
        <p>The crawl task <strong>{task_name}</strong> has completed with fewer files than expected.</p>
        <ul>
            <li><strong>Expected files:</strong> {expected_count}</li>
            <li><strong>Actual files:</strong> {actual_count}</li>
        </ul>
        <p>This may indicate that the website has anti-crawling measures in place. 
        Consider providing a CSV file with specific URLs for more accurate crawling.</p>
        <hr>
        <p style="color: #666; font-size: 12px;">&copy; crawl4file</p>
    </body>
    </html>
    """
    
    return await send_email(
        to_email=to_email,
        subject=subject,
        body=body,
        smtp_host=settings.smtp_host,
        smtp_port=settings.smtp_port or 587,
        smtp_user=settings.smtp_user,
        smtp_password=settings.smtp_password,
        from_email=settings.smtp_from_email or settings.smtp_user,
    )


async def send_task_completion_notification(
    to_email: str,
    task_name: str,
    file_count: int,
    folder_path: str,
    google_drive_link: Optional[str] = None,
    db: Session = None,
) -> bool:
    if not db:
        return False
    
    settings = await get_smtp_settings(db)
    if not settings or not settings.smtp_host:
        logger.warning("SMTP settings not configured")
        return False
    
    drive_section = ""
    if google_drive_link:
        drive_section = f"""
        <li><strong>Google Drive:</strong> <a href="{google_drive_link}">{google_drive_link}</a></li>
        """
    
    subject = f"[crawl4file] Task Completed - {task_name}"
    body = f"""
    <html>
    <body>
        <h2>Crawl Task Completed</h2>
        <p>The crawl task <strong>{task_name}</strong> has been completed successfully.</p>
        <ul>
            <li><strong>Files downloaded:</strong> {file_count}</li>
            <li><strong>Local folder:</strong> {folder_path}</li>
            {drive_section}
        </ul>
        <hr>
        <p style="color: #666; font-size: 12px;">&copy; crawl4file</p>
    </body>
    </html>
    """
    
    return await send_email(
        to_email=to_email,
        subject=subject,
        body=body,
        smtp_host=settings.smtp_host,
        smtp_port=settings.smtp_port or 587,
        smtp_user=settings.smtp_user,
        smtp_password=settings.smtp_password,
        from_email=settings.smtp_from_email or settings.smtp_user,
    )


async def send_registration_notification(
    to_email: str,
    username: str,
    db: Session = None,
) -> bool:
    if not db:
        return False
    
    settings = await get_smtp_settings(db)
    if not settings or not settings.smtp_host:
        logger.warning("SMTP settings not configured")
        return False
    
    subject = "[crawl4file] Welcome to crawl4file"
    body = f"""
    <html>
    <body>
        <h2>Welcome to crawl4file!</h2>
        <p>Hello {username or 'User'},</p>
        <p>Your account has been successfully created. You can now log in and start crawling websites for documents.</p>
        <p>Features available:</p>
        <ul>
            <li>Crawl websites for documents (PDF, DOC, CAD files, etc.)</li>
            <li>Upload CSV for targeted crawling</li>
            <li>Store files locally or on Google Drive</li>
            <li>Track crawl progress in real-time</li>
        </ul>
        <hr>
        <p style="color: #666; font-size: 12px;">&copy; crawl4file</p>
    </body>
    </html>
    """
    
    return await send_email(
        to_email=to_email,
        subject=subject,
        body=body,
        smtp_host=settings.smtp_host,
        smtp_port=settings.smtp_port or 587,
        smtp_user=settings.smtp_user,
        smtp_password=settings.smtp_password,
        from_email=settings.smtp_from_email or settings.smtp_user,
    )
