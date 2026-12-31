"""Idempotent seed data: Shopza products + offers from the frontend/saves,
plus an optional admin user from ADMIN_EMAIL / ADMIN_PASSWORD env vars."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import ADMIN_EMAIL, ADMIN_PASSWORD
from .models import Offer, Product, User
from .security import hash_password

# Real products/prices from the uploaded Shopza save (same as src/data.js)
PRODUCTS = [
    dict(name="Kaju Katli", tag="Signature", price=127, mrp=134, rating="5.0 (120)",
         image="/images/kaju-katli.webp",
         description="Signature cashew sweet with a smooth, luxurious finish."),
    dict(name="Motichoor Laddu", tag="Festive pick", price=4500, mrp=5000, rating="",
         image="/images/sweets-box.webp",
         description="Soft saffron-infused pearls, delicately crafted in pure ghee."),
    dict(name="Mysore Pak", tag="Traditional", price=150, mrp=200, rating="4.5 (50)",
         image="/images/festive.webp",
         description="Rich golden fudge with a buttery texture and traditional flavour."),
    dict(name="Ghee Laddu", tag="Classic", price=78, mrp=82, rating="4.5 (120)",
         image="/images/ghee-laddu.webp",
         description="Traditional Ghee Ladoo from Kanti Sweets, with a rich ghee flavour and delightful sweetness."),
]

OFFERS = [
    dict(code="XMAS15", title="Christmas Special", discount_percent=15,
         description="Get 15% off your courier booking and enjoy complimentary pickup and professional packing",
         valid_from="2026-12-01", valid_to="2026-12-31",
         image_url="/offers/christmas-special.svg"),
]


def seed_all(db: Session) -> None:
    for data in PRODUCTS:
        if not db.scalar(select(Product).where(Product.name == data["name"])):
            db.add(Product(brand="Kanti Sweets", **data))
    for data in OFFERS:
        existing = db.scalar(select(Offer).where(Offer.code == data["code"]))
        if existing is None:
            db.add(Offer(**data))
        elif not (existing.image_url or "").strip():
            # Backfill default banner only when admin has not set an image.
            existing.image_url = data.get("image_url", "")
    # Admin only if both env vars are set — never hardcode a password.
    if ADMIN_EMAIL and ADMIN_PASSWORD:
        admin = db.scalar(select(User).where(User.email == ADMIN_EMAIL))
        if admin is None:
            db.add(User(name="Admin", email=ADMIN_EMAIL,
                        password_hash=hash_password(ADMIN_PASSWORD), is_admin=True))
        elif not admin.is_admin:
            admin.is_admin = True
    db.commit()
