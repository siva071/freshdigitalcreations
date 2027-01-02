"""What the AI agent knows about the company: the same content the admin panel puts on the website.

Everything is read from the database for each question, so a change in the admin panel is used at once.
"""
import html
import json
import re
from datetime import date

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from .config import SITE_URL
from .models import AdminRow, Offer, Product, SeoPage
from .rates import load_table
from .rows import country_key
from .site import rename, saved, site

# The website shows these until the same list is saved in the admin panel (keep in step with src/data.js)
DEFAULT_BRANCHES = [
    {"name": "Kammanahalli - Bengaluru", "address": "Basement, 28, RHB Pearl, 5th D Main Rd, HRBR Layout 2nd Block, HRBR Layout, Kalyan Nagar, Bengaluru, Karnataka 560043"},
    {"name": "Kalyan Nagar - Bengaluru", "address": "No. 405, Sri Ranga 6th A Main, 4th D Cross Rd, HRBR Layout 2nd Block, Kalyan Nagar, Bengaluru, Karnataka 560043"},
    {"name": "Banaswadi - Bengaluru", "address": "Shop 5, Building 16, 9th A Main Rd, HRBR Layout 1st Block, Balaji Layout, HRBR Layout, Banaswadi, Bengaluru, Karnataka 560043"},
    {"name": "Hebbal - Bengaluru", "address": "2rd Floor, No - 4/1, 5th A Main Rd, adjacent to Bangalore Baptist Hospital, Vinayakanagar, Hebbal, Bengaluru, Karnataka 560032"},
    {"name": "RT Nagar - Bengaluru", "address": "3rd Floor, Skanda Arcade, 19/4, Dinnur Main Rd, Ex Servicemen Colony, Dinnur, RT Nagar, Bengaluru, Karnataka 560032"},
    {"name": "Ganganagar - Bengaluru", "address": "4th Floor, No.62/1, 1st Cross, 2nd Main Rd, Ganganagar, Bengaluru, Karnataka 560032"},
    {"name": "Indiranagar - Bengaluru", "address": "463, 9th main road, hal 2nd stage, indiranagar, bengaluru, karnataka 560038"},
]
DEFAULT_FAQS = [
    {"question": "Can I send homemade snacks, sweets, and pickles internationally?",
     "answer": "Yes. We ship homemade food, sweets, snacks, spices and pickles abroad. We vacuum pack the food and prepare the export declaration. Tell us the destination first, because some countries restrict meat, dairy and seeds."},
    {"question": "How does volumetric weight work?",
     "answer": "Carriers bill the higher of actual weight and dimensional weight. Dimensional weight is length times width times height in cm, divided by 5000. The minimum billed weight is 0.5 kg. A smaller box lowers the dimensional weight."},
    {"question": "Is doorstep pickup free, and where is it available?",
     "answer": "Pickup is free in Bengaluru, where we have branches. Outside Bengaluru, send us your pincode on WhatsApp and we confirm the pickup slot and price. We re-weigh the parcel at pickup."},
    {"question": "Can I ship prescription medicines abroad for family or students?",
     "answer": "Yes, for many destinations. Keep the prescription and the purchase invoice ready. We check the medicine name against destination rules before pickup."},
    {"question": "How do I track my shipment once it has departed?",
     "answer": "Enter your AWB number on the track page. You can also message us on WhatsApp on the number at the top of this site."},
    {"question": "Are there charges beyond the quote?",
     "answer": "The quote shows the carrier price for your chargeable weight. ShopGlobe adds no product commission. Customs duty at the destination is extra when the destination charges it."},
]
COMMON = {"the", "and", "for", "can", "how", "you", "your", "with", "from", "what", "are", "does", "send", "courier", "parcel", "have", "any", "about", "please", "tell"}


def _link(path: str) -> str:
    return SITE_URL + path


def _words(text: str) -> set[str]:
    words = {w for w in re.findall(r"[a-z0-9]+", text.lower()) if len(w) > 2}
    return {w[:-1] if len(w) > 4 and w.endswith("s") else w for w in words - COMMON}


def _rows(db: Session, kind: str, default: list | None = None) -> list[dict]:
    """The admin's list. Like the website: rows switched off are hidden, and the default is used only when no list was saved."""
    found = db.execute(select(AdminRow.data, AdminRow.active).where(AdminRow.kind == kind).order_by(AdminRow.position, AdminRow.id)).all()
    return [json.loads(d) for d, on in found if on] if found else (default or [])


def _plain(text: str) -> str:
    text = re.sub(r"(?is)<(style|script)\b.*?</\1>", " ", text)
    text = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", re.sub(r"<[^>]+>", " ", text))
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"[#*_`>|]+", " ", text))).strip()


