from fastapi import FastAPI, APIRouter, Depends, HTTPException, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

JWT_SECRET = os.environ.get("JWT_SECRET", "service-connect-dev-secret-change-me")
JWT_ALG = "HS256"
JWT_EXP_DAYS = 30
DEV_OTP = "123456"

app = FastAPI(title="FixMate API")
api_router = APIRouter(prefix="/api")


# ---------------------- Utilities ----------------------
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.isoformat()


def make_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": now_utc() + timedelta(days=JWT_EXP_DAYS),
        "iat": now_utc(),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


async def get_current_user(authorization: Optional[str] = Header(default=None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def clean(doc: dict) -> dict:
    doc.pop("_id", None)
    return doc


# ---------------------- Models ----------------------
class SendOtpIn(BaseModel):
    phone: str


class VerifyOtpIn(BaseModel):
    phone: str
    code: str
    role: Literal["customer", "provider"] = "customer"
    name: Optional[str] = None


class UpdateProfileIn(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    profile_photo: Optional[str] = None  # base64
    skills: Optional[List[str]] = None
    experience_years: Optional[int] = None
    bio: Optional[str] = None
    available: Optional[bool] = None


class BookingIn(BaseModel):
    service_id: str
    provider_id: str
    scheduled_at: str  # ISO
    address: str
    description: str
    photos: List[str] = []  # base64 list
    emergency: bool = False
    payment_method: Literal["cash", "upi", "wallet"] = "cash"


class BookingStatusIn(BaseModel):
    status: Literal[
        "confirmed",
        "accepted",
        "rejected",
        "on_the_way",
        "arrived",
        "in_progress",
        "completed",
        "cancelled",
    ]


class ReviewIn(BaseModel):
    booking_id: str
    rating: int
    comment: str = ""


# ---------------------- Seed ----------------------
CATEGORIES_SEED = [
    {
        "id": "cat-electrician",
        "name": "Electrician",
        "slug": "electrician",
        "icon": "flash",
        "color": "#F5A623",
        "image": "https://images.unsplash.com/photo-1751486289947-4f5f5961b3aa?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwxfHxlbGVjdHJpY2lhbiUyMHJlcGFpcmluZyUyMGhvbWUlMjB3aXJpbmd8ZW58MHx8fHwxNzgzMjc2NDI1fDA&ixlib=rb-4.1.0&q=85",
    },
    {
        "id": "cat-plumber",
        "name": "Plumber",
        "slug": "plumber",
        "icon": "water",
        "color": "#4A7C59",
        "image": "https://images.pexels.com/photos/6419128/pexels-photo-6419128.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    },
]

SERVICES_SEED = [
    # Electrician
    {"name": "House Wiring", "price": 1500, "duration": "3-5 hrs", "cat": "cat-electrician", "icon": "flash-outline"},
    {"name": "Fan Installation", "price": 400, "duration": "45 min", "cat": "cat-electrician", "icon": "sync-outline"},
    {"name": "Switch Repair", "price": 200, "duration": "30 min", "cat": "cat-electrician", "icon": "toggle-outline"},
    {"name": "MCB Repair", "price": 350, "duration": "45 min", "cat": "cat-electrician", "icon": "hardware-chip-outline"},
    {"name": "Inverter Installation", "price": 800, "duration": "1-2 hrs", "cat": "cat-electrician", "icon": "battery-charging-outline"},
    {"name": "AC Wiring", "price": 900, "duration": "1-2 hrs", "cat": "cat-electrician", "icon": "snow-outline"},
    {"name": "Geyser Installation", "price": 600, "duration": "1 hr", "cat": "cat-electrician", "icon": "flame-outline"},
    {"name": "Motor Repair", "price": 700, "duration": "1-2 hrs", "cat": "cat-electrician", "icon": "cog-outline"},
    {"name": "Short Circuit Repair", "price": 500, "duration": "1 hr", "cat": "cat-electrician", "icon": "warning-outline"},
    {"name": "Emergency Electrical Service", "price": 1200, "duration": "ASAP", "cat": "cat-electrician", "icon": "alert-circle-outline"},
    # Plumber
    {"name": "Tap Repair", "price": 250, "duration": "30 min", "cat": "cat-plumber", "icon": "water-outline"},
    {"name": "Pipe Leakage", "price": 400, "duration": "1 hr", "cat": "cat-plumber", "icon": "warning-outline"},
    {"name": "Water Tank Cleaning", "price": 800, "duration": "2 hrs", "cat": "cat-plumber", "icon": "cube-outline"},
    {"name": "Bathroom Fitting", "price": 1500, "duration": "3-4 hrs", "cat": "cat-plumber", "icon": "construct-outline"},
    {"name": "Kitchen Plumbing", "price": 1200, "duration": "2-3 hrs", "cat": "cat-plumber", "icon": "restaurant-outline"},
    {"name": "Toilet Repair", "price": 500, "duration": "1 hr", "cat": "cat-plumber", "icon": "medkit-outline"},
    {"name": "Water Motor Installation", "price": 900, "duration": "1-2 hrs", "cat": "cat-plumber", "icon": "cog-outline"},
    {"name": "Drain Cleaning", "price": 600, "duration": "1 hr", "cat": "cat-plumber", "icon": "trash-outline"},
    {"name": "Water Heater Connection", "price": 700, "duration": "1 hr", "cat": "cat-plumber", "icon": "flame-outline"},
    {"name": "Emergency Plumbing Service", "price": 1200, "duration": "ASAP", "cat": "cat-plumber", "icon": "alert-circle-outline"},
]

PROVIDERS_SEED = [
    # Electricians
    {"name": "Rajesh Kumar", "cat": "cat-electrician", "rating": 4.8, "reviews": 142, "exp": 8, "distance_km": 1.2, "verified": True},
    {"name": "Amit Sharma", "cat": "cat-electrician", "rating": 4.7, "reviews": 98, "exp": 6, "distance_km": 2.4, "verified": True},
    {"name": "Suresh Patel", "cat": "cat-electrician", "rating": 4.6, "reviews": 76, "exp": 5, "distance_km": 3.1, "verified": True},
    {"name": "Vijay Singh", "cat": "cat-electrician", "rating": 4.9, "reviews": 210, "exp": 12, "distance_km": 4.5, "verified": True},
    # Plumbers
    {"name": "Ramesh Yadav", "cat": "cat-plumber", "rating": 4.8, "reviews": 156, "exp": 10, "distance_km": 0.9, "verified": True},
    {"name": "Manoj Verma", "cat": "cat-plumber", "rating": 4.7, "reviews": 89, "exp": 7, "distance_km": 2.1, "verified": True},
    {"name": "Deepak Gupta", "cat": "cat-plumber", "rating": 4.5, "reviews": 64, "exp": 4, "distance_km": 3.6, "verified": True},
    {"name": "Anil Mishra", "cat": "cat-plumber", "rating": 4.9, "reviews": 178, "exp": 11, "distance_km": 5.0, "verified": True},
]

OFFERS_SEED = [
    {"id": "off-1", "title": "20% OFF First Booking", "code": "WELCOME20", "discount": 20, "color": "#4A7C59"},
    {"id": "off-2", "title": "Flat ₹100 OFF Electrical", "code": "ELEC100", "discount": 100, "color": "#F5A623"},
    {"id": "off-3", "title": "Emergency Service Discount", "code": "SOS10", "discount": 10, "color": "#FF3B30"},
]


async def seed_data():
    if await db.categories.count_documents({}) == 0:
        await db.categories.insert_many([c.copy() for c in CATEGORIES_SEED])
    if await db.services.count_documents({}) == 0:
        docs = []
        for idx, s in enumerate(SERVICES_SEED):
            docs.append({
                "id": f"svc-{idx+1:02d}",
                "name": s["name"],
                "category_id": s["cat"],
                "base_price": s["price"],
                "duration": s["duration"],
                "icon": s["icon"],
                "description": f"Professional {s['name'].lower()} service by verified experts.",
            })
        await db.services.insert_many(docs)
    if await db.offers.count_documents({}) == 0:
        await db.offers.insert_many([o.copy() for o in OFFERS_SEED])
    if await db.providers.count_documents({}) == 0:
        avatar_pool = [
            "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=400",
            "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400",
            "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400",
            "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
            "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400",
            "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400",
            "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400",
            "https://images.unsplash.com/photo-1521119989659-a83eee488004?w=400",
        ]
        docs = []
        for idx, p in enumerate(PROVIDERS_SEED):
            docs.append({
                "id": f"prv-{idx+1:02d}",
                "user_id": None,  # seeded, not linked to auth user
                "name": p["name"],
                "category_id": p["cat"],
                "rating": p["rating"],
                "reviews_count": p["reviews"],
                "experience_years": p["exp"],
                "distance_km": p["distance_km"],
                "verified": p["verified"],
                "available": True,
                "photo": avatar_pool[idx % len(avatar_pool)],
                "bio": f"Experienced professional with {p['exp']} years of expertise.",
                "skills": [],
                "phone": f"+9198{1000000 + idx*11}",
            })
        await db.providers.insert_many(docs)


@app.on_event("startup")
async def on_startup():
    await seed_data()
    logging.info("Seed complete")


# ---------------------- Auth ----------------------
@api_router.post("/auth/send-otp")
async def send_otp(body: SendOtpIn):
    # Dev OTP - fixed code
    await db.otps.update_one(
        {"phone": body.phone},
        {"$set": {"phone": body.phone, "code": DEV_OTP, "sent_at": iso(now_utc())}},
        upsert=True,
    )
    return {"success": True, "message": "OTP sent", "dev_code": DEV_OTP}


@api_router.post("/auth/verify-otp")
async def verify_otp(body: VerifyOtpIn):
    otp = await db.otps.find_one({"phone": body.phone}, {"_id": 0})
    if not otp or otp["code"] != body.code:
        raise HTTPException(status_code=400, detail="Invalid OTP")

    existing = await db.users.find_one({"phone": body.phone, "role": body.role}, {"_id": 0})
    if existing:
        user = existing
    else:
        user = {
            "id": str(uuid.uuid4()),
            "phone": body.phone,
            "role": body.role,
            "name": body.name or ("Guest User" if body.role == "customer" else "New Provider"),
            "email": None,
            "address": None,
            "profile_photo": None,
            "wallet_balance": 0,
            "loyalty_points": 0,
            "created_at": iso(now_utc()),
        }
        if body.role == "provider":
            user.update({
                "skills": [],
                "experience_years": 0,
                "bio": "",
                "available": True,
                "rating": 5.0,
                "reviews_count": 0,
                "earnings_total": 0,
                "category_id": None,
            })
        await db.users.insert_one(user.copy())
    await db.otps.delete_one({"phone": body.phone})
    token = make_token(user["id"], user["role"])
    return {"token": token, "user": clean(user)}


@api_router.get("/auth/me")
async def me(current=Depends(get_current_user)):
    return current


@api_router.put("/auth/me")
async def update_me(body: UpdateProfileIn, current=Depends(get_current_user)):
    update = {k: v for k, v in body.dict().items() if v is not None}
    if update:
        await db.users.update_one({"id": current["id"]}, {"$set": update})
    user = await db.users.find_one({"id": current["id"]}, {"_id": 0})
    return user


# ---------------------- Catalog ----------------------
@api_router.get("/categories")
async def list_categories():
    docs = await db.categories.find({}, {"_id": 0}).to_list(100)
    return docs


@api_router.get("/services")
async def list_services(category_id: Optional[str] = None):
    q = {"category_id": category_id} if category_id else {}
    docs = await db.services.find(q, {"_id": 0}).to_list(500)
    return docs


@api_router.get("/services/{service_id}")
async def get_service(service_id: str):
    doc = await db.services.find_one({"id": service_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Service not found")
    return doc


@api_router.get("/offers")
async def list_offers():
    return await db.offers.find({}, {"_id": 0}).to_list(50)


# ---------------------- Providers ----------------------
@api_router.get("/providers")
async def list_providers(category_id: Optional[str] = None):
    q = {}
    if category_id:
        q["category_id"] = category_id
    docs = await db.providers.find(q, {"_id": 0}).sort("distance_km", 1).to_list(200)
    return docs


@api_router.get("/providers/{provider_id}")
async def get_provider(provider_id: str):
    doc = await db.providers.find_one({"id": provider_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Provider not found")
    return doc


# ---------------------- Bookings ----------------------
async def _enrich_booking(b: dict) -> dict:
    svc = await db.services.find_one({"id": b["service_id"]}, {"_id": 0})
    prov = await db.providers.find_one({"id": b["provider_id"]}, {"_id": 0})
    b["service"] = svc
    b["provider"] = prov
    return b


@api_router.post("/bookings")
async def create_booking(body: BookingIn, current=Depends(get_current_user)):
    if current["role"] != "customer":
        raise HTTPException(403, "Only customers can book")
    svc = await db.services.find_one({"id": body.service_id}, {"_id": 0})
    if not svc:
        raise HTTPException(404, "Service not found")
    prov = await db.providers.find_one({"id": body.provider_id}, {"_id": 0})
    if not prov:
        raise HTTPException(404, "Provider not found")

    price = svc["base_price"]
    if body.emergency:
        price = int(price * 1.3)

    booking = {
        "id": str(uuid.uuid4()),
        "customer_id": current["id"],
        "customer_name": current.get("name"),
        "customer_phone": current.get("phone"),
        "service_id": body.service_id,
        "service_name": svc["name"],
        "provider_id": body.provider_id,
        "provider_name": prov["name"],
        "scheduled_at": body.scheduled_at,
        "address": body.address,
        "description": body.description,
        "photos": body.photos,
        "emergency": body.emergency,
        "payment_method": body.payment_method,
        "status": "confirmed",
        "price": price,
        "created_at": iso(now_utc()),
        "timeline": [{"status": "confirmed", "at": iso(now_utc())}],
    }
    await db.bookings.insert_one(booking.copy())
    return clean(booking)


@api_router.get("/bookings/mine")
async def my_bookings(current=Depends(get_current_user)):
    if current["role"] == "customer":
        q = {"customer_id": current["id"]}
    else:
        # Provider: match bookings where provider seed name matches user name (demo linkage)
        # In real app we'd link provider profile to user. For MVP: link by provider user id or all confirmed.
        linked_provider = await db.providers.find_one({"user_id": current["id"]}, {"_id": 0})
        provider_id = linked_provider["id"] if linked_provider else None
        q = {"provider_id": provider_id} if provider_id else {"status": {"$in": ["confirmed"]}}
    docs = await db.bookings.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)
    return docs


@api_router.get("/bookings/available")
async def available_jobs(current=Depends(get_current_user)):
    """Provider inbox — show unaccepted 'confirmed' bookings as candidate jobs."""
    if current["role"] != "provider":
        raise HTTPException(403, "Providers only")
    docs = await db.bookings.find({"status": "confirmed"}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs


@api_router.get("/bookings/{booking_id}")
async def get_booking(booking_id: str, current=Depends(get_current_user)):
    doc = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Not found")
    return doc


@api_router.put("/bookings/{booking_id}/status")
async def update_status(booking_id: str, body: BookingStatusIn, current=Depends(get_current_user)):
    doc = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Not found")
    entry = {"status": body.status, "at": iso(now_utc())}
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"status": body.status}, "$push": {"timeline": entry}},
    )
    updated = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    return updated


# ---------------------- Reviews ----------------------
@api_router.post("/reviews")
async def create_review(body: ReviewIn, current=Depends(get_current_user)):
    b = await db.bookings.find_one({"id": body.booking_id}, {"_id": 0})
    if not b:
        raise HTTPException(404, "Booking not found")
    review = {
        "id": str(uuid.uuid4()),
        "booking_id": body.booking_id,
        "customer_id": current["id"],
        "customer_name": current.get("name"),
        "provider_id": b["provider_id"],
        "rating": body.rating,
        "comment": body.comment,
        "created_at": iso(now_utc()),
    }
    await db.reviews.insert_one(review.copy())
    return clean(review)


@api_router.get("/reviews/provider/{provider_id}")
async def provider_reviews(provider_id: str):
    docs = await db.reviews.find({"provider_id": provider_id}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return docs


# ---------------------- Admin ----------------------
@api_router.get("/admin/stats")
async def admin_stats():
    users_c = await db.users.count_documents({"role": "customer"})
    users_p = await db.users.count_documents({"role": "provider"})
    bookings_total = await db.bookings.count_documents({})
    bookings_completed = await db.bookings.count_documents({"status": "completed"})
    revenue_agg = await db.bookings.aggregate(
        [{"$match": {"status": "completed"}}, {"$group": {"_id": None, "total": {"$sum": "$price"}}}]
    ).to_list(1)
    revenue = revenue_agg[0]["total"] if revenue_agg else 0
    return {
        "customers": users_c,
        "providers": users_p,
        "bookings_total": bookings_total,
        "bookings_completed": bookings_completed,
        "revenue": revenue,
    }


@api_router.get("/")
async def root():
    return {"message": "FixMate API", "status": "ok"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
