from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base

class User(Base):
    __tablename__ = "users"
    user_id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    role = Column(String(20), default="Admin")
    phone = Column(String(20), nullable=True)
    email = Column(String(100), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    avatar_url = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Customer(Base):
    __tablename__ = "customers"
    customer_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(100), index=True, nullable=True)
    phone = Column(String(20), nullable=False, index=True)
    address = Column(String(255), nullable=True)
    pipeline_status = Column(String(30), default="Quote Sent")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    quotations = relationship("Quotation", back_populates="customer")
    bookings = relationship("Booking", back_populates="customer")

class EventCatalog(Base):
    __tablename__ = "events_catalog"
    event_id = Column(Integer, primary_key=True, index=True)
    event_name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    base_price = Column(Float, default=0.0)
    default_duration_hrs = Column(Integer, default=4)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class ServiceAddon(Base):
    __tablename__ = "service_addons"
    addon_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    category = Column(String(50), default="Photo")
    unit_price = Column(Float, default=0.0)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Package(Base):
    __tablename__ = "packages"
    package_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    category = Column(String(50), default="Wedding")
    price = Column(Float, default=0.0)
    description = Column(Text, nullable=True)
    included_services = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class PricingRule(Base):
    __tablename__ = "pricing_rules"
    id = Column(Integer, primary_key=True, index=True)
    free_travel_radius_km = Column(Float, default=20.0)
    per_km_rate = Column(Float, default=120.0) # LKR per km
    outstation_stay_fee = Column(Float, default=15000.0) # LKR
    tax_percent = Column(Float, default=18.0) # 18% VAT
    tentative_hold_hours = Column(Integer, default=48)
    studio_address = Column(String(255), default="Galle Road, Colombo 03, Western Province, Sri Lanka")
    currency = Column(String(10), default="LKR")
    seasonal_discount_percent = Column(Float, default=5.0)

class StudioSchedule(Base):
    __tablename__ = "studio_schedules"
    schedule_id = Column(Integer, primary_key=True, index=True)
    event_date = Column(String(20), index=True, nullable=False)
    start_time = Column(String(10), default="06:00")
    end_time = Column(String(10), default="22:00")
    time_slot = Column(String(50), nullable=False)
    status = Column(String(20), default="Booked")
    notes = Column(String(255), nullable=True)
    assigned_crew = Column(String(255), nullable=True)
    hold_expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Quotation(Base):
    __tablename__ = "quotations"
    quote_id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.customer_id"), nullable=True)
    client_name = Column(String(100), nullable=False)
    client_phone = Column(String(20), nullable=False)
    client_email = Column(String(100), nullable=True)
    event_type = Column(String(100), nullable=False)
    event_date = Column(String(20), nullable=False)
    start_time = Column(String(10), default="09:00")
    end_time = Column(String(10), default="18:00")
    time_slot = Column(String(50), default="Full Day")
    venue_address = Column(String(255), nullable=False)
    distance_km = Column(Float, default=0.0)
    transport_fee = Column(Float, default=0.0)
    base_price = Column(Float, default=0.0)
    addons_price = Column(Float, default=0.0)
    discount_amount = Column(Float, default=0.0)
    tax_amount = Column(Float, default=0.0)
    total_amount = Column(Float, default=0.0)
    status = Column(String(30), default="Quote Sent")
    pdf_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    customer = relationship("Customer", back_populates="quotations")
    items = relationship("QuoteItem", back_populates="quotation", cascade="all, delete-orphan")

class QuoteItem(Base):
    __tablename__ = "quote_items"
    item_id = Column(Integer, primary_key=True, index=True)
    quote_id = Column(Integer, ForeignKey("quotations.quote_id"), nullable=False)
    service_name = Column(String(100), nullable=False)
    category = Column(String(50), default="Photo")
    price = Column(Float, default=0.0)

    quotation = relationship("Quotation", back_populates="items")

class Booking(Base):
    __tablename__ = "bookings"
    booking_id = Column(Integer, primary_key=True, index=True)
    quote_id = Column(Integer, ForeignKey("quotations.quote_id"), nullable=True)
    customer_id = Column(Integer, ForeignKey("customers.customer_id"), nullable=True)
    customer_name = Column(String(100), nullable=False)
    customer_phone = Column(String(20), nullable=False)
    customer_email = Column(String(100), nullable=True)
    event_type = Column(String(100), nullable=False)
    event_date = Column(String(20), index=True, nullable=False)
    start_time = Column(String(10), default="09:00")
    end_time = Column(String(10), default="21:00")
    venue_address = Column(String(255), nullable=False)
    selected_services = Column(Text, nullable=True)
    total_amount = Column(Float, default=0.0)
    status = Column(String(30), default="Confirmed")
    created_at = Column(DateTime, default=datetime.utcnow)

    customer = relationship("Customer", back_populates="bookings")
    payments = relationship("Payment", back_populates="booking", cascade="all, delete-orphan")
    assignments = relationship("CrewAssignment", back_populates="booking", cascade="all, delete-orphan")

class Crew(Base):
    __tablename__ = "crew"
    crew_id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    role = Column(String(50), nullable=False)
    phone = Column(String(20), nullable=False)
    email = Column(String(100), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    assignments = relationship("CrewAssignment", back_populates="crew_member")

class CrewAssignment(Base):
    __tablename__ = "crew_assignments"
    assignment_id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.booking_id"), nullable=False)
    crew_id = Column(Integer, ForeignKey("crew.crew_id"), nullable=False)
    assigned_role = Column(String(50), nullable=True)
    assignment_date = Column(String(20), nullable=False)
    start_time = Column(String(10), default="09:00")
    end_time = Column(String(10), default="21:00")

    booking = relationship("Booking", back_populates="assignments")
    crew_member = relationship("Crew", back_populates="assignments")

class Payment(Base):
    __tablename__ = "payments"
    payment_id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.booking_id"), nullable=False)
    amount = Column(Float, nullable=False)
    payment_type = Column(String(30), default="Advance")
    payment_method = Column(String(40), default="Commercial Bank / CEFTS")
    payment_status = Column(String(30), default="Paid")
    transaction_ref = Column(String(100), nullable=True)
    notes = Column(Text, nullable=True)
    payment_date = Column(DateTime, default=datetime.utcnow)

    booking = relationship("Booking", back_populates="payments")

class Notification(Base):
    __tablename__ = "notifications"
    notification_id = Column(Integer, primary_key=True, index=True)
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), default="booking_inquiry")
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
