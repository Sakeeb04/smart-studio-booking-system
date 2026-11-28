from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

# Token & Auth
class Token(BaseModel):
    access_token: str
    token_type: str
    user: dict

class LoginRequest(BaseModel):
    email: str
    password: str

# Customer Schemas
class CustomerBase(BaseModel):
    name: str
    email: Optional[str] = None
    phone: str
    address: Optional[str] = None
    pipeline_status: str = "Quote Sent"
    notes: Optional[str] = None

class CustomerCreate(CustomerBase):
    pass

class CustomerOut(CustomerBase):
    customer_id: int
    created_at: datetime
    class Config:
        from_attributes = True

# Service & Package Schemas
class ServiceAddonBase(BaseModel):
    name: str
    category: str = "Photography"
    unit_price: float = 0.0
    description: Optional[str] = None
    is_active: bool = True

class ServiceAddonCreate(ServiceAddonBase):
    pass

class ServiceAddonOut(ServiceAddonBase):
    addon_id: int
    class Config:
        from_attributes = True

class PackageBase(BaseModel):
    name: str
    category: str = "Wedding"
    price: float = 0.0
    description: Optional[str] = None
    included_services: Optional[str] = None
    is_active: bool = True

class PackageCreate(PackageBase):
    pass

class PackageOut(PackageBase):
    package_id: int
    class Config:
        from_attributes = True

# Pricing Rule Schemas (Sri Lankan defaults)
class PricingRuleBase(BaseModel):
    free_travel_radius_km: float = 20.0
    per_km_rate: float = 120.0  # LKR per km
    outstation_stay_fee: float = 15000.0  # LKR overnight stay
    tax_percent: float = 18.0  # Sri Lankan VAT/SSCL
    tentative_hold_hours: int = 48
    studio_address: str = "Galle Road, Colombo 03, Western Province, Sri Lanka"
    currency: str = "LKR"
    seasonal_discount_percent: float = 5.0

class PricingRuleOut(PricingRuleBase):
    id: int
    class Config:
        from_attributes = True

# Studio Schedule
class ScheduleBase(BaseModel):
    event_date: str
    start_time: str = "06:00"
    end_time: str = "22:00"
    time_slot: str = "Full Day"
    status: str = "Confirmed"
    notes: Optional[str] = None
    assigned_crew: Optional[str] = None

class ScheduleCreate(ScheduleBase):
    pass

class ScheduleOut(ScheduleBase):
    schedule_id: int
    created_at: datetime
    class Config:
        from_attributes = True

# Crew Schemas
class CrewBase(BaseModel):
    name: str
    role: str
    phone: str
    email: Optional[str] = None
    is_active: bool = True

class CrewCreate(CrewBase):
    pass

class CrewOut(CrewBase):
    crew_id: int
    class Config:
        from_attributes = True

class CrewAssignmentBase(BaseModel):
    booking_id: int
    crew_id: int
    assigned_role: Optional[str] = None
    assignment_date: str
    start_time: str = "09:00"
    end_time: str = "21:00"

class CrewAssignmentCreate(CrewAssignmentBase):
    pass

class CrewAssignmentOut(CrewAssignmentBase):
    assignment_id: int
    crew_name: Optional[str] = None
    class Config:
        from_attributes = True

# Quotations Schemas
class QuotationCreate(BaseModel):
    customer_id: Optional[int] = None
    client_name: str
    client_phone: str
    client_email: Optional[str] = None
    event_type: str
    event_date: str
    start_time: str = "09:00"
    end_time: str = "18:00"
    time_slot: str = "Full Day"
    venue_address: str
    distance_km: float = 0.0
    base_price: float = 0.0
    selected_addon_ids: List[int] = []
    discount_amount: float = 0.0

class QuotationOut(BaseModel):
    quote_id: int
    customer_id: Optional[int]
    client_name: str
    client_phone: str
    client_email: Optional[str]
    event_type: str
    event_date: str
    start_time: str
    end_time: str
    time_slot: str
    venue_address: str
    distance_km: float
    transport_fee: float
    base_price: float
    addons_price: float
    discount_amount: float
    tax_amount: float
    total_amount: float
    status: str
    pdf_url: Optional[str]
    created_at: datetime
    class Config:
        from_attributes = True

# Booking Schemas
class BookingCreate(BaseModel):
    quote_id: Optional[int] = None
    customer_id: Optional[int] = None
    customer_name: str
    customer_phone: str
    customer_email: Optional[str] = None
    event_type: str
    event_date: str
    start_time: str = "09:00"
    end_time: str = "21:00"
    venue_address: str
    selected_services: Optional[str] = None
    total_amount: float = 0.0
    status: str = "Confirmed"

class BookingUpdate(BaseModel):
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    event_type: Optional[str] = None
    event_date: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    venue_address: Optional[str] = None
    selected_services: Optional[str] = None
    total_amount: Optional[float] = None
    status: Optional[str] = None

class BookingOut(BaseModel):
    booking_id: int
    quote_id: Optional[int]
    customer_id: Optional[int]
    customer_name: str
    customer_phone: str
    customer_email: Optional[str]
    event_type: str
    event_date: str
    start_time: str
    end_time: str
    venue_address: str
    selected_services: Optional[str]
    total_amount: float
    status: str
    advance_paid: float = 0.0
    balance_due: float = 0.0
    created_at: datetime
    class Config:
        from_attributes = True

# Payment Schemas
class PaymentCreate(BaseModel):
    booking_id: int
    amount: float
    payment_type: str = "Advance"
    payment_method: str = "Commercial Bank / CEFTS"  # Sri Lankan banking default
    payment_status: str = "Paid"
    transaction_ref: Optional[str] = None
    notes: Optional[str] = None

class PaymentOut(BaseModel):
    payment_id: int
    booking_id: int
    amount: float
    payment_type: str
    payment_method: str
    payment_status: str
    transaction_ref: Optional[str]
    notes: Optional[str]
    payment_date: datetime
    class Config:
        from_attributes = True

# Notification Schemas
class NotificationOut(BaseModel):
    notification_id: int
    title: str
    message: str
    type: str
    is_read: bool
    created_at: datetime
    class Config:
        from_attributes = True

# Dashboard Stats Schemas
class DashboardKPIs(BaseModel):
    total_bookings: int
    confirmed_bookings: int
    pending_quotations: int
    upcoming_events_count: int
    total_revenue: float
    outstanding_payments: float
