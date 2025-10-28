import httpx
import os
from typing import Optional

class SMSService:
    """سرویس ارسال پیامک با Kavenegar"""
    
    def __init__(self):
        self.api_key = os.environ.get('KAVENEGAR_API_KEY', '')
        self.base_url = "https://api.kavenegar.com/v1/{api_key}/sms/send.json"
    
    async def send_sms(self, phone: str, message: str) -> bool:
        """ارسال پیامک"""
        if not self.api_key:
            print(f"⚠️ SMS Mock: Would send to {phone}: {message}")
            return True  # Mock mode
        
        try:
            async with httpx.AsyncClient() as client:
                url = self.base_url.format(api_key=self.api_key)
                response = await client.post(url, data={
                    'receptor': phone,
                    'message': message
                })
                
                if response.status_code == 200:
                    return True
                return False
        except Exception as e:
            print(f"SMS Error: {e}")
            return False
    
    async def send_verification_code(self, phone: str, code: str) -> bool:
        """ارسال کد تایید"""
        message = f"کد تایید شما: {code}\nسیستم قرعه‌کشی"
        return await self.send_sms(phone, message)
    
    async def send_winner_notification(self, phone: str, lottery_title: str) -> bool:
        """اعلان برنده شدن"""
        message = f"🎉 تبریک! شما در قرعه‌کشی {lottery_title} برنده شدید."
        return await self.send_sms(phone, message)

sms_service = SMSService()
