"""Request/response shapes (Pydantic v2)."""
import json
import re
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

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
    gst_percent: float = 0  # added on the booking page; 0 = already in the price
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


class BookingSummaryIn(QuoteIn):
    carrier: str = Field(min_length=1, max_length=80)
    coupon: str = Field(default="", max_length=40)
    weight_kg: float = Field(gt=0, le=5000)
    category: str = Field(default="", max_length=80)
    destination_country: str = Field(default="", max_length=80)
    pickup_pincode: str = Field(default="", pattern=r"^(\d{6})?$")
    delivery_pincode: str = Field(default="", pattern=r"^(\d{6})?$")
    shipment_type: Literal["international", "domestic"] = "international"

    @model_validator(mode="after")
    def _route(self):
        if not (self.destination_country.strip() if self.shipment_type == "international" else self.pickup_pincode and self.delivery_pincode):
            raise ValueError("The destination is missing. Get a new quote.")
        return self


class BookingFormIn(BookingSummaryIn):
    """The booking page on the website"""
    model_config = ConfigDict(str_strip_whitespace=True)
    sender_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(pattern=r"^\+\d{8,15}$")
    pickup_address: str = Field(min_length=8, max_length=1000)
    receiver_name: str = Field(min_length=2, max_length=120)
    receiver_phone: str = Field(pattern=r"^\+\d{8,15}$")
    receiver_address: str = Field(min_length=8, max_length=1000)
    notes: str = Field(default="", max_length=1000)
    insurance: bool = False
    payment_method: Literal["cod", "wallet", "wallet_cod"] = "cod"
    wallet_used: int | None = None  # the amount from the wallet the customer saw
    total: int  # what the customer saw

    @field_validator("phone", "receiver_phone")
    @classmethod
    def _india(cls, v):
        if v.startswith("+91"):
            if not re.fullmatch(r"\+91[6-9]\d{9}", v):
                raise ValueError("An Indian mobile number has 10 digits.")
            return v[3:]  # saved like every other Indian number
        return v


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
    quoted_rate: int = 0
    discount: int = 0
    coupon_code: str = ""
    gst_percent: float = 0
    gst: int = 0
    wallet_paid: int = 0
    price_was: int = 0
    payment_method: str = ""
    payment_status: str = ""
    document_name: str = ""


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


class DeliveryIn(BaseModel):
    """Where one order goes"""
    model_config = ConfigDict(str_strip_whitespace=True)
    full_name: str = Field(min_length=1, max_length=120)
    phone: str = Field(pattern=r"^\+?[0-9 ()-]{7,20}$")
    line1: str = Field(min_length=3, max_length=255)
    line2: str = Field(default="", max_length=255)
    city: str = Field(min_length=1, max_length=80)
    state: str = Field(default="", max_length=80)
    pincode: str = Field(min_length=3, max_length=12)
    country: str = Field(min_length=2, max_length=80)

    @model_validator(mode="after")
    def _india(self):
        if self.country.lower() == "india":
            if not re.fullmatch(r"[1-9]\d{5}", self.pincode):
                raise ValueError("Enter a 6-digit pincode.")
            if not re.fullmatch(r"[6-9]\d{9}", re.sub(r"\D", "", self.phone)[-10:]):
                raise ValueError("Enter a 10-digit Indian mobile number.")
        return self


class SummaryIn(BaseModel):
    items: list[OrderItemIn] = Field(min_length=1, max_length=100)
    country: str = Field(default="India", max_length=80)
    coupon: str = Field(default="", max_length=40)
    option: str = Field(default="", max_length=160)  # delivery option id
    use_wallet: bool = False


class OrderIn(BaseModel):
    items: list[OrderItemIn] = Field(min_length=1, max_length=100)
    payment_method: Literal["online", "cod", "later", "wallet", "whatsapp"] = "whatsapp"  # whatsapp: app versions before the full checkout
    address: DeliveryIn | None = None
    coupon: str = Field(default="", max_length=40)
    option: str = Field(default="", max_length=160)
    total: int | None = None  # the total the customer saw
    use_wallet: bool = False
    wallet_used: int | None = None  # the amount from the wallet the customer saw
    delivery_country: str = Field(default="", max_length=80)
    note: str = Field(default="", max_length=2000)


class PaidIn(BaseModel):
    razorpay_payment_id: str = Field(max_length=80)
    razorpay_signature: str = Field(max_length=200)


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
    goods: int = 0
    discount: int = 0
    coupon_code: str = ""
    shipping: int = 0
    shipping_method: str = ""
    handling: int = 0
    wallet_paid: int = 0
    wallet_returned: bool = False
    address: dict | None = None
    events: list[dict] = []
    pay: dict | None = None  # what the browser needs to open the payment window

    @field_validator("address", "events", mode="before")
    @classmethod
    def _json(cls, v, info):
        return (json.loads(v) if isinstance(v, str) and v else v) or ([] if info.field_name == "events" else None)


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
