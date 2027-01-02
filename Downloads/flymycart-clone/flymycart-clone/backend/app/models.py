"""Database tables (SQLAlchemy 2.0 style)."""
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, LargeBinary, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    phone: Mapped[str] = mapped_column(String(20), default="")
    password_hash: Mapped[str] = mapped_column(String(255))
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    addresses: Mapped[list["Address"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    bookings: Mapped[list["Booking"]] = relationship(back_populates="user")
    orders: Mapped[list["ShopzaOrder"]] = relationship(back_populates="user")


class Address(Base):
    __tablename__ = "addresses"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    label: Mapped[str] = mapped_column(String(60), default="Home")
    full_name: Mapped[str] = mapped_column(String(120))
    phone: Mapped[str] = mapped_column(String(20), default="")
    line1: Mapped[str] = mapped_column(String(255))
    line2: Mapped[str] = mapped_column(String(255), default="")
    city: Mapped[str] = mapped_column(String(80))
    state: Mapped[str] = mapped_column(String(80), default="")
    pincode: Mapped[str] = mapped_column(String(20), default="")
    country: Mapped[str] = mapped_column(String(80), default="India")
    is_default: Mapped[bool] = mapped_column(Boolean, default=False)

    user: Mapped[User] = relationship(back_populates="addresses")


# Booking status flow, in order
BOOKING_STATUSES = [
    "booked",
    "pickup_scheduled",
    "picked_up",
    "in_transit",
    "out_for_delivery",
    "delivered",
]
# Side steps that can happen at any point
BOOKING_SIDE_STATUSES = ["customs_clearance", "on_hold", "cancelled"]


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(primary_key=True)
    awb: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    shipment_type: Mapped[str] = mapped_column(String(20), default="international")  # or domestic
    carrier: Mapped[str] = mapped_column(String(80), default="")
    category: Mapped[str] = mapped_column(String(80), default="")
    origin: Mapped[str] = mapped_column(String(120), default="India")
    destination_country: Mapped[str] = mapped_column(String(80), default="")
    pickup_pincode: Mapped[str] = mapped_column(String(10), default="")
    delivery_pincode: Mapped[str] = mapped_column(String(10), default="")
    weight_kg: Mapped[float] = mapped_column(Float)
    length_cm: Mapped[float | None] = mapped_column(Float, nullable=True)
    width_cm: Mapped[float | None] = mapped_column(Float, nullable=True)
    height_cm: Mapped[float | None] = mapped_column(Float, nullable=True)
    chargeable_weight_kg: Mapped[float] = mapped_column(Float)
    estimated_price: Mapped[int] = mapped_column(Integer, default=0)  # rupees, estimate only
    phone: Mapped[str] = mapped_column(String(20), default="")
    pickup_address: Mapped[str] = mapped_column(Text, default="")
    receiver_name: Mapped[str] = mapped_column(String(120), default="")
    receiver_address: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(30), default="booked")
    insurance: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    payment_status: Mapped[str] = mapped_column(String(20), default="unpaid", server_default="unpaid")
    payment_method: Mapped[str] = mapped_column(String(20), default="cod", server_default="cod")
    coupon_code: Mapped[str] = mapped_column(String(40), default="", server_default="")
    discount: Mapped[int] = mapped_column(Integer, default=0, server_default="0")  # rupees
    # From the booking page. estimated_price is then the total with GST, after the coupon.
    sender_name: Mapped[str] = mapped_column(String(120), default="")
    receiver_phone: Mapped[str] = mapped_column(String(20), default="")
    notes: Mapped[str] = mapped_column(Text, default="")
    quoted_rate: Mapped[int] = mapped_column(Integer, default=0)  # before coupon and GST; 0 on older bookings
    gst_percent: Mapped[float] = mapped_column(Float, default=0)
    gst: Mapped[int] = mapped_column(Integer, default=0)
    wallet_paid: Mapped[int] = mapped_column(Integer, default=0)
    price_was: Mapped[int] = mapped_column(Integer, default=0)  # total before the team changed it; 0 = never changed
    document_name: Mapped[str] = mapped_column(String(160), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship(back_populates="bookings")
    events: Mapped[list["TrackingEvent"]] = relationship(
        back_populates="booking", cascade="all, delete-orphan", order_by="TrackingEvent.id"
    )


class BookingDocument(Base):
    """Identity document of the sender. Encrypted, and only the admin can open it."""
    __tablename__ = "booking_documents"

    booking_id: Mapped[int] = mapped_column(ForeignKey("bookings.id"), primary_key=True)
    data: Mapped[bytes] = mapped_column(LargeBinary)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class TrackingEvent(Base):
    __tablename__ = "tracking_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(ForeignKey("bookings.id"), index=True)
    status: Mapped[str] = mapped_column(String(30))
    description: Mapped[str] = mapped_column(String(255))
    location: Mapped[str] = mapped_column(String(120), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    booking: Mapped[Booking] = relationship(back_populates="events")


class Product(Base):
    __tablename__ = "products"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(160), unique=True)
    brand: Mapped[str] = mapped_column(String(80), default="Kanti Sweets")
    tag: Mapped[str] = mapped_column(String(60), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    price: Mapped[int] = mapped_column(Integer)  # rupees
    mrp: Mapped[int] = mapped_column(Integer, default=0)
    image: Mapped[str] = mapped_column(Text, default="")  # link, or uploaded picture as a data URL
    rating: Mapped[str] = mapped_column(String(30), default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    stock: Mapped[int] = mapped_column(Integer, default=0)
    category: Mapped[str] = mapped_column(String(120), default="")  # name of a "shop_category" row
    unit: Mapped[str] = mapped_column(String(40), default="")  # "500 g", "Set of 2"
    weight_kg: Mapped[float] = mapped_column(Float, default=0)  # 0 = read it from the pack size
    sample: Mapped[bool] = mapped_column(Boolean, default=False)  # added by catalogue.py, with an example price


class ShopzaOrder(Base):
    __tablename__ = "shopza_orders"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    total: Mapped[int] = mapped_column(Integer)  # rupees, computed server-side
    status: Mapped[str] = mapped_column(String(30), default="placed")
    payment_status: Mapped[str] = mapped_column(String(30), default="pending")
    payment_method: Mapped[str] = mapped_column(String(30), default="whatsapp")
    delivery_country: Mapped[str] = mapped_column(String(80), default="")
    note: Mapped[str] = mapped_column(Text, default="")
    goods: Mapped[int] = mapped_column(Integer, default=0)  # price of the products; 0 on orders from before the full checkout
    discount: Mapped[int] = mapped_column(Integer, default=0)
    coupon_code: Mapped[str] = mapped_column(String(40), default="")
    shipping: Mapped[int] = mapped_column(Integer, default=0)
    shipping_method: Mapped[str] = mapped_column(String(160), default="")
    handling: Mapped[int] = mapped_column(Integer, default=0)
    address: Mapped[str] = mapped_column(Text, default="")  # JSON copy, so later changes to the address book do not change the order
    events: Mapped[str] = mapped_column(Text, default="[]")  # JSON: [{status, at}]
    gateway_order: Mapped[str] = mapped_column(String(60), default="", index=True)
    payment_ref: Mapped[str] = mapped_column(String(80), default="")
    wallet_paid: Mapped[int] = mapped_column(Integer, default=0)  # part of the total
    wallet_returned: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship(back_populates="orders")
    items: Mapped[list["ShopzaOrderItem"]] = relationship(
        back_populates="order", cascade="all, delete-orphan"
    )


class ShopzaOrderItem(Base):
    __tablename__ = "shopza_order_items"

    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("shopza_orders.id"), index=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    product_name: Mapped[str] = mapped_column(String(160))  # snapshot at order time
    unit_price: Mapped[int] = mapped_column(Integer)
    quantity: Mapped[int] = mapped_column(Integer)

    order: Mapped[ShopzaOrder] = relationship(back_populates="items")


class Offer(Base):
    __tablename__ = "offers"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text, default="")
    discount_percent: Mapped[int] = mapped_column(Integer)
    valid_from: Mapped[str] = mapped_column(String(10), default="")  # YYYY-MM-DD
    valid_to: Mapped[str] = mapped_column(String(10), default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    image_url: Mapped[str] = mapped_column(Text, default="")


class VendorApplication(Base):
    __tablename__ = "vendor_applications"

    id: Mapped[int] = mapped_column(primary_key=True)
    business_name: Mapped[str] = mapped_column(String(160))
    contact_name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255))
    phone: Mapped[str] = mapped_column(String(20), default="")
    city: Mapped[str] = mapped_column(String(80), default="")
    message: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(30), default="pending")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Enquiry(Base):
    __tablename__ = "enquiries"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(255), default="")
    phone: Mapped[str] = mapped_column(String(20), default="")
    subject: Mapped[str] = mapped_column(String(160), default="")
    message: Mapped[str] = mapped_column(Text)
    handled: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


