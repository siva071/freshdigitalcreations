"""Website text and settings the admin can change: name, contact details, home page text, slider."""
import json
import re

from sqlalchemy.orm import Session

from .models import Setting

OLD_NAMES = ("FlyMyCart", "Fly My Cart International Courier", "Fly My Cart Courier", "Fly My Cart")
DEFAULT_NAME = "Globe Courier"
OLD_SHOPS = ("Shopza",)
DEFAULT_SHOP = "ShopGlobe"

SITE_DEFAULTS = {
    "name": DEFAULT_NAME, "shop_name": DEFAULT_SHOP, "logo": "", "legal_name": "",
    "phone": "+91 99457 86417", "whatsapp": "919945786417", "email": "support@flymycart.com",
    "instagram": "", "facebook": "",
    "strip": "Demo site - features and rates are not live", "strip_on": True,
    "topline": "International and domestic courier\nBranches in Bengaluru",
    "hero_badge": "International and domestic courier", "hero_title": "Courier at a", "hero_accent": "low rate",
    "hero_text": "We send documents and parcels from India to addresses abroad.",
    "hero_points": "Doorstep pickup in Bengaluru\nRate quote online\nFour carriers to compare",
    "hero_button": "Get a shipping rate", "hero_image": "/images/fedex-plane.webp",
    "about_title": "A Bengaluru courier team for parcels going abroad",
    "about_text": "You can drop a parcel at a branch. Our team can also collect it from your door in Bengaluru.\n\n"
                  "We book your shipment with DHL, FedEx, UPS or Aramex. The rate page shows the price from each carrier for your weight. "
                  "You pick the carrier. We pack the parcel, prepare the invoice and the airway bill, and share the tracking number with you.",
    "about_image": "/images/team.webp",
    "shop_address": "Basement, 28, RHB Pearl, 5th D Main Rd, HRBR Layout 2nd Block, Kalyan Nagar, Bengaluru, Karnataka 560043",
    "color_dark": "#07122e", "color_main": "#1257d6", "color_accent": "#ffbf1f",
    "color_bg": "#ffffff", "color_soft": "#f8fafc", "color_card": "#ffffff", "color_line": "#e2e8f0", "color_text": "#475569",
    "color_header": "#ffffff", "color_top_text": "#ffffff", "color_hero_text": "#ffffff", "color_foot_text": "#e2e8f0", "color_btn_text": "#ffffff",
    "color_wa": "#16a34a", "color_strip": "#fbbf24", "color_strip_text": "#07122e",
    # Empty: the same as the dark colour
    "color_head": "", "color_top": "", "color_header_text": "", "color_hero": "", "color_foot": "", "color_accent_text": "",
    "footer_text": "We book courier shipments from Bengaluru on DHL, FedEx, UPS and Aramex.",
}
SLIDER_DEFAULTS = {"show": True, "auto": True, "dots": True, "heading": "", "seconds": 3}


def _load(db: Session, key: str, defaults: dict) -> dict:
    row = db.get(Setting, key)
    return {**defaults, **(json.loads(row.value) if row else {})}


def site(db: Session) -> dict:
    return _load(db, "site", SITE_DEFAULTS)


def slider(db: Session) -> dict:
    return _load(db, "slider", SLIDER_DEFAULTS)


def saved(db: Session, key: str):
    """Home page sections and page texts: the website has its own defaults for these."""
    row = db.get(Setting, key)
    return json.loads(row.value) if row else None


def rename(text: str, s: dict) -> str:
    """Show the current company and shop names in text written under older ones. Web and email addresses are lower case, so they stay."""
    new = {**dict.fromkeys((*OLD_NAMES, DEFAULT_NAME), s["name"]), **dict.fromkeys((*OLD_SHOPS, DEFAULT_SHOP), s["shop_name"]), s["name"]: s["name"], s["shop_name"]: s["shop_name"]}
    return re.sub("|".join(re.escape(n) for n in sorted(new, key=len, reverse=True)), lambda m: new[m[0]], text)
