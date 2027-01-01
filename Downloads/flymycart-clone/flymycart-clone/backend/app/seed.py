"""First data for a new database: example products, offer and pages,
plus an optional admin user from ADMIN_EMAIL / ADMIN_PASSWORD env vars."""
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from .catalogue import CATEGORIES, SAMPLES
from .config import ADMIN_EMAIL, ADMIN_PASSWORD
from .models import Offer, Product, SeoPage, Setting, User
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


SEO_PAGES = [
    dict(
        title="Courier from Bangalore to USA",
        slug="courier-from-bangalore-to-usa",
        category="Destinations",
        content_type="markdown",
        seo_title="Courier from Bangalore to USA | Rates and transit time | Globe Courier",
        meta_description="Send a parcel from Bangalore to the USA with doorstep pickup. Compare DHL, FedEx, UPS and Aramex prices by weight. Track by AWB number.",
        meta_keywords="courier bangalore to usa, parcel to usa, international courier bangalore",
        status="published", show_in_social=True, priority=0.9,
        content="""Globe Courier collects your parcel in Bangalore and books it with DHL, FedEx, UPS or Aramex. You compare the price from each carrier before you pay.

## What people send
Families send homemade food, sweets, clothes and documents. Students send luggage and transcripts. Keep food sealed and labelled. Declare each item on the invoice.

## How booking works
- Enter the destination and weight on the rate page.
- Pick a carrier and book pickup.
- We re-weigh the parcel in front of you.
- We prepare the invoice and airway bill.
- You track the parcel by AWB number until delivery.

## Documents you need
Keep a government ID ready. The receiver name, address and phone number in the USA must be correct. Customs can ask the receiver to confirm details.

## Price and transit time
Price depends on chargeable weight and carrier speed. Transit is usually 3 to 5 working days after dispatch. Customs can add time.
""",
    ),
    dict(
        title="Medicine courier from Bangalore",
        slug="medicine-courier-from-bangalore",
        category="Services",
        content_type="markdown",
        seo_title="Medicine courier from Bangalore | Send medicines abroad | Globe Courier",
        meta_description="Send prescription medicines from Bangalore to family abroad. Keep the prescription and original strips ready. We check the papers before pickup.",
        meta_keywords="medicine courier bangalore, send medicines abroad, prescription medicine courier",
        status="published", show_in_social=True, priority=0.9,
        content="""You can send prescription medicines abroad for family or students. Rules change by country, so ask us before you book.

## Papers to keep ready
- Doctor prescription with the patient name.
- Medicines in original strips or bottles.
- Purchase bill from the pharmacy.
- Receiver name, address and phone number.

## What we check
We check the prescription against the medicines in the box. We list each medicine on the invoice. Customs in the destination country can open the parcel and check the papers.

## What not to send
Do not send loose tablets without strips. Do not send medicines that the destination country bans. Ask us first if you are not sure.
""",
    ),
    dict(
        title="Courier from Hyderabad to Canada",
        slug="courier-from-hyderabad-to-canada",
        category="Destinations",
        content_type="markdown",
        seo_title="Courier from Hyderabad to Canada | Rates and transit time | Globe Courier",
        meta_description="Send a parcel from Hyderabad to Canada. Compare carrier prices by weight, book pickup, and track your parcel by AWB number until delivery.",
        meta_keywords="courier hyderabad to canada, parcel to canada, international courier hyderabad",
        status="published", show_in_social=False, priority=0.8,
        content="""Globe Courier books parcels from Hyderabad to Canada with established international carriers. You see the price by weight before you book.

## What people send
Students send clothes, food and documents. Families send sweets, pickles and gifts. Canada checks food items closely. Declare every food item on the invoice.

## How booking works
- Enter Canada and the weight on the rate page.
- Pick a carrier.
- Book pickup and keep your ID ready.
- We prepare the invoice and airway bill.
- Track the parcel by AWB number.

## Customs in Canada
Customs can charge duty and tax on the declared value. Write a realistic value for each item. The carrier contacts the receiver if payment is due.
""",
    ),
]


def seed_samples(db: Session) -> None:
    """Example products, offer and pages for a new, empty database."""
    db.add_all([Product(brand="Kanti Sweets", **d) for d in PRODUCTS] + [Offer(**d) for d in OFFERS] + [SeoPage(**d) for d in SEO_PAGES])


def seed_admin(db: Session) -> None:
    # Admin only if both env vars are set — never hardcode a password.
    if not (ADMIN_EMAIL and ADMIN_PASSWORD):
        return
    admin = db.scalar(select(User).where(User.email == ADMIN_EMAIL))
    if admin is None:
        db.add(User(name="Admin", email=ADMIN_EMAIL, password_hash=hash_password(ADMIN_PASSWORD), is_admin=True))
    elif not admin.is_admin:
        admin.is_admin = True


def seed_shop(db: Session) -> None:
    """Sample products, once. Deleting them later is final."""
    if db.get(Setting, "shop_samples"):
        return
    db.flush()
    have = {n.lower() for n in db.scalars(select(Product.name))}
    db.execute(update(Product).where(Product.brand == "Kanti Sweets", Product.category == "").values(category=CATEGORIES[0][0]))
    db.add_all(Product(**p) for p in SAMPLES if p["name"].lower() not in have)
    db.add(Setting(key="shop_samples", value="added"))
