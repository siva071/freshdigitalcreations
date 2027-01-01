"""Request/response shapes (Pydantic v2)."""
import re
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _check_email(v: str) -> str:
    v = v.strip().lower()
    if not EMAIL_RE.match(v):
        raise ValueError("Enter a valid email address")
    return v


# ---- Auth ----
class SignupIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: str
    phone: str = ""
    password: str = Field(min_length=6, max_length=128)

    _email = field_validator("email")(_check_email)


class LoginIn(BaseModel):
    email: str
    password: str

    _email = field_validator("email")(_check_email)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str
    phone: str
    is_admin: bool


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class MeUpdateIn(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    phone: str | None = None


# ---- Addresses ----
class AddressIn(BaseModel):
    label: str = "Home"
    full_name: str = Field(min_length=1)
    phone: str = ""
    line1: str = Field(min_length=1)
    line2: str = ""
    city: str = Field(min_length=1)
    state: str = ""
    pincode: str = ""
    country: str = "India"
    is_default: bool = False


class AddressOut(AddressIn):
    model_config = ConfigDict(from_attributes=True)
    id: int


# ---- Rates ----
class QuoteIn(BaseModel):
    shipment_type: str = "international"  # or "domestic"
    destination_country: str = ""
    pickup_pincode: str = ""
    delivery_pincode: str = ""
    category: str = ""
    phone: str = ""  # lets the team follow up on the quote
    weight_kg: float = Field(gt=0)
    length_cm: float | None = Field(default=None, ge=0)
    width_cm: float | None = Field(default=None, ge=0)
    height_cm: float | None = Field(default=None, ge=0)


class CarrierQuote(BaseModel):
    carrier: str
    transit: str
    price: int  # rupees


class QuoteOut(BaseModel):
    estimate: bool = True
    note: str
    shipment_type: str
    destination_country: str
    chargeable_weight_kg: float
    dimensional_weight_kg: float
    vendor_discount_percent: float = 0
    quotes: list[CarrierQuote]


# ---- Bookings / tracking ----
class BookingIn(BaseModel):
    shipment_type: str = "international"
    carrier: str = ""
    category: str = ""
    destination_country: str = ""
    pickup_pincode: str = ""
    delivery_pincode: str = ""
    weight_kg: float = Field(gt=0)
    length_cm: float | None = Field(default=None, ge=0)
    width_cm: float | None = Field(default=None, ge=0)
    height_cm: float | None = Field(default=None, ge=0)
    phone: str = ""
    pickup_address: str = ""
    receiver_name: str = ""
    receiver_address: str = ""


class TrackingEventOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    description: str
    location: str
    created_at: datetime


class BookingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    awb: str
    shipment_type: str
    carrier: str
    category: str
    destination_country: str
    weight_kg: float
    chargeable_weight_kg: float
    estimated_price: int
    status: str
    created_at: datetime
    events: list[TrackingEventOut] = []


class TrackOut(BaseModel):
    awb: str
    status: str
    carrier: str
    destination_country: str
    events: list[TrackingEventOut]


# ---- Shopza ----
class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    brand: str
    tag: str
    description: str
    price: int
    mrp: int
    image: str
    rating: str
    category: str = ""
    unit: str = ""
    left: int | None = None  # shown when only a few are left


class OrderItemIn(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=100)


class OrderIn(BaseModel):
    items: list[OrderItemIn] = Field(min_length=1)
    payment_method: str = "whatsapp"  # placeholder: "whatsapp" or "cod" (Razorpay TODO)
    delivery_country: str = ""
    note: str = ""


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    product_id: int
    product_name: str
    unit_price: int
    quantity: int


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    total: int
    status: str
    payment_status: str
    payment_method: str
    delivery_country: str
    created_at: datetime
    items: list[OrderItemOut]


# ---- Offers / vendor / enquiries ----
class OfferOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    code: str
    title: str
    description: str
    discount_percent: int
    valid_from: str
    valid_to: str
    image_url: str = ""


class OfferValidateIn(BaseModel):
    code: str
    amount: int = Field(default=0, ge=0)  # rupees; discount computed if given


class OfferValidateOut(BaseModel):
    valid: bool
    code: str
    discount_percent: int = 0
    discount_amount: int = 0
    final_amount: int = 0
    message: str


class VendorApplyIn(BaseModel):
    business_name: str = Field(min_length=1)
    contact_name: str = Field(min_length=1)
    email: str
    phone: str = ""
    city: str = ""
    message: str = ""

    _email = field_validator("email")(_check_email)


class VendorApplicationOut(VendorApplyIn):
    model_config = ConfigDict(from_attributes=True)
    id: int
    status: str
    created_at: datetime


class EnquiryIn(BaseModel):
    name: str = Field(min_length=1)
    email: str = ""
    phone: str = ""
    subject: str = ""
    message: str = Field(min_length=1)


class MessageOut(BaseModel):
    message: str
    id: int | None = None
