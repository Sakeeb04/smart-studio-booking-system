import os
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from jose import JWTError, jwt

from .database import engine, get_db, Base
from . import models, schemas

# Initialize DB tables
Base.metadata.create_all(bind=engine)

# Security & JWT settings
SECRET_KEY = os.getenv("SECRET_KEY", "smart_studio_super_secret_jwt_key_2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

app = FastAPI(
    title="Smart Studio Booking System - Sri Lanka Edition",
    version="2.1.0",
    description="Centralized Photography & Videography Studio Management System for Sri Lanka"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Seed realistic Sri Lankan initial data on startup
@app.on_event("startup")
def seed_master_data():
    db = next(get_db())
    # 1. Default Admin User (Sri Lankan admin)
    if not db.query(models.User).filter(models.User.email == "admin@studio.com").first():
        admin_pass = os.getenv("ADMIN_DEFAULT_PASSWORD", "Admin@Studio2026!")
        admin = models.User(
            full_name="Niroshan Perera",
            email="admin@studio.com",
            role="SuperAdmin",
            phone="+94 77 123 4567",
            password_hash=get_password_hash(admin_pass)
        )
        db.add(admin)

    # 1b. AM.Sakeeb SuperAdmin user
    if not db.query(models.User).filter(models.User.email == "amsakeeb@smartstudio.lk").first():
        sakeeb = models.User(
            full_name="AM.Sakeeb",
            email="amsakeeb@smartstudio.lk",
            role="SuperAdmin",
            phone="+94 77 000 0000",
            password_hash=get_password_hash("Sakeeb@2026!")
        )
        db.add(sakeeb)

    # 2. Pricing Rules (Sri Lankan context)
    if not db.query(models.PricingRule).first():
        rule = models.PricingRule(
            free_travel_radius_km=20.0,
            per_km_rate=120.0,  # Rs. 120 / km
            outstation_stay_fee=15000.0,  # Rs. 15,000 / night
            tax_percent=18.0,  # 18% VAT
            tentative_hold_hours=48,
            studio_address="Galle Road, Kollupitiya, Colombo 03, Sri Lanka",
            currency="LKR",
            seasonal_discount_percent=5.0
        )
        db.add(rule)

    # 3. Events Catalog (Sri Lankan traditions)
    if db.query(models.EventCatalog).count() == 0:
        events = [
            models.EventCatalog(event_name="Sri Lankan Poruwa Ceremony & Reception", description="Full traditional Poruwa rituals, Western/Jaffna reception & couple session with 4-member crew", base_price=275000.0, default_duration_hrs=16),
            models.EventCatalog(event_name="Homecoming Ceremony", description="Groom side celebration, grand entrance, stage decor and live candid moments", base_price=160000.0, default_duration_hrs=8),
            models.EventCatalog(event_name="Pre-Shoot / Engagement Session", description="Scenic outdoor romantic shoot in Bentota / Galle / Nuwara Eliya with creative cinematography", base_price=95000.0, default_duration_hrs=6),
            models.EventCatalog(event_name="Puberty Ceremony / Big Match / Milestone", description="Traditional ceremony portraits, candid family moments and highlight video", base_price=85000.0, default_duration_hrs=5),
            models.EventCatalog(event_name="Corporate Summit & Gala Dinner", description="Executive portraits, keynote broadcast and highlight recap in Colombo venues", base_price=140000.0, default_duration_hrs=8),
        ]
        db.add_all(events)

    # 4. Service Addons (LKR pricing)
    if db.query(models.ServiceAddon).count() == 0:
        addons = [
            models.ServiceAddon(name="Candid Specialist Photographer", category="Photography", unit_price=45000.0, description="Dedicated candid photo artist with Sony A7IV prime lenses"),
            models.ServiceAddon(name="Traditional Full-Coverage Video (2 Cameras)", category="Videography", unit_price=55000.0, description="Uncut documentation of Poruwa ceremonies and family rituals"),
            models.ServiceAddon(name="Cinematic 4K Highlight Reel (3-5 mins)", category="Videography", unit_price=65000.0, description="Mastered color-graded wedding teaser with licensed musical score"),
            models.ServiceAddon(name="4K Aerial Drone Coverage", category="Drone", unit_price=35000.0, description="CAASL licensed pilot with DJI 4K drone for scenic venue shots"),
            models.ServiceAddon(name="Multi-Cam YouTube HD Live Streaming", category="Live", unit_price=45000.0, description="Full HD broadcast for overseas relatives with dedicated 4G bonding router"),
            models.ServiceAddon(name="Luxury Velvet Karizma Layflat Album (40 Sheets)", category="Album", unit_price=58000.0, description="Italian leatherette textured lay-flat premium heirloom photo album"),
            models.ServiceAddon(name="Same-Day Social Media Instagram Reel", category="Videography", unit_price=28000.0, description="Delivered before the reception ends for instant sharing"),
        ]
        db.add_all(addons)

    # 5. Packages
    if db.query(models.Package).count() == 0:
        packages = [
            models.Package(name="Silver Elegance (Photo Only)", category="Photography", price=145000.0, description="1 Traditional Photographer + 1 Candid Photographer + Retouched Digital Gallery", included_services="Traditional Photo, Candid Photo, USB Drive"),
            models.Package(name="Gold Royal Poruwa & Reception", category="Combo", price=340000.0, description="2 Photographers + 2 Cinematographers + 4K Drone + 40-Sheet Luxury Album", included_services="Poruwa Coverage, Reception, Drone, Cinematic Film, Karizma Album"),
            models.Package(name="Platinum Sovereign (Wedding + Homecoming)", category="Combo", price=520000.0, description="Complete 2-Day Coverage (Wedding & Homecoming) + Live Stream + Same Day Reel + 2 Family Albums", included_services="All-inclusive VIP crew and full deliverables"),
        ]
        db.add_all(packages)

    # 6. Crew Members (Sri Lankan crew)
    if db.query(models.Crew).count() == 0:
        crew_members = [
            models.Crew(name="Kavinda Jayasuriya", role="Lead Photographer", phone="+94 77 234 5678", email="kavinda@studio.lk"),
            models.Crew(name="Charith Bandara", role="Candid Photographer", phone="+94 71 345 6789", email="charith@studio.lk"),
            models.Crew(name="Dilantha Fernando", role="Cinematographer", phone="+94 76 456 7890", email="dilantha@studio.lk"),
            models.Crew(name="Ruwan Senaratne", role="Drone Operator", phone="+94 72 567 8901", email="ruwan@studio.lk"),
            models.Crew(name="Ashan Wickramasinghe", role="Video Editor", phone="+94 75 678 9012", email="ashan@studio.lk"),
        ]
        db.add_all(crew_members)

    # 7. Customers (Sri Lankan clients & cities)
    if db.query(models.Customer).count() == 0:
        c1 = models.Customer(name="Dilshan & Thisuri", email="dilshan.thisuri@gmail.com", phone="+94 77 555 1234", address="Havelock Town, Colombo 05", pipeline_status="Confirmed", notes="Wedding at Shangri-La Colombo & Homecoming at Cinnamon Grand")
        c2 = models.Customer(name="Sanjaya Rathnayake", email="sanjaya.r@gmail.com", phone="+94 71 888 2345", address="Peradeniya Road, Kandy", pipeline_status="Follow-Up Needed", notes="Engagement Pre-Shoot in Nuwara Eliya tea estates")
        c3 = models.Customer(name="Kavindi Weerasinghe", email="kavindi.w@gmail.com", phone="+94 76 999 3456", address="Richmond Hill, Galle", pipeline_status="Advance Paid", notes="1st Birthday Celebration at Jetwing Lighthouse")
        db.add_all([c1, c2, c3])
        db.commit()

    # 8. Bookings & Payments
    if db.query(models.Booking).count() == 0:
        today_str = datetime.now().strftime("%Y-%m-%d")
        next_week = (datetime.now() + timedelta(days=7)).strftime("%Y-%m-%d")

        b1 = models.Booking(
            customer_name="Dilshan & Thisuri",
            customer_phone="+94 77 555 1234",
            customer_email="dilshan.thisuri@gmail.com",
            event_type="Sri Lankan Poruwa Ceremony & Reception",
            event_date=today_str,
            start_time="06:30",
            end_time="22:00",
            venue_address="Shangri-La Hotel, Colombo 01",
            selected_services="Gold Royal Poruwa & Reception (Candid + Drone + Reel + Album)",
            total_amount=385000.0,
            status="Confirmed"
        )
        b2 = models.Booking(
            customer_name="Kavindi Weerasinghe",
            customer_phone="+94 76 999 3456",
            customer_email="kavindi.w@gmail.com",
            event_type="Birthday & Milestone Gala",
            event_date=next_week,
            start_time="15:00",
            end_time="20:00",
            venue_address="Jetwing Lighthouse, Galle",
            selected_services="Milestone Special + 4K Reel + Album",
            total_amount=115000.0,
            status="Tentative Hold"
        )
        db.add_all([b1, b2])
        db.commit()

        # Payments for b1 (Sri Lankan bank transfers)
        p1 = models.Payment(
            booking_id=b1.booking_id,
            amount=150000.0,
            payment_type="Advance",
            payment_method="Commercial Bank CEFTS",
            payment_status="Paid",
            transaction_ref="COMB-SL-908214",
            notes="Initial booking advance token"
        )
        # Payments for b2
        p2 = models.Payment(
            booking_id=b2.booking_id,
            amount=40000.0,
            payment_type="Advance",
            payment_method="Sampath Vishwa / FriMi",
            payment_status="Paid",
            transaction_ref="SMP-FR-338291",
            notes="Hold deposit payment"
        )
        db.add_all([p1, p2])

        # Studio Schedules
        sch1 = models.StudioSchedule(
            event_date=today_str,
            time_slot="Full Day",
            status="Confirmed",
            notes="Dilshan & Thisuri Wedding at Shangri-La",
            assigned_crew="Kavinda, Charith, Ruwan (Drone)"
        )
        sch2 = models.StudioSchedule(
            event_date=next_week,
            time_slot="Evening (3 PM - 11 PM)",
            status="Tentative Hold",
            notes="Kavindi Birthday Shoot at Jetwing Lighthouse",
            assigned_crew="Dilantha Fernando"
        )
        db.add_all([sch1, sch2])

    # 9. Quotations (Sri Lankan LKR)
    if db.query(models.Quotation).count() == 0:
        q1 = models.Quotation(
            client_name="Sanjaya Rathnayake",
            client_phone="+94 71 888 2345",
            client_email="sanjaya.r@gmail.com",
            event_type="Pre-Shoot / Engagement Session",
            event_date=(datetime.now() + timedelta(days=14)).strftime("%Y-%m-%d"),
            time_slot="Morning (6 AM - 2 PM)",
            venue_address="Heritance Tea Factory, Nuwara Eliya",
            distance_km=160.0,
            transport_fee=16800.0,  # (160 - 20) * 120 = Rs. 16,800
            base_price=95000.0,
            addons_price=65000.0,
            discount_amount=10000.0,
            tax_amount=29844.0,
            total_amount=196644.0,
            status="Follow-Up Needed"
        )
        db.add(q1)

    # 10. Notifications
    if db.query(models.Notification).count() == 0:
        notifs = [
            models.Notification(title="New Instant Quotation Request", message="Sanjaya Rathnayake generated an estimate for Pre-Shoot at Nuwara Eliya", type="quote_request"),
            models.Notification(title="Advance Payment Received (LKR)", message="Received Rs. 150,000 via Commercial Bank CEFTS for Dilshan & Thisuri Wedding (#1)", type="confirmation"),
            models.Notification(title="Upcoming Shoot Tomorrow", message="Poruwa Ceremony at Shangri-La Colombo (Call time: 6:00 AM)", type="upcoming_events"),
            models.Notification(title="Tentative Hold Expiry Warning", message="Jetwing Lighthouse Galle shoot hold expires in 18 hours", type="hold_expiry")
        ]
        db.add_all(notifs)

    db.commit()
    db.close()

# ================= AUTHENTICATION =================
@app.post("/api/auth/login", response_model=schemas.Token)
def login(creds: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == creds.email).first()
    if not user or not verify_password(creds.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    
    token = create_access_token({"sub": user.email, "role": user.role, "name": user.full_name})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "user_id": user.user_id,
            "full_name": user.full_name,
            "email": user.email,
            "role": user.role,
            "phone": user.phone,
            "avatar_url": user.avatar_url
        }
    }

@app.put("/api/auth/profile")
def update_profile(data: dict, db: Session = Depends(get_db)):
    user_id = data.get("user_id")
    user = db.query(models.User).filter(models.User.user_id == user_id).first() if user_id else db.query(models.User).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if "full_name" in data and data["full_name"]:
        user.full_name = data["full_name"]
    if "role" in data and data["role"]:
        user.role = data["role"]
    if "phone" in data and data["phone"]:
        user.phone = data["phone"]
    if "email" in data and data["email"]:
        user.email = data["email"]
    if "avatar_url" in data:
        user.avatar_url = data["avatar_url"]
    if "password" in data and data["password"]:
        new_pwd = str(data["password"]).strip()
        if len(new_pwd) < 8:
            raise HTTPException(status_code=400, detail="Security requirement: Password must be at least 8 characters long.")
        user.password_hash = get_password_hash(new_pwd)
    db.commit()
    db.refresh(user)
    return {
        "user_id": user.user_id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role,
        "phone": user.phone,
        "avatar_url": user.avatar_url
    }

# ================= DASHBOARD & CHARTS =================
@app.get("/api/dashboard/kpis", response_model=schemas.DashboardKPIs)
def get_dashboard_kpis(db: Session = Depends(get_db)):
    bookings = db.query(models.Booking).all()
    total_bookings = len(bookings)
    confirmed_bookings = len([b for b in bookings if b.status == "Confirmed"])
    pending_quotes = db.query(models.Quotation).filter(models.Quotation.status != "Confirmed").count()
    
    today = datetime.now().strftime("%Y-%m-%d")
    upcoming = len([b for b in bookings if b.event_date >= today and b.status in ["Confirmed", "Tentative Hold"]])
    
    payments = db.query(models.Payment).all()
    total_revenue = sum([p.amount for p in payments if p.payment_status == "Paid"])
    
    total_billed = sum([b.total_amount for b in bookings if b.status != "Cancelled"])
    outstanding = max(0.0, total_billed - total_revenue)

    return {
        "total_bookings": total_bookings,
        "confirmed_bookings": confirmed_bookings,
        "pending_quotations": pending_quotes,
        "upcoming_events_count": upcoming,
        "total_revenue": total_revenue,
        "outstanding_payments": outstanding
    }

@app.get("/api/dashboard/charts")
def get_dashboard_charts(year: int = 2026, db: Session = Depends(get_db)):
    # 1. 12 calendar months of selected year calculated purely from DB
    month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    months_list = []
    for idx, name in enumerate(month_names, start=1):
        months_list.append({
            "key": f"{year}-{idx:02d}",
            "month": name,
            "revenue": 0.0,
            "bookings": 0
        })

    # Bookings from DB for this year
    bookings = db.query(models.Booking).all()
    for b in bookings:
        if b.event_date and len(b.event_date) >= 7:
            b_month = b.event_date[:7]
            for m in months_list:
                if m["key"] == b_month:
                    m["bookings"] += 1
                    m["revenue"] += float(b.total_amount or 0.0)

    # Check paid payments if any month has direct payments
    payments = db.query(models.Payment).filter(models.Payment.payment_status == "Paid").all()
    for p in payments:
        if p.payment_date:
            try:
                p_month = p.payment_date.strftime("%Y-%m")
            except Exception:
                p_month = str(p.payment_date)[:7]
            for m in months_list:
                if m["key"] == p_month and m["revenue"] == 0.0:
                    m["revenue"] += float(p.amount)

    revenue_chart = [
        {"month": m["month"], "revenue": round(m["revenue"], 2), "bookings": m["bookings"]}
        for m in months_list
    ]

    # 2. Real Event Distribution from Database Bookings
    event_counts = {}
    total_valid = len(bookings)
    for b in bookings:
        etype = (b.event_type or "General Shoot").strip()
        event_counts[etype] = event_counts.get(etype, 0) + 1

    palette = ["#8B5CF6", "#06B6D4", "#F59E0B", "#10B981", "#EC4899", "#6366F1"]
    if total_valid > 0:
        event_distribution = [
            {
                "name": name,
                "value": round((cnt / total_valid) * 100),
                "count": cnt,
                "color": palette[i % len(palette)]
            }
            for i, (name, cnt) in enumerate(sorted(event_counts.items(), key=lambda x: x[1], reverse=True))
        ]
    else:
        event_distribution = []

    return {
        "revenue_trend": revenue_chart,
        "event_distribution": event_distribution
    }

# ================= BOOKINGS API =================
@app.get("/api/bookings", response_model=List[schemas.BookingOut])
def get_bookings(search: Optional[str] = None, status: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.Booking)
    if status and status != "All":
        query = query.filter(models.Booking.status == status)
    if search:
        query = query.filter(
            models.Booking.customer_name.ilike(f"%{search}%") | 
            models.Booking.customer_phone.ilike(f"%{search}%") |
            models.Booking.event_type.ilike(f"%{search}%")
        )
    
    bookings = query.order_by(models.Booking.event_date.asc()).all()
    results = []
    for b in bookings:
        paid = sum([p.amount for p in b.payments if p.payment_status == "Paid"])
        balance = max(0.0, b.total_amount - paid)
        b_dict = {
            "booking_id": b.booking_id,
            "quote_id": b.quote_id,
            "customer_id": b.customer_id,
            "customer_name": b.customer_name,
            "customer_phone": b.customer_phone,
            "customer_email": b.customer_email,
            "event_type": b.event_type,
            "event_date": b.event_date,
            "start_time": b.start_time,
            "end_time": b.end_time,
            "venue_address": b.venue_address,
            "selected_services": b.selected_services,
            "total_amount": b.total_amount,
            "status": b.status,
            "advance_paid": paid,
            "balance_due": balance,
            "created_at": b.created_at
        }
        results.append(b_dict)
    return results

@app.post("/api/bookings", response_model=schemas.BookingOut)
def create_booking(payload: schemas.BookingCreate, db: Session = Depends(get_db)):
    booking = models.Booking(**payload.dict())
    db.add(booking)
    
    schedule = models.StudioSchedule(
        event_date=booking.event_date,
        start_time=booking.start_time,
        end_time=booking.end_time,
        time_slot="Full Day",
        status=booking.status,
        notes=f"{booking.customer_name} - {booking.event_type}"
    )
    db.add(schedule)

    customer = db.query(models.Customer).filter(models.Customer.phone == booking.customer_phone).first()
    if not customer:
        customer = models.Customer(
            name=booking.customer_name,
            phone=booking.customer_phone,
            email=booking.customer_email,
            address=booking.venue_address,
            pipeline_status="Confirmed"
        )
        db.add(customer)

    notif = models.Notification(
        title="New Shoot Confirmed",
        message=f"Booking for {booking.customer_name} at {booking.venue_address} on {booking.event_date} created.",
        type="confirmation"
    )
    db.add(notif)

    db.commit()
    db.refresh(booking)
    return {
        **booking.__dict__,
        "advance_paid": 0.0,
        "balance_due": booking.total_amount
    }

@app.put("/api/bookings/{booking_id}", response_model=schemas.BookingOut)
def update_booking(booking_id: int, payload: schemas.BookingUpdate, db: Session = Depends(get_db)):
    booking = db.query(models.Booking).filter(models.Booking.booking_id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    for k, v in payload.dict(exclude_unset=True).items():
        setattr(booking, k, v)
    
    db.commit()
    db.refresh(booking)
    paid = sum([p.amount for p in booking.payments if p.payment_status == "Paid"])
    return {
        **booking.__dict__,
        "advance_paid": paid,
        "balance_due": max(0.0, booking.total_amount - paid)
    }

@app.delete("/api/bookings/{booking_id}")
def delete_booking(booking_id: int, db: Session = Depends(get_db)):
    booking = db.query(models.Booking).filter(models.Booking.booking_id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    db.delete(booking)
    db.commit()
    return {"message": "Booking deleted successfully"}

# ================= CALENDAR & CONFLICT CHECKING =================
@app.get("/api/schedules", response_model=List[schemas.ScheduleOut])
def get_schedules(db: Session = Depends(get_db)):
    return db.query(models.StudioSchedule).order_by(models.StudioSchedule.event_date.asc()).all()

@app.post("/api/schedules", response_model=schemas.ScheduleOut)
def add_schedule(payload: schemas.ScheduleCreate, db: Session = Depends(get_db)):
    conflict = db.query(models.StudioSchedule).filter(
        models.StudioSchedule.event_date == payload.event_date,
        models.StudioSchedule.status.in_(["Confirmed", "Tentative Hold"])
    ).first()
    
    if conflict and conflict.time_slot == "Full Day":
        raise HTTPException(status_code=400, detail=f"Conflict detected! Date {payload.event_date} is already booked for Full Day.")
    
    rule = db.query(models.PricingRule).first()
    hold_hours = rule.tentative_hold_hours if rule else 48
    hold_expiry = datetime.utcnow() + timedelta(hours=hold_hours) if payload.status == "Tentative Hold" else None

    schedule = models.StudioSchedule(
        event_date=payload.event_date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        time_slot=payload.time_slot,
        status=payload.status,
        notes=payload.notes,
        assigned_crew=payload.assigned_crew,
        hold_expires_at=hold_expiry
    )
    db.add(schedule)
    db.commit()
    db.refresh(schedule)
    return schedule

@app.delete("/api/schedules/{schedule_id}")
def delete_schedule(schedule_id: int, db: Session = Depends(get_db)):
    sch = db.query(models.StudioSchedule).filter(models.StudioSchedule.schedule_id == schedule_id).first()
    if not sch:
        raise HTTPException(status_code=404, detail="Schedule not found")
    db.delete(sch)
    db.commit()
    return {"message": "Schedule released successfully"}

@app.get("/api/calendar/conflict-check")
def check_date_conflict(date: str, slot: Optional[str] = "Full Day", db: Session = Depends(get_db)):
    schedules = db.query(models.StudioSchedule).filter(models.StudioSchedule.event_date == date).all()
    if not schedules:
        return {"has_conflict": False, "message": "Date is 100% available in studio calendar!", "suggested_alternatives": []}
    
    conflicts = [s.time_slot for s in schedules if s.status in ["Confirmed", "Tentative Hold", "Blocked"]]
    has_conflict = slot in conflicts or "Full Day" in conflicts
    
    alternatives = []
    curr = datetime.strptime(date, "%Y-%m-%d")
    for i in range(1, 8):
        alt_date = (curr + timedelta(days=i)).strftime("%Y-%m-%d")
        if db.query(models.StudioSchedule).filter(models.StudioSchedule.event_date == alt_date).count() == 0:
            alternatives.append(alt_date)
            if len(alternatives) == 3:
                break

    return {
        "has_conflict": has_conflict,
        "date": date,
        "requested_slot": slot,
        "conflicts": conflicts,
        "message": "Double booking alert: This date/slot is already reserved!" if has_conflict else "Slot is open",
        "suggested_alternatives": alternatives
    }

# ================= SERVICES & PACKAGES =================
@app.get("/api/services", response_model=List[schemas.ServiceAddonOut])
def get_services(db: Session = Depends(get_db)):
    return db.query(models.ServiceAddon).all()

@app.post("/api/services", response_model=schemas.ServiceAddonOut)
def create_service(payload: schemas.ServiceAddonCreate, db: Session = Depends(get_db)):
    service = models.ServiceAddon(**payload.dict())
    db.add(service)
    db.commit()
    db.refresh(service)
    return service

@app.put("/api/services/{addon_id}", response_model=schemas.ServiceAddonOut)
def update_service(addon_id: int, payload: schemas.ServiceAddonCreate, db: Session = Depends(get_db)):
    service = db.query(models.ServiceAddon).filter(models.ServiceAddon.addon_id == addon_id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    for k, v in payload.dict().items():
        setattr(service, k, v)
    db.commit()
    db.refresh(service)
    return service

@app.delete("/api/services/{addon_id}")
def delete_service(addon_id: int, db: Session = Depends(get_db)):
    service = db.query(models.ServiceAddon).filter(models.ServiceAddon.addon_id == addon_id).first()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    db.delete(service)
    db.commit()
    return {"message": "Service deleted successfully"}

@app.get("/api/packages", response_model=List[schemas.PackageOut])
def get_packages(db: Session = Depends(get_db)):
    return db.query(models.Package).all()

@app.post("/api/packages", response_model=schemas.PackageOut)
def create_package(payload: schemas.PackageCreate, db: Session = Depends(get_db)):
    pkg = models.Package(**payload.dict())
    db.add(pkg)
    db.commit()
    db.refresh(pkg)
    return pkg

@app.put("/api/packages/{package_id}", response_model=schemas.PackageOut)
def update_package(package_id: int, payload: schemas.PackageCreate, db: Session = Depends(get_db)):
    pkg = db.query(models.Package).filter(models.Package.package_id == package_id).first()
    if not pkg:
        raise HTTPException(status_code=404, detail="Package not found")
    for k, v in payload.dict().items():
        setattr(pkg, k, v)
    db.commit()
    db.refresh(pkg)
    return pkg

@app.delete("/api/packages/{package_id}")
def delete_package(package_id: int, db: Session = Depends(get_db)):
    pkg = db.query(models.Package).filter(models.Package.package_id == package_id).first()
    if not pkg:
        raise HTTPException(status_code=404, detail="Package not found")
    db.delete(pkg)
    db.commit()
    return {"message": "Package deleted successfully"}

# ================= PRICING RULES (SRI LANKA) =================
@app.get("/api/pricing-rules", response_model=schemas.PricingRuleOut)
def get_pricing_rules(db: Session = Depends(get_db)):
    rule = db.query(models.PricingRule).first()
    if not rule:
        rule = models.PricingRule()
        db.add(rule)
        db.commit()
        db.refresh(rule)
    return rule

@app.put("/api/pricing-rules", response_model=schemas.PricingRuleOut)
def update_pricing_rules(payload: schemas.PricingRuleBase, db: Session = Depends(get_db)):
    rule = db.query(models.PricingRule).first()
    if not rule:
        rule = models.PricingRule(**payload.dict())
        db.add(rule)
    else:
        for k, v in payload.dict().items():
            setattr(rule, k, v)
    db.commit()
    db.refresh(rule)
    return rule

# ================= CUSTOMER & CRM =================
@app.get("/api/customers", response_model=List[schemas.CustomerOut])
def get_customers(search: Optional[str] = None, pipeline_status: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.Customer)
    if pipeline_status and pipeline_status != "All":
        query = query.filter(models.Customer.pipeline_status == pipeline_status)
    if search:
        query = query.filter(
            models.Customer.name.ilike(f"%{search}%") | 
            models.Customer.phone.ilike(f"%{search}%") |
            models.Customer.email.ilike(f"%{search}%")
        )
    return query.order_by(models.Customer.created_at.desc()).all()

@app.post("/api/customers", response_model=schemas.CustomerOut)
def create_customer(payload: schemas.CustomerCreate, db: Session = Depends(get_db)):
    cust = models.Customer(**payload.dict())
    db.add(cust)
    db.commit()
    db.refresh(cust)
    return cust

@app.put("/api/customers/{customer_id}", response_model=schemas.CustomerOut)
def update_customer(customer_id: int, payload: schemas.CustomerCreate, db: Session = Depends(get_db)):
    cust = db.query(models.Customer).filter(models.Customer.customer_id == customer_id).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")
    for k, v in payload.dict().items():
        setattr(cust, k, v)
    db.commit()
    db.refresh(cust)
    return cust

@app.delete("/api/customers/{customer_id}")
def delete_customer(customer_id: int, db: Session = Depends(get_db)):
    cust = db.query(models.Customer).filter(models.Customer.customer_id == customer_id).first()
    if not cust:
        raise HTTPException(status_code=404, detail="Customer not found")
    db.delete(cust)
    db.commit()
    return {"message": "Customer deleted successfully"}

# ================= QUOTATION MANAGEMENT =================
@app.get("/api/quotations", response_model=List[schemas.QuotationOut])
def get_quotations(search: Optional[str] = None, status: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.Quotation)
    if status and status != "All":
        query = query.filter(models.Quotation.status == status)
    if search:
        query = query.filter(
            models.Quotation.client_name.ilike(f"%{search}%") |
            models.Quotation.client_phone.ilike(f"%{search}%")
        )
    return query.order_by(models.Quotation.created_at.desc()).all()

@app.post("/api/quotations", response_model=schemas.QuotationOut)
def create_quotation(payload: schemas.QuotationCreate, db: Session = Depends(get_db)):
    rule = db.query(models.PricingRule).first()
    per_km = rule.per_km_rate if rule else 120.0
    free_km = rule.free_travel_radius_km if rule else 20.0
    tax_percent = rule.tax_percent if rule else 18.0

    extra_km = max(0.0, payload.distance_km - free_km)
    transport_fee = extra_km * per_km

    addons = db.query(models.ServiceAddon).filter(models.ServiceAddon.addon_id.in_(payload.selected_addon_ids)).all()
    addons_price = sum([a.unit_price for a in addons])

    subtotal = payload.base_price + addons_price + transport_fee - payload.discount_amount
    tax_amount = subtotal * (tax_percent / 100.0)
    total_amount = subtotal + tax_amount

    customer = db.query(models.Customer).filter(models.Customer.phone == payload.client_phone).first()
    if not customer:
        customer = models.Customer(
            name=payload.client_name,
            phone=payload.client_phone,
            email=payload.client_email,
            address=payload.venue_address,
            pipeline_status="Quote Sent"
        )
        db.add(customer)
        db.commit()
        db.refresh(customer)

    quote = models.Quotation(
        customer_id=customer.customer_id,
        client_name=payload.client_name,
        client_phone=payload.client_phone,
        client_email=payload.client_email,
        event_type=payload.event_type,
        event_date=payload.event_date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        time_slot=payload.time_slot,
        venue_address=payload.venue_address,
        distance_km=payload.distance_km,
        transport_fee=transport_fee,
        base_price=payload.base_price,
        addons_price=addons_price,
        discount_amount=payload.discount_amount,
        tax_amount=tax_amount,
        total_amount=total_amount,
        status="Quote Sent"
    )
    db.add(quote)
    db.commit()
    db.refresh(quote)

    for a in addons:
        item = models.QuoteItem(
            quote_id=quote.quote_id,
            service_name=a.name,
            category=a.category,
            price=a.unit_price
        )
        db.add(item)
    db.commit()

    return quote

@app.post("/api/quotations/{quote_id}/convert-to-booking")
def convert_quote_to_booking(quote_id: int, db: Session = Depends(get_db)):
    quote = db.query(models.Quotation).filter(models.Quotation.quote_id == quote_id).first()
    if not quote:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    quote.status = "Confirmed"
    booking = models.Booking(
        quote_id=quote.quote_id,
        customer_id=quote.customer_id,
        customer_name=quote.client_name,
        customer_phone=quote.client_phone,
        customer_email=quote.client_email,
        event_type=quote.event_type,
        event_date=quote.event_date,
        start_time=quote.start_time,
        end_time=quote.end_time,
        venue_address=quote.venue_address,
        selected_services=f"{quote.event_type} (Quotation #{quote.quote_id})",
        total_amount=quote.total_amount,
        status="Confirmed"
    )
    db.add(booking)

    schedule = models.StudioSchedule(
        event_date=quote.event_date,
        start_time=quote.start_time,
        end_time=quote.end_time,
        time_slot=quote.time_slot,
        status="Confirmed",
        notes=f"Converted from Quote #{quote.quote_id}: {quote.client_name}"
    )
    db.add(schedule)
    
    db.commit()
    db.refresh(booking)
    return {"message": "Quotation converted to booking successfully!", "booking_id": booking.booking_id}

# ================= CREW MANAGEMENT =================
@app.get("/api/crew", response_model=List[schemas.CrewOut])
def get_crew(db: Session = Depends(get_db)):
    return db.query(models.Crew).all()

@app.post("/api/crew", response_model=schemas.CrewOut)
def add_crew(payload: schemas.CrewCreate, db: Session = Depends(get_db)):
    crew = models.Crew(**payload.dict())
    db.add(crew)
    db.commit()
    db.refresh(crew)
    return crew

@app.put("/api/crew/{crew_id}", response_model=schemas.CrewOut)
def update_crew(crew_id: int, payload: schemas.CrewCreate, db: Session = Depends(get_db)):
    crew = db.query(models.Crew).filter(models.Crew.crew_id == crew_id).first()
    if not crew:
        raise HTTPException(status_code=404, detail="Crew member not found")
    for k, v in payload.dict().items():
        setattr(crew, k, v)
    db.commit()
    db.refresh(crew)
    return crew

@app.delete("/api/crew/{crew_id}")
def delete_crew(crew_id: int, db: Session = Depends(get_db)):
    crew = db.query(models.Crew).filter(models.Crew.crew_id == crew_id).first()
    if not crew:
        raise HTTPException(status_code=404, detail="Crew member not found")
    db.delete(crew)
    db.commit()
    return {"message": "Crew member deleted successfully"}

@app.get("/api/crew/assignments", response_model=List[schemas.CrewAssignmentOut])
def get_crew_assignments(date: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.CrewAssignment)
    if date:
        query = query.filter(models.CrewAssignment.assignment_date == date)
    assignments = query.all()
    results = []
    for a in assignments:
        results.append({
            "assignment_id": a.assignment_id,
            "booking_id": a.booking_id,
            "crew_id": a.crew_id,
            "assigned_role": a.assigned_role,
            "assignment_date": a.assignment_date,
            "start_time": a.start_time,
            "end_time": a.end_time,
            "crew_name": a.crew_member.name if a.crew_member else "Unknown"
        })
    return results

@app.post("/api/crew/assign")
def assign_crew_to_booking(payload: schemas.CrewAssignmentCreate, db: Session = Depends(get_db)):
    existing = db.query(models.CrewAssignment).filter(
        models.CrewAssignment.crew_id == payload.crew_id,
        models.CrewAssignment.assignment_date == payload.assignment_date
    ).first()

    if existing:
        crew = db.query(models.Crew).filter(models.Crew.crew_id == payload.crew_id).first()
        crew_name = crew.name if crew else "This crew member"
        raise HTTPException(
            status_code=400, 
            detail=f"Conflict! {crew_name} is already assigned to Booking #{existing.booking_id} on {payload.assignment_date}."
        )

    assign = models.CrewAssignment(**payload.dict())
    db.add(assign)
    db.commit()
    db.refresh(assign)
    return {"message": "Crew assigned successfully", "assignment_id": assign.assignment_id}

# ================= PAYMENTS MANAGEMENT =================
@app.get("/api/payments", response_model=List[schemas.PaymentOut])
def get_payments(search: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.Payment)
    return query.order_by(models.Payment.payment_date.desc()).all()

@app.delete("/api/payments/{payment_id}")
def delete_payment(payment_id: int, db: Session = Depends(get_db)):
    pay = db.query(models.Payment).filter(models.Payment.payment_id == payment_id).first()
    if not pay:
        raise HTTPException(status_code=404, detail="Payment not found")
    db.delete(pay)
    db.commit()
    return {"message": "Payment deleted successfully"}

@app.post("/api/payments", response_model=schemas.PaymentOut)
def record_payment(payload: schemas.PaymentCreate, db: Session = Depends(get_db)):
    booking = db.query(models.Booking).filter(models.Booking.booking_id == payload.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    payment = models.Payment(**payload.dict())
    db.add(payment)
    db.commit()
    db.refresh(payment)
    return payment

# ================= NOTIFICATIONS =================
@app.get("/api/notifications", response_model=List[schemas.NotificationOut])
def get_notifications(db: Session = Depends(get_db)):
    return db.query(models.Notification).order_by(models.Notification.created_at.desc()).all()

@app.patch("/api/notifications/{notification_id}/read")
def mark_notification_read(notification_id: int, db: Session = Depends(get_db)):
    n = db.query(models.Notification).filter(models.Notification.notification_id == notification_id).first()
    if n:
        n.is_read = True
        db.commit()
    return {"message": "Marked as read"}

# ================= REPORTS =================
@app.get("/api/reports/analytics")
def get_reports_analytics(db: Session = Depends(get_db)):
    bookings = db.query(models.Booking).all()
    payments = db.query(models.Payment).all()
    quotes = db.query(models.Quotation).all()

    total_revenue = sum([p.amount for p in payments if p.payment_status == "Paid"])
    conversion_rate = (len(bookings) / len(quotes) * 100) if quotes else 0.0

    # Real popular services from actual Bookings
    service_map = {}
    for b in bookings:
        stype = b.event_type or "General Shoot"
        if stype not in service_map:
            service_map[stype] = {"service": stype, "count": 0, "revenue": 0.0}
        service_map[stype]["count"] += 1
        service_map[stype]["revenue"] += b.total_amount

    popular_services = sorted(service_map.values(), key=lambda x: x["count"], reverse=True)

    # Real crew performance from actual DB Crew and Assignments
    crew_list = db.query(models.Crew).all()
    crew_perf = []
    for c in crew_list:
        assignments_count = db.query(models.CrewAssignment).filter(models.CrewAssignment.crew_id == c.crew_id).count()
        crew_perf.append({
            "name": c.name,
            "role": c.role,
            "completed_shoots": assignments_count,
            "rating": 5.0 if assignments_count > 0 else 0.0
        })

    return {
        "total_revenue": total_revenue,
        "total_bookings": len(bookings),
        "total_quotations": len(quotes),
        "conversion_rate_percent": round(conversion_rate, 1),
        "popular_services": popular_services,
        "crew_performance": crew_perf
    }
