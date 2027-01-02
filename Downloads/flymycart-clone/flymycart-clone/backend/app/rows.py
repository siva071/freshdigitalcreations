"""What each kind of AdminRow holds, and how it is checked before saving."""
import json
import re
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, Field

from .models import AdminRow


def _link(v: str) -> str:
    v = v.strip()
    if v and not re.match(r"^(/(?!/)|https?://|tel:|mailto:)", v, re.I):
        raise ValueError("Use a link that starts with / or https://")
    return v


def _image(v: str) -> str:
    v = v.strip()
    if v and not re.match(r"^(/(?!/)|https?://|data:image/(png|jpe?g|webp|gif);)", v, re.I):
        raise ValueError("Use a picture link that starts with / or https://, or upload a picture")
    return v


Name = Annotated[str, Field(min_length=1, max_length=120)]
Short = Annotated[str, Field(max_length=120)]
Long = Annotated[str, Field(max_length=5000)]
Link = Annotated[str, Field(max_length=2000), AfterValidator(_link)]
Image = Annotated[str, Field(max_length=3_000_000), AfterValidator(_image)]
Money = Annotated[float, Field(gt=0, le=10_000_000)]
Kg = Annotated[float, Field(gt=0, le=10_000)]


class Row(BaseModel):
    model_config = {"str_strip_whitespace": True}
    active: bool = True


class CountryRate(Row):
    country: Name
    weight: Kg
    price: Money
    old_price: float = Field(default=0, ge=0, le=10_000_000)


class IntlRate(Row):
    carrier: Name
    country: Name
    service: Short = ""
    weight_min: float = Field(default=0, ge=0, le=10_000)
    weight_max: Kg
    price: Money
    transit: Short = ""


class Zone(Row):
    country: Name
    zone: Annotated[str, Field(min_length=1, max_length=20)]
    order: int = Field(default=0, ge=0, le=100_000)  # place in the website country list


class ZoneRate(Row):
    zone: Annotated[str, Field(min_length=1, max_length=20)]
    carrier: Name
    service: Short = ""
    weight: Kg
    price: Money
    transit: Short = ""


class DomesticCarrier(Row):
    name: Name
    code: Short = ""
    logo: Image = ""
    services: Long = ""


class DomesticRate(Row):
    carrier: Name
    service: Short = "Standard Delivery"
    from_area: Name
    to_area: Name
    zone: Short = ""
    weight_min: float = Field(default=0, ge=0, le=10_000)
    weight_max: Kg
    base_rate: Money
    rate_type: Literal["per_kg", "flat"] = "per_kg"
    eta_min: int = Field(default=1, ge=0, le=90)
    eta_max: int = Field(default=5, ge=0, le=90)
    gst: float | None = Field(default=None, ge=0, le=100)  # empty = use Domestic Settings
    fuel: float | None = Field(default=None, ge=0, le=500)
    divisor: float | None = Field(default=None, ge=0, le=100_000)


class Pincode(Row):
    start: int = Field(ge=100_000, le=999_999)
    end: int = Field(ge=100_000, le=999_999)
    state: Name  # "Delhi - Metro/Tier1": the part after the last " - " is the area
    city: Short = ""


class Video(Row):
    title: Name
    description: Long = ""
    url: Link = ""
    image: Image = ""


class Review(Row):
    name: Name
    rating: int = Field(default=5, ge=1, le=5)
    text: Annotated[str, Field(min_length=1, max_length=5000)]


class Testimonial(Row):
    name: Name
    position: Short = ""
    company: Short = ""
    text: Annotated[str, Field(min_length=1, max_length=5000)]
    photo: Image = ""


class Banner(Row):
    title: Name
    image: Annotated[str, Field(min_length=1, max_length=3_000_000), AfterValidator(_image)]
    link: Link = ""
    order: int = Field(default=0, ge=0, le=100_000)


class Slide(Row):
    title: Short = ""
    style: Literal["image", "logo"] = "image"  # a full picture, or a logo on a colour
    image: Annotated[str, Field(min_length=1, max_length=3_000_000), AfterValidator(_image)]
    color: Annotated[str, Field(pattern=r"^#[0-9a-fA-F]{6}$")] = "#07122e"
    link: Link = ""


class Branch(Row):
    name: Name
    address: Annotated[str, Field(min_length=5, max_length=1000)]
    phone: Short = ""
    phone2: Short = ""
    email: Short = ""
    lat: float | None = Field(default=None, ge=-90, le=90)
    lng: float | None = Field(default=None, ge=-180, le=180)


class Contact(Row):
    label: Name  # country
    value: Annotated[str, Field(pattern=r"^\+?[0-9 ()-]{6,25}$")]


class Faq(Row):
    question: Annotated[str, Field(min_length=1, max_length=300)]
    answer: Annotated[str, Field(min_length=1, max_length=5000)]


Icon = Annotated[str, Field(pattern=r"^[a-z]{1,20}$")]
Colour = Annotated[str, Field(pattern=r"^#[0-9a-fA-F]{6}$")]


ColourOrEmpty = Annotated[str, Field(pattern=r"^(#[0-9a-fA-F]{6})?$")]


class Service(Row):
    title: Name
    text: Long = ""
    tags: Annotated[str, Field(max_length=300)] = ""  # carrier or shop names, separated by commas
    link: Link = ""
    icon: Icon = "box"
    color: Colour = "#1257d6"