SEO_CATEGORIES = ["Services", "Guides", "Blog", "Destinations", "Landing Pages", "Legal & Info"]


class SeoPage(Base):
    __tablename__ = "seo_pages"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    category: Mapped[str] = mapped_column(String(60), default="Services")
    content_type: Mapped[str] = mapped_column(String(20), default="markdown")  # markdown | html | text
    content: Mapped[str] = mapped_column(Text, default="")
    seo_title: Mapped[str] = mapped_column(Text, default="")
    meta_description: Mapped[str] = mapped_column(Text, default="")
    meta_keywords: Mapped[str] = mapped_column(Text, default="")
    canonical_url: Mapped[str] = mapped_column(Text, default="")
    robots: Mapped[str] = mapped_column(String(60), default="index, follow")
    priority: Mapped[float] = mapped_column(Float, default=0.8)
    change_frequency: Mapped[str] = mapped_column(String(20), default="weekly")
    featured_image_url: Mapped[str] = mapped_column(Text, default="")
    image_alt: Mapped[str] = mapped_column(Text, default="")
    og_title: Mapped[str] = mapped_column(Text, default="")
    og_description: Mapped[str] = mapped_column(Text, default="")
    og_image: Mapped[str] = mapped_column(Text, default="")
    twitter_title: Mapped[str] = mapped_column(Text, default="")
    twitter_description: Mapped[str] = mapped_column(Text, default="")
    twitter_image: Mapped[str] = mapped_column(Text, default="")
    ai_summary: Mapped[str] = mapped_column(Text, default="")
    json_ld: Mapped[str] = mapped_column(Text, default="")
    custom_css: Mapped[str] = mapped_column(Text, default="")
    custom_js: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(20), default="draft")  # draft | published
    show_in_social: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class Setting(Base):
    """Small key/value store for things the admin edits (rates, password, payment keys)."""
    __tablename__ = "settings"

    key: Mapped[str] = mapped_column(String(60), primary_key=True)
    value: Mapped[str] = mapped_column(Text, default="")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class QuoteRequest(Base):
    """One row per price check, so the team can follow up."""
    __tablename__ = "quote_requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    name: Mapped[str] = mapped_column(String(120), default="Guest User")
    phone: Mapped[str] = mapped_column(String(20), default="", index=True)
    shipment_type: Mapped[str] = mapped_column(String(20), default="international")
    destination: Mapped[str] = mapped_column(String(120), default="")
    category: Mapped[str] = mapped_column(String(80), default="")
    weight_kg: Mapped[float] = mapped_column(Float, default=0)
    quotes: Mapped[str] = mapped_column(Text, default="[]")  # JSON list shown to the customer
    status: Mapped[str] = mapped_column(String(20), default="completed")  # completed | selected
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Coupon(Base):
    __tablename__ = "coupons"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str] = mapped_column(Text, default="")
    discount_type: Mapped[str] = mapped_column(String(10), default="percent")  # percent | fixed
    discount_value: Mapped[int] = mapped_column(Integer, default=0)
    min_order: Mapped[int] = mapped_column(Integer, default=0)
    max_discount: Mapped[int] = mapped_column(Integer, default=0)  # 0 = no cap
    usage_limit: Mapped[int] = mapped_column(Integer, default=0)  # 0 = no limit
    used_count: Mapped[int] = mapped_column(Integer, default=0)
    valid_from: Mapped[str] = mapped_column(String(10), default="")
    valid_to: Mapped[str] = mapped_column(String(10), default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class WalletTransaction(Base):
    """Wallet ledger. A balance is the sum of its rows, so it always has a history."""
    __tablename__ = "wallet_transactions"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    amount: Mapped[int] = mapped_column(Integer)  # rupees, negative = deducted
    note: Mapped[str] = mapped_column(String(255), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Payment(Base):
    """Money received or refunded for a booking."""
    __tablename__ = "payments"

    id: Mapped[int] = mapped_column(primary_key=True)
    awb: Mapped[str] = mapped_column(String(32), index=True)
    type: Mapped[str] = mapped_column(String(20), default="payment")  # payment | refund
    amount: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20), default="captured")
    method: Mapped[str] = mapped_column(String(20), default="")
    reference: Mapped[str] = mapped_column(String(80), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AdminRow(Base):
    """One editable record: a rate, zone, pincode range, review, banner and so on.

    The full record is JSON in `data`. The other columns are copies used for lookups.
    See rows.py for what each kind holds.
    """
    __tablename__ = "admin_rows"

    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(30), index=True)
    k1: Mapped[str] = mapped_column(String(120), default="", index=True)  # country, zone or area
    k2: Mapped[str] = mapped_column(String(120), default="")  # carrier
    k3: Mapped[str] = mapped_column(String(120), default="")  # service
    lo: Mapped[float] = mapped_column(Float, default=0)
    hi: Mapped[float] = mapped_column(Float, default=0)
    amount: Mapped[float] = mapped_column(Float, default=0)
    position: Mapped[int] = mapped_column(Integer, default=0)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    data: Mapped[str] = mapped_column(Text, default="{}")


class Vendor(Base):
    """A customer account that books at a discount."""
    __tablename__ = "vendors"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)
    code: Mapped[str] = mapped_column(String(20), unique=True)
    company: Mapped[str] = mapped_column(String(160), default="")
    notes: Mapped[str] = mapped_column(Text, default="")
    discount: Mapped[float] = mapped_column(Float, default=0)  # percent
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship()


class ReservedTracking(Base):
    """Tracking IDs printed ahead of time and attached to a booking later."""
    __tablename__ = "reserved_tracking"

    id: Mapped[int] = mapped_column(primary_key=True)
    awb: Mapped[str] = mapped_column(String(32), unique=True)
    status: Mapped[str] = mapped_column(String(20), default="reserved")  # reserved | used | cancelled
    booking_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