def _passage(text: str, words: set[str], size: int = 1200) -> str:
    """The part of a long page with the most of the question's words."""
    if len(text) <= size:
        return text
    low = text.lower()
    start = max(range(0, len(text) - size // 2, size // 2), key=lambda i: sum(w in low[i:i + size] for w in words))
    return text[start:start + size]


def questions(db: Session, words: set[str]):
    faqs = _rows(db, "faq", DEFAULT_FAQS)
    best = sorted(faqs, key=lambda f: -len(words & _words(f"{f['question']} {f['answer']}")))
    return [{"question": f["question"], "answer": f["answer"]} for f in best[:6]]


def pages(db: Session, words: set[str]):
    """Published pages of the SEO section."""
    if not words:
        return []
    fields = (SeoPage.title, SeoPage.meta_keywords, SeoPage.meta_description, SeoPage.ai_summary, SeoPage.content)
    found = db.execute(select(SeoPage.id, SeoPage.title, SeoPage.meta_keywords, SeoPage.meta_description).where(
        SeoPage.status == "published", or_(*(f.ilike(f"%{w}%") for w in sorted(words)[:8] for f in fields))
    ).order_by(SeoPage.updated_at.desc()).limit(200)).all()
    def score(p):
        return 3 * len(words & _words(p.title)) + len(words & _words(f"{p.meta_keywords} {p.meta_description}"))
    out = []
    for hit in sorted(found, key=score, reverse=True)[:3]:
        p = db.get(SeoPage, hit.id)
        out.append({"title": p.title, "summary": p.ai_summary or p.meta_description, "text": _passage(_plain(p.content), words),
                    "link": _link(f"/seo/{p.slug}")})
    return out


def branches(db: Session, words: set[str]):
    s = site(db)
    return [{"name": b["name"], "address": b["address"], "phone": b.get("phone") or s["phone"], "email": b.get("email") or s["email"]}
            for b in _rows(db, "branch", DEFAULT_BRANCHES)]


def offers(db: Session, words: set[str]):
    today = date.today().isoformat()
    return [{"code": o.code, "title": o.title, "description": o.description, "discount_percent": o.discount_percent,
             "valid_from": o.valid_from, "valid_to": o.valid_to, "link": _link("/offers")}
            for o in db.scalars(select(Offer).where(Offer.is_active).order_by(Offer.id)) if not o.valid_to or o.valid_to >= today][:20]


def products(db: Session, words: set[str]):
    where = [or_(*(f.ilike(f"%{w}%") for w in sorted(words)[:8] for f in (Product.name, Product.brand, Product.category, Product.description)))] if words else []
    rows = db.execute(select(Product.id, Product.name, Product.brand, Product.category, Product.price, Product.unit, Product.stock)
                      .where(Product.is_active, *where).limit(200)).all()
    rows.sort(key=lambda p: -len(words & _words(f"{p.name} {p.brand} {p.category}")))
    return [{**{k: v for k, v in p._mapping.items() if k not in ("id", "stock")}, "in_stock": (p.stock or 0) > 0, "link": _link(f"/shopza/p/{p.id}-{re.sub(r'[^a-z0-9]+', '-', p.name.lower()).strip('-')}")} for p in rows[:8]]


def services(db: Session, words: set[str]):
    s = site(db)
    about = {"about": s["about_text"], "points": s["hero_points"], "countries_in_quote_form": countries(db)}
    return [about, *({"title": r["title"], "text": r.get("text", ""), "link": _link(r["link"]) if r.get("link", "").startswith("/") else r.get("link", "")}
                     for r in _rows(db, "service"))]


def countries(db: Session) -> list[str]:
    zones = db.execute(select(AdminRow.data, AdminRow.active).where(AdminRow.kind == "zone")).all()
    off = {country_key(json.loads(d)["country"]) for d, on in zones if not on}
    names = {country_key(n): n for n in [*(json.loads(d)["country"] for d, on in zones if on), *load_table(db)["countries"]]}
    return sorted(n for k, n in names.items() if k not in off)


def policies(db: Session, words: set[str]):
    own = saved(db, "pages") or {}
    return [{"title": key, "text": _passage(_plain((own.get(key) or {}).get("text") or ""), words, 2500) or "Read it on the page.", "link": _link(f"/{key}")}
            for key in ("terms", "privacy")]


TOPICS = {"questions": questions, "pages": pages, "services": services, "branches": branches, "offers": offers, "products": products, "policies": policies}


def website_info(db: Session, topic: str, query: str = ""):
    """One topic, plus the published pages that fit the question."""
    words, out = _words(query), {}
    if topic in TOPICS:
        out[topic] = TOPICS[topic](db, words)
    if topic != "pages":
        out["pages"] = pages(db, words)
    names = site(db)
    return json.loads(rename(json.dumps(out, ensure_ascii=False), names))


# Pages of the website (src/main.jsx). An answer may only link to these, a published page or a product on sale.
PATHS = {"", "/shipping_rate", "/domestic-quote", "/shopza", "/offers", "/social", "/track", "/signin", "/signup", "/vendor", "/profile", "/terms", "/privacy", "/blog", "/seo"}


def real_links(db: Session, text: str) -> str:
    """Removes links to pages of our website that do not exist. The AI sometimes invents one."""
    def check(m: re.Match) -> str:
        path = re.split(r"[?#]", m[1])[0].rstrip("/")
        if path in PATHS:
            return m[0]
        if path.startswith("/seo/") and db.scalar(select(SeoPage.id).where(SeoPage.slug == path[5:], SeoPage.status == "published")):
            return m[0]
        product = re.match(r"/shopza/p/(\d{1,9})(-|$)", path)
        return m[0] if product and db.scalar(select(Product.id).where(Product.id == int(product[1]), Product.is_active)) else ""
    return re.sub(re.escape(SITE_URL) + r"((?:/[^\s<>\"')]*[^\s<>\"').,;:!?])?)", check, text).strip()