class Point(Row):
    title: Name
    text: Annotated[str, Field(max_length=300)] = ""
    icon: Icon = "shield"
    color: Colour = "#1257d6"


class CarrierInfo(Row):
    name: Name
    desc: Annotated[str, Field(max_length=300)] = ""
    transit: Short = ""
    pickup: Short = ""
    tracking: Short = ""
    coverage: Short = ""
    badge: Short = ""
    color: Colour = "#1257d6"


class ShopCategory(Row):
    name: Name
    image: Image = ""
    color: Colour = "#fff1d6"


class ShopBanner(Row):
    title: Name
    text: Annotated[str, Field(max_length=300)] = ""
    button: Short = "Shop now"
    link: Link = "/shopza"
    image: Image = ""
    color: Colour = "#07122e"


class MenuLink(Row):
    label: Name
    link: Annotated[str, Field(min_length=1, max_length=2000), AfterValidator(_link)]
    place: Literal["top", "links", "services"] = "top"


class Stat(Row):
    value: Annotated[str, Field(min_length=1, max_length=20)]
    label: Name
    note: Short = ""


def area_of(text: str) -> str:
    """'Delhi - Metro/Tier1' -> 'metro/tier1'; a pincode range stays a range."""
    text = text.strip()
    if re.fullmatch(r"\d{6}(\s*-\s*\d{6})?", text):
        return re.sub(r"\s", "", text)
    return text.split(" - ")[-1].strip().lower()


SHORT_NAMES = {"usa": "united states", "us": "united states", "america": "united states", "uk": "united kingdom", "england": "united kingdom",
               "uae": "united arab emirates", "dubai": "united arab emirates"}


def low(v: str) -> str:
    return v.strip().lower()


def country_key(v: str) -> str:
    """USA and United States are the same place."""
    return SHORT_NAMES.get(low(v), low(v))


# kind: (model, lookup columns, name of the price field)
KINDS = {
    "country_rate": (CountryRate, lambda d: {"k1": country_key(d["country"]), "hi": d["weight"]}, "price"),
    "intl_rate": (IntlRate, lambda d: {"k1": country_key(d["country"]), "k2": d["carrier"], "k3": d["service"], "lo": d["weight_min"], "hi": d["weight_max"]}, "price"),
    "zone": (Zone, lambda d: {"k1": country_key(d["country"]), "k2": low(d["zone"])}, None),
    "zone_rate": (ZoneRate, lambda d: {"k1": low(d["zone"]), "k2": d["carrier"], "k3": d["service"], "hi": d["weight"]}, "price"),
    "domestic_carrier": (DomesticCarrier, lambda d: {"k1": low(d["name"])}, None),
    "domestic_rate": (DomesticRate, lambda d: {"k1": area_of(d["from_area"]), "k2": d["carrier"], "k3": d["service"], "lo": d["weight_min"], "hi": d["weight_max"]}, "base_rate"),
    "pincode": (Pincode, lambda d: {"k1": area_of(d["state"]), "lo": d["start"], "hi": d["end"]}, None),
    "video": (Video, lambda d: {}, None),
    "review": (Review, lambda d: {}, None),
    "testimonial": (Testimonial, lambda d: {}, None),
    "banner": (Banner, lambda d: {}, None),
    "slide": (Slide, lambda d: {}, None),
    "branch": (Branch, lambda d: {}, None),
    "contact": (Contact, lambda d: {}, None),
    "faq": (Faq, lambda d: {}, None),
    "stat": (Stat, lambda d: {}, None),
    "service": (Service, lambda d: {}, None),
    "trust": (Point, lambda d: {}, None),
    "feature": (Point, lambda d: {}, None),
    "step": (Point, lambda d: {}, None),
    "carrier_info": (CarrierInfo, lambda d: {}, None),
    "shop_category": (ShopCategory, lambda d: {"k1": low(d["name"])}, None),
    "shop_banner": (ShopBanner, lambda d: {}, None),
    "menu": (MenuLink, lambda d: {"k1": d["place"]}, None),
}
# Shown on the public website
SITE_KINDS = ["country_rate", "video", "review", "testimonial", "banner", "slide", "branch", "contact", "faq", "stat",
              "service", "trust", "feature", "step", "carrier_info", "menu", "shop_category", "shop_banner"]


def columns(kind: str, raw: dict) -> dict:
    """Check one record and return the AdminRow columns for it. Raises pydantic.ValidationError or ValueError."""
    model, keys, price = KINDS[kind]
    d = model(**raw).model_dump()
    for a, b, text in (("weight_min", "weight_max", "The maximum weight must be above the minimum."),
                       ("start", "end", "The last pincode is before the first."), ("eta_min", "eta_max", "The longest delivery time is below the shortest.")):
        if a in d and (d[b] < d[a] or (a == "weight_min" and d[b] == d[a])):
            raise ValueError(text)
    active = d.pop("active")
    cols = {"kind": kind, "k1": "", "k2": "", "k3": "", "lo": 0, "hi": 0, **keys(d)}
    return {**cols, "amount": d[price] if price else 0, "active": active, "data": json.dumps(d)}


def out(r: AdminRow) -> dict:
    return {"id": r.id, "active": r.active, "position": r.position, **json.loads(r.data)}
