import aiosmtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os

class EmailService:
    """سرویس ارسال ایمیل"""
    
    def __init__(self):
        self.smtp_host = os.environ.get('SMTP_HOST', 'smtp.gmail.com')
        self.smtp_port = int(os.environ.get('SMTP_PORT', '587'))
        self.smtp_user = os.environ.get('SMTP_USER', '')
        self.smtp_password = os.environ.get('SMTP_PASSWORD', '')
        self.from_email = os.environ.get('FROM_EMAIL', 'noreply@lottery.ir')
    
    async def send_email(self, to_email: str, subject: str, html_content: str) -> bool:
        """ارسال ایمیل"""
        if not self.smtp_user or not self.smtp_password:
            print(f"⚠️ Email Mock: Would send to {to_email}: {subject}")
            return True  # Mock mode
        
        try:
            message = MIMEMultipart('alternative')
            message['Subject'] = subject
            message['From'] = self.from_email
            message['To'] = to_email
            
            html_part = MIMEText(html_content, 'html', 'utf-8')
            message.attach(html_part)
            
            await aiosmtplib.send(
                message,
                hostname=self.smtp_host,
                port=self.smtp_port,
                username=self.smtp_user,
                password=self.smtp_password,
                start_tls=True
            )
            
            return True
        except Exception as e:
            print(f"Email Error: {e}")
            return False
    
    async def send_verification_email(self, to_email: str, code: str) -> bool:
        """ارسال ایمیل تایید"""
        html = f"""
        <div style="direction: rtl; font-family: Tahoma;">
            <h2>تایید ایمیل</h2>
            <p>کد تایید شما: <strong>{code}</strong></p>
            <p>این کد تا 10 دقیقه معتبر است.</p>
        </div>
        """
        return await self.send_email(to_email, "کد تایید ایمیل", html)
    
    async def send_winner_email(self, to_email: str, lottery_title: str, full_name: str) -> bool:
        """ارسال ایمیل برنده شدن"""
        html = f"""
        <div style="direction: rtl; font-family: Tahoma;">
            <h2>🎉 تبریک {full_name}!</h2>
            <p>شما در قرعه‌کشی <strong>{lottery_title}</strong> برنده شدید!</p>
            <p>لطفاً برای دریافت جایزه به پنل کاربری خود مراجعه کنید.</p>
        </div>
        """
        return await self.send_email(to_email, "🎉 تبریک! شما برنده شدید", html)

email_service = EmailService()
