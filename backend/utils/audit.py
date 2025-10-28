from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorDatabase

async def log_activity(db: AsyncIOMotorDatabase, user_id: str, action: str, details: dict = None):
    """ثبت فعالیت‌های کاربران برای Audit Trail"""
    log_entry = {
        "user_id": user_id,
        "action": action,
        "details": details or {},
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "ip_address": details.get("ip") if details else None
    }
    
    await db.audit_logs.insert_one(log_entry)

async def get_user_activities(db: AsyncIOMotorDatabase, user_id: str, limit: int = 50):
    """دریافت فعالیت‌های کاربر"""
    logs = await db.audit_logs.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    
    return logs
