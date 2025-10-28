from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict, validator
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import random
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get("SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

security = HTTPBearer()

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ==================== Models ====================

class UserRole(str):
    USER = "user"
    ORGANIZER = "organizer"
    SUPPORT = "support"
    ADMIN = "admin"

class LotteryStatus(str):
    PENDING = "pending"
    ACTIVE = "active"
    DRAWING = "drawing"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    phone: str
    password_hash: str
    full_name: str
    birth_date: str
    role: str = UserRole.USER
    points: int = 0
    subscription_paid: bool = False
    email_verified: bool = False
    phone_verified: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True

class UserRegister(BaseModel):
    email: EmailStr
    phone: str
    password: str
    full_name: str
    birth_date: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: Dict[str, Any]

class Lottery(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    product_name: str
    total_amount: float
    ticket_price: float
    max_tickets: int
    sold_tickets: int = 0
    start_time: datetime
    end_time: datetime
    draw_time: datetime
    organizer_id: str
    winners_count: int = 1
    winners: List[str] = []
    status: str = LotteryStatus.PENDING
    commission_percentage: float = 10.0
    approved: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    image_url: Optional[str] = None

class LotteryCreate(BaseModel):
    title: str
    description: str
    product_name: str
    total_amount: float
    ticket_price: float
    max_tickets: int
    start_time: str
    end_time: str
    draw_time: str
    winners_count: int = 1
    image_url: Optional[str] = None

class Ticket(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lottery_id: str
    user_id: str
    ticket_number: str
    purchase_time: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_winner: bool = False

class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    lottery_id: Optional[str] = None
    amount: float
    transaction_type: str  # subscription, ticket, commission, payout
    status: str  # pending, completed, failed
    payment_gateway: str = "zarinpal"
    authority: Optional[str] = None
    ref_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "site_settings"
    subscription_fee: float = 50000
    zarinpal_merchant_id: str = ""
    kavenegar_api_key: str = ""
    email_service_config: Dict[str, str] = {}
    about_us: str = "درباره ما"
    terms_and_conditions: str = "قوانین و مقررات"
    legal_badges: Dict[str, Any] = {}
    commission_default: float = 10.0
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    message: str
    is_read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== Helper Functions ====================

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_admin(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

def calculate_age(birth_date_str: str) -> int:
    birth_date = datetime.strptime(birth_date_str, "%Y-%m-%d")
    today = datetime.now()
    age = today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))
    return age

async def send_notification(user_id: str, title: str, message: str):
    notification = Notification(user_id=user_id, title=title, message=message)
    doc = notification.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.notifications.insert_one(doc)

# ==================== Auth Routes ====================

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserRegister):
    # Check age
    age = calculate_age(user_data.birth_date)
    if age < 18:
        raise HTTPException(status_code=400, detail="شما باید حداقل 18 سال سن داشته باشید")
    
    # Check if user exists
    existing_user = await db.users.find_one({"$or": [{"email": user_data.email}, {"phone": user_data.phone}]})
    if existing_user:
        raise HTTPException(status_code=400, detail="کاربر با این ایمیل یا شماره تلفن قبلاً ثبت‌نام کرده است")
    
    # Create user
    user = User(
        email=user_data.email,
        phone=user_data.phone,
        password_hash=get_password_hash(user_data.password),
        full_name=user_data.full_name,
        birth_date=user_data.birth_date
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.users.insert_one(doc)
    
    # Create token
    access_token = create_access_token(data={"sub": user.id})
    
    user_dict = user.model_dump()
    user_dict.pop('password_hash')
    
    return Token(access_token=access_token, token_type="bearer", user=user_dict)

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if not user or not verify_password(user_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="ایمیل یا رمز عبور اشتباه است")
    
    if not user["is_active"]:
        raise HTTPException(status_code=403, detail="حساب کاربری شما غیرفعال شده است")
    
    access_token = create_access_token(data={"sub": user["id"]})
    
    user.pop('password_hash')
    
    return Token(access_token=access_token, token_type="bearer", user=user)

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {"user": current_user}

# ==================== Lottery Routes ====================

@api_router.get("/lotteries")
async def get_lotteries(status: Optional[str] = None):
    query = {"approved": True}
    if status:
        query["status"] = status
    
    lotteries = await db.lotteries.find(query, {"_id": 0}).to_list(1000)
    return {"lotteries": lotteries}

@api_router.get("/lotteries/{lottery_id}")
async def get_lottery(lottery_id: str):
    lottery = await db.lotteries.find_one({"id": lottery_id}, {"_id": 0})
    if not lottery:
        raise HTTPException(status_code=404, detail="قرعه‌کشی یافت نشد")
    return lottery

@api_router.post("/lotteries")
async def create_lottery(lottery_data: LotteryCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in [UserRole.ORGANIZER, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="شما اجازه ایجاد قرعه‌کشی ندارید")
    
    # Get default commission
    settings = await db.settings.find_one({"id": "site_settings"}, {"_id": 0})
    commission = settings.get("commission_default", 10.0) if settings else 10.0
    
    lottery = Lottery(
        title=lottery_data.title,
        description=lottery_data.description,
        product_name=lottery_data.product_name,
        total_amount=lottery_data.total_amount,
        ticket_price=lottery_data.ticket_price,
        max_tickets=lottery_data.max_tickets,
        start_time=datetime.fromisoformat(lottery_data.start_time),
        end_time=datetime.fromisoformat(lottery_data.end_time),
        draw_time=datetime.fromisoformat(lottery_data.draw_time),
        organizer_id=current_user["id"],
        winners_count=lottery_data.winners_count,
        commission_percentage=commission,
        approved=current_user["role"] == UserRole.ADMIN,
        image_url=lottery_data.image_url
    )
    
    doc = lottery.model_dump()
    doc['start_time'] = doc['start_time'].isoformat()
    doc['end_time'] = doc['end_time'].isoformat()
    doc['draw_time'] = doc['draw_time'].isoformat()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.lotteries.insert_one(doc)
    
    return {"message": "قرعه‌کشی با موفقیت ایجاد شد", "lottery": lottery.model_dump()}

@api_router.post("/lotteries/{lottery_id}/buy-ticket")
async def buy_ticket(lottery_id: str, current_user: dict = Depends(get_current_user)):
    lottery = await db.lotteries.find_one({"id": lottery_id}, {"_id": 0})
    if not lottery:
        raise HTTPException(status_code=404, detail="قرعه‌کشی یافت نشد")
    
    if lottery["status"] != LotteryStatus.ACTIVE:
        raise HTTPException(status_code=400, detail="قرعه‌کشی فعال نیست")
    
    if lottery["sold_tickets"] >= lottery["max_tickets"]:
        raise HTTPException(status_code=400, detail="تمام بلیط‌ها فروخته شده است")
    
    # Check subscription
    if not current_user["subscription_paid"]:
        raise HTTPException(status_code=400, detail="ابتدا باید هزینه اشتراک را پرداخت کنید")
    
    # Create ticket
    ticket = Ticket(
        lottery_id=lottery_id,
        user_id=current_user["id"],
        ticket_number=f"{lottery_id[:8]}-{lottery['sold_tickets'] + 1:06d}"
    )
    
    # Create transaction
    transaction = Transaction(
        user_id=current_user["id"],
        lottery_id=lottery_id,
        amount=lottery["ticket_price"],
        transaction_type="ticket",
        status="completed"
    )
    
    # Save ticket and transaction
    ticket_doc = ticket.model_dump()
    ticket_doc['purchase_time'] = ticket_doc['purchase_time'].isoformat()
    await db.tickets.insert_one(ticket_doc)
    
    trans_doc = transaction.model_dump()
    trans_doc['created_at'] = trans_doc['created_at'].isoformat()
    await db.transactions.insert_one(trans_doc)
    
    # Update lottery
    await db.lotteries.update_one(
        {"id": lottery_id},
        {"$inc": {"sold_tickets": 1}}
    )
    
    # Update user points (bonus for participation)
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$inc": {"points": 1}}
    )
    
    return {"message": "بلیط با موفقیت خریداری شد", "ticket": ticket.model_dump()}

@api_router.post("/lotteries/{lottery_id}/draw")
async def draw_lottery(lottery_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != UserRole.ADMIN:
        lottery = await db.lotteries.find_one({"id": lottery_id, "organizer_id": current_user["id"]}, {"_id": 0})
        if not lottery:
            raise HTTPException(status_code=403, detail="شما اجازه انجام این عملیات را ندارید")
    
    lottery = await db.lotteries.find_one({"id": lottery_id}, {"_id": 0})
    if lottery["status"] == LotteryStatus.COMPLETED:
        raise HTTPException(status_code=400, detail="قرعه‌کشی قبلاً انجام شده است")
    
    # Get all tickets
    tickets = await db.tickets.find({"lottery_id": lottery_id}, {"_id": 0}).to_list(10000)
    
    if len(tickets) == 0:
        raise HTTPException(status_code=400, detail="هیچ بلیطی خریداری نشده است")
    
    # Apply bonus points to increase chances
    weighted_tickets = []
    for ticket in tickets:
        user = await db.users.find_one({"id": ticket["user_id"]}, {"_id": 0})
        weight = 1 + (user.get("points", 0) * 0.1)  # 10% increase per point
        weighted_tickets.extend([ticket] * int(weight))
    
    # Draw winners
    winners_count = min(lottery["winners_count"], len(tickets))
    winner_tickets = random.sample(weighted_tickets, winners_count)
    winner_ids = list(set([t["user_id"] for t in winner_tickets]))
    
    # Update lottery
    await db.lotteries.update_one(
        {"id": lottery_id},
        {"$set": {"status": LotteryStatus.COMPLETED, "winners": winner_ids}}
    )
    
    # Mark winning tickets
    for ticket in winner_tickets:
        await db.tickets.update_one(
            {"id": ticket["id"]},
            {"$set": {"is_winner": True}}
        )
    
    # Send notifications to winners
    for winner_id in winner_ids:
        await send_notification(
            winner_id,
            "🎉 تبریک! شما برنده شدید",
            f"شما در قرعه‌کشی {lottery['title']} برنده شده‌اید!"
        )
    
    # Calculate commission
    total_revenue = lottery["ticket_price"] * lottery["sold_tickets"]
    commission_amount = total_revenue * (lottery["commission_percentage"] / 100)
    organizer_amount = total_revenue - commission_amount
    
    # Create commission transaction
    commission_trans = Transaction(
        user_id="admin",
        lottery_id=lottery_id,
        amount=commission_amount,
        transaction_type="commission",
        status="completed"
    )
    comm_doc = commission_trans.model_dump()
    comm_doc['created_at'] = comm_doc['created_at'].isoformat()
    await db.transactions.insert_one(comm_doc)
    
    return {
        "message": "قرعه‌کشی با موفقیت انجام شد",
        "winners": winner_ids,
        "commission": commission_amount,
        "organizer_payout": organizer_amount
    }

@api_router.get("/lotteries/live/current")
async def get_live_lottery():
    now = datetime.now(timezone.utc).isoformat()
    lottery = await db.lotteries.find_one(
        {
            "status": {"$in": [LotteryStatus.ACTIVE, LotteryStatus.DRAWING]},
            "approved": True
        },
        {"_id": 0}
    )
    return lottery if lottery else {}

# ==================== User Routes ====================

@api_router.get("/user/profile")
async def get_profile(current_user: dict = Depends(get_current_user)):
    return current_user

@api_router.put("/user/profile")
async def update_profile(updates: Dict[str, Any], current_user: dict = Depends(get_current_user)):
    allowed_fields = ["full_name", "phone"]
    update_data = {k: v for k, v in updates.items() if k in allowed_fields}
    
    if update_data:
        await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    
    return {"message": "پروفایل با موفقیت به‌روزرسانی شد"}

@api_router.get("/user/tickets")
async def get_user_tickets(current_user: dict = Depends(get_current_user)):
    tickets = await db.tickets.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    return {"tickets": tickets}

@api_router.get("/user/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find({"user_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"notifications": notifications}

@api_router.post("/user/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user["id"]},
        {"$set": {"is_read": True}}
    )
    return {"message": "اعلان خوانده شد"}

# ==================== Admin Routes ====================

@api_router.get("/admin/users")
async def get_all_users(current_user: dict = Depends(get_current_admin)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(10000)
    return {"users": users}

@api_router.put("/admin/users/{user_id}/role")
async def update_user_role(user_id: str, role: str, current_user: dict = Depends(get_current_admin)):
    await db.users.update_one({"id": user_id}, {"$set": {"role": role}})
    return {"message": "نقش کاربر به‌روزرسانی شد"}

@api_router.put("/admin/users/{user_id}/toggle-active")
async def toggle_user_active(user_id: str, current_user: dict = Depends(get_current_admin)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    new_status = not user.get("is_active", True)
    await db.users.update_one({"id": user_id}, {"$set": {"is_active": new_status}})
    return {"message": "وضعیت کاربر تغییر کرد", "is_active": new_status}

@api_router.get("/admin/lotteries")
async def get_all_lotteries(current_user: dict = Depends(get_current_admin)):
    lotteries = await db.lotteries.find({}, {"_id": 0}).to_list(10000)
    return {"lotteries": lotteries}

@api_router.put("/admin/lotteries/{lottery_id}/approve")
async def approve_lottery(lottery_id: str, approved: bool, current_user: dict = Depends(get_current_admin)):
    await db.lotteries.update_one({"id": lottery_id}, {"$set": {"approved": approved}})
    
    lottery = await db.lotteries.find_one({"id": lottery_id}, {"_id": 0})
    if approved:
        await send_notification(
            lottery["organizer_id"],
            "قرعه‌کشی تایید شد",
            f"قرعه‌کشی {lottery['title']} شما تایید شد"
        )
    
    return {"message": "وضعیت تایید قرعه‌کشی تغییر کرد"}

@api_router.put("/admin/lotteries/{lottery_id}/status")
async def update_lottery_status(lottery_id: str, status: str, current_user: dict = Depends(get_current_admin)):
    await db.lotteries.update_one({"id": lottery_id}, {"$set": {"status": status}})
    return {"message": "وضعیت قرعه‌کشی به‌روزرسانی شد"}

@api_router.delete("/admin/lotteries/{lottery_id}")
async def delete_lottery(lottery_id: str, current_user: dict = Depends(get_current_admin)):
    await db.lotteries.delete_one({"id": lottery_id})
    return {"message": "قرعه‌کشی حذف شد"}

@api_router.get("/admin/settings")
async def get_settings(current_user: dict = Depends(get_current_admin)):
    settings = await db.settings.find_one({"id": "site_settings"}, {"_id": 0})
    if not settings:
        # Create default settings
        default_settings = Settings()
        doc = default_settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.settings.insert_one(doc)
        return default_settings.model_dump()
    return settings

@api_router.put("/admin/settings")
async def update_settings(settings_data: Dict[str, Any], current_user: dict = Depends(get_current_admin)):
    settings_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    await db.settings.update_one(
        {"id": "site_settings"},
        {"$set": settings_data},
        upsert=True
    )
    
    return {"message": "تنظیمات به‌روزرسانی شد"}

@api_router.get("/admin/statistics")
async def get_statistics(current_user: dict = Depends(get_current_admin)):
    total_users = await db.users.count_documents({})
    total_lotteries = await db.lotteries.count_documents({})
    active_lotteries = await db.lotteries.count_documents({"status": LotteryStatus.ACTIVE})
    total_tickets = await db.tickets.count_documents({})
    
    # Calculate total revenue
    transactions = await db.transactions.find({"transaction_type": "ticket", "status": "completed"}, {"_id": 0}).to_list(100000)
    total_revenue = sum([t["amount"] for t in transactions])
    
    commission_trans = await db.transactions.find({"transaction_type": "commission"}, {"_id": 0}).to_list(100000)
    total_commission = sum([t["amount"] for t in commission_trans])
    
    return {
        "total_users": total_users,
        "total_lotteries": total_lotteries,
        "active_lotteries": active_lotteries,
        "total_tickets": total_tickets,
        "total_revenue": total_revenue,
        "total_commission": total_commission
    }

@api_router.get("/admin/transactions")
async def get_all_transactions(current_user: dict = Depends(get_current_admin)):
    transactions = await db.transactions.find({}, {"_id": 0}).sort("created_at", -1).to_list(10000)
    return {"transactions": transactions}

# ==================== Settings Routes (Public) ====================

@api_router.get("/settings/public")
async def get_public_settings():
    settings = await db.settings.find_one({"id": "site_settings"}, {"_id": 0})
    if not settings:
        return {
            "subscription_fee": 50000,
            "about_us": "درباره ما",
            "terms_and_conditions": "قوانین و مقررات",
            "legal_badges": {}
        }
    
    return {
        "subscription_fee": settings.get("subscription_fee", 50000),
        "about_us": settings.get("about_us", "درباره ما"),
        "terms_and_conditions": settings.get("terms_and_conditions", "قوانین و مقررات"),
        "legal_badges": settings.get("legal_badges", {})
    }

# ==================== Payment Routes ====================

@api_router.post("/payment/subscription")
async def pay_subscription(current_user: dict = Depends(get_current_user)):
    settings = await db.settings.find_one({"id": "site_settings"}, {"_id": 0})
    amount = settings.get("subscription_fee", 50000) if settings else 50000
    
    # Simulate payment (in production, integrate with ZarinPal)
    transaction = Transaction(
        user_id=current_user["id"],
        amount=amount,
        transaction_type="subscription",
        status="completed",
        ref_id=str(uuid.uuid4())[:10]
    )
    
    trans_doc = transaction.model_dump()
    trans_doc['created_at'] = trans_doc['created_at'].isoformat()
    await db.transactions.insert_one(trans_doc)
    
    # Update user
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"subscription_paid": True}}
    )
    
    return {"message": "پرداخت اشتراک با موفقیت انجام شد", "transaction": transaction.model_dump()}

@api_router.post("/payment/zarinpal/request")
async def zarinpal_request(amount: float, description: str, current_user: dict = Depends(get_current_user)):
    # In production, integrate with ZarinPal API
    authority = str(uuid.uuid4())
    return {
        "status": "success",
        "authority": authority,
        "payment_url": f"https://zarinpal.com/pg/StartPay/{authority}"
    }

@api_router.post("/payment/zarinpal/verify")
async def zarinpal_verify(authority: str, status: str, current_user: dict = Depends(get_current_user)):
    # In production, verify with ZarinPal API
    if status == "OK":
        return {"status": "success", "ref_id": str(uuid.uuid4())[:10]}
    return {"status": "failed"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup():
    # Create default admin user if doesn't exist
    admin = await db.users.find_one({"role": UserRole.ADMIN})
    if not admin:
        admin_user = User(
            email="admin@lottery.ir",
            phone="09123456789",
            password_hash=get_password_hash("admin123"),
            full_name="مدیر سیستم",
            birth_date="1990-01-01",
            role=UserRole.ADMIN,
            subscription_paid=True,
            email_verified=True,
            phone_verified=True
        )
        doc = admin_user.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.users.insert_one(doc)
        logger.info("Default admin user created: admin@lottery.ir / admin123")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()