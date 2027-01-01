"""SEO Pages: admin CRUD, public pages, import, dynamic sitemap.

Admin endpoints need the admin JWT (same as the rest of /api/admin).
Public endpoints only expose published pages.
"""
import json
import re
from datetime import datetime, timezone
from xml.sax.saxutils import escape

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import HTMLResponse, Response
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .. import site
from ..config import SITE_URL
from ..database import get_db
from ..indexnow import notify
from ..models import SEO_CATEGORIES, SeoPage
from ..seo_render import _LAYOUT_CSS, WHATSAPP, render_missing, render_page
from .admin import require_admin_token

router = APIRouter(tags=["seo-pages"])

SITE = SITE_URL
BLOG_SLUGS = [
    "how-to-send-medicines-abroad-from-india",
    "volumetric-weight-explained",
    "customs-documents-checklist-international-courier-india",
    "cheapest-way-to-send-parcel-india-to-usa",
    "how-to-send-homemade-food-sweets-pickles-abroad",
    "student-luggage-shipping-abroad-guide",
    "what-cannot-be-sent-by-international-courier",
    "how-to-track-international-courier-shipment",
]
CHANGE_FREQS = ["always", "hourly", "daily", "weekly", "monthly", "yearly", "never"]
FIELDS = [
    "title", "slug", "category", "content_type", "content", "seo_title",
    "meta_description", "meta_keywords", "canonical_url", "robots", "priority",
    "change_frequency", "featured_image_url", "image_alt", "og_title",
    "og_description", "og_image", "twitter_title", "twitter_description",
    "twitter_image", "ai_summary", "json_ld", "custom_css", "custom_js",
    "status", "show_in_social",
]


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")
    return slug[:240] or "page"


def page_out(p: SeoPage):
    data = {f: getattr(p, f) for f in FIELDS}
    data["id"] = p.id
    data["url"] = f"{SITE}/seo/{p.slug}"
    data["created_at"] = p.created_at.isoformat() if p.created_at else None
    data["updated_at"] = p.updated_at.isoformat() if p.updated_at else None
    return data


class SeoPageIn(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    slug: str = ""
    category: str = "Services"
    content_type: str = "markdown"
    content: str = Field(default="", max_length=2_000_000)
    seo_title: str = Field(default="", max_length=1000)
    meta_description: str = ""
    meta_keywords: str = Field(default="", max_length=10_000)
    canonical_url: str = Field(default="", max_length=2000)
    robots: str = Field(default="index, follow", max_length=60)
    priority: float = Field(default=0.8, ge=0, le=1)
    change_frequency: str = "weekly"
    featured_image_url: str = Field(default="", max_length=3_000_000)
    image_alt: str = Field(default="", max_length=1000)
    og_title: str = Field(default="", max_length=1000)
    og_description: str = ""
    og_image: str = Field(default="", max_length=3_000_000)
    twitter_title: str = Field(default="", max_length=1000)
    twitter_description: str = ""
    twitter_image: str = Field(default="", max_length=3_000_000)
    ai_summary: str = ""
    json_ld: str = Field(default="", max_length=500_000)
    custom_css: str = Field(default="", max_length=2_000_000)
    custom_js: str = Field(default="", max_length=2_000_000)
    status: str = "draft"
    show_in_social: bool = False


def clean(body: SeoPageIn) -> dict:
    data = body.model_dump()
    data["title"] = data["title"].strip()
    if not data["title"]:
        raise HTTPException(400, "Add a page title.")
    data["slug"] = slugify(data["slug"] or data["title"])
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", data["slug"]):
        raise HTTPException(400, "Slug can use small letters, numbers and hyphens only.")
    if data["category"] not in SEO_CATEGORIES:
        data["category"] = "Services"
    if data["content_type"] not in ("markdown", "html", "text"):
        raise HTTPException(400, "Content type must be markdown, html or text.")
    if data["status"] not in ("draft", "published"):
        raise HTTPException(400, "Status must be draft or published.")
    if data["change_frequency"] not in CHANGE_FREQS:
        data["change_frequency"] = "weekly"
    if (data["json_ld"] or "").strip():
        try:
            json.loads(data["json_ld"])
        except json.JSONDecodeError:
            raise HTTPException(400, "JSON-LD is not valid JSON. Fix it or clear the field.")
    return data


def _listed(p) -> bool:
    """Public and allowed in search results."""
    return p.status == "published" and "noindex" not in (p.robots or "")


def _filtered(db, search="", category="", status=""):
    q = select(SeoPage)
    if search:
        like = f"%{search.strip()}%"
        q = q.where(or_(SeoPage.title.ilike(like), SeoPage.slug.ilike(like)))
    if category:
        q = q.where(SeoPage.category == category)
    if status:
        q = q.where(SeoPage.status == status)
    return q


# ---------- admin ----------
@router.get("/api/admin/seo-pages/stats", dependencies=[Depends(require_admin_token)])
def seo_stats(db: Session = Depends(get_db)):
    def count(*where):
        return db.scalar(select(func.count()).select_from(SeoPage).where(*where)) or 0
    return {
        "total": count(),
        "published": count(SeoPage.status == "published"),
        "drafts": count(SeoPage.status == "draft"),
        "in_social": count(SeoPage.show_in_social.is_(True)),
        "categories": SEO_CATEGORIES,
    }


@router.get("/api/admin/seo-pages", dependencies=[Depends(require_admin_token)])
def admin_list(search: str = "", category: str = "", status: str = "",
               page: int = Query(1, ge=1), per_page: int = Query(10, ge=1, le=100),
               db: Session = Depends(get_db)):
    q = _filtered(db, search, category, status)
    total = db.scalar(select(func.count()).select_from(q.subquery())) or 0
    rows = db.scalars(q.order_by(SeoPage.updated_at.desc(), SeoPage.id.desc())
                      .offset((page - 1) * per_page).limit(per_page)).all()
    return {"items": [page_out(p) for p in rows], "total": total,
            "page": page, "per_page": per_page,
            "pages": max(1, (total + per_page - 1) // per_page)}


@router.post("/api/admin/seo-pages", status_code=201, dependencies=[Depends(require_admin_token)])
def admin_create(body: SeoPageIn, db: Session = Depends(get_db)):
    data = clean(body)
    if db.scalar(select(SeoPage).where(SeoPage.slug == data["slug"])):
        raise HTTPException(400, f"A page with slug '{data['slug']}' already exists. Change the slug.")
    p = SeoPage(**data)
    db.add(p); db.commit(); db.refresh(p)
    return {**page_out(p), "search_notice": notify([p.slug] if _listed(p) else [])}


@router.get("/api/admin/seo-pages/{page_id}", dependencies=[Depends(require_admin_token)])
def admin_get(page_id: int, db: Session = Depends(get_db)):
    p = db.get(SeoPage, page_id)
    if p is None:
        raise HTTPException(404, "SEO page not found.")
    return page_out(p)


@router.put("/api/admin/seo-pages/{page_id}", dependencies=[Depends(require_admin_token)])
def admin_update(page_id: int, body: SeoPageIn, db: Session = Depends(get_db)):
    p = db.get(SeoPage, page_id)
    if p is None:
        raise HTTPException(404, "SEO page not found.")
    data = clean(body)
    dup = db.scalar(select(SeoPage).where(SeoPage.slug == data["slug"], SeoPage.id != page_id))
    if dup:
        raise HTTPException(400, f"A page with slug '{data['slug']}' already exists. Change the slug.")
    before = [p.slug] if _listed(p) else []  # old address, or a page being taken down
    for k, v in data.items():
        setattr(p, k, v)
    p.updated_at = datetime.now(timezone.utc)
    db.commit(); db.refresh(p)
    return {**page_out(p), "search_notice": notify(before + ([p.slug] if _listed(p) else []))}


@router.patch("/api/admin/seo-pages/{page_id}", dependencies=[Depends(require_admin_token)])
def admin_patch(page_id: int, body: dict, db: Session = Depends(get_db)):
    """Quick toggles from the list: status and show_in_social."""
    p = db.get(SeoPage, page_id)
    if p is None:
        raise HTTPException(404, "SEO page not found.")
    was_listed = _listed(p)
    if "status" in body:
        if body["status"] not in ("draft", "published"):
            raise HTTPException(400, "Status must be draft or published.")
        p.status = body["status"]
    if "show_in_social" in body:
        p.show_in_social = bool(body["show_in_social"])
    p.updated_at = datetime.now(timezone.utc)
    db.commit(); db.refresh(p)
    return {**page_out(p), "search_notice": notify([p.slug] if _listed(p) != was_listed else [])}


@router.delete("/api/admin/seo-pages/{page_id}", dependencies=[Depends(require_admin_token)])
def admin_delete(page_id: int, db: Session = Depends(get_db)):
    p = db.get(SeoPage, page_id)
    if p is None:
        raise HTTPException(404, "SEO page not found.")
    gone = [p.slug] if _listed(p) else []
    db.delete(p); db.commit()
    notify(gone)
    return {"message": "SEO page deleted.", "id": page_id}


class ImportIn(BaseModel):
    pages: list[dict]


@router.post("/api/admin/seo-pages/import", dependencies=[Depends(require_admin_token)])
def admin_import(body: ImportIn, db: Session = Depends(get_db)):
    created = updated = 0
    errors, slugs = [], []
    for i, raw in enumerate(body.pages):
        try:
            item = SeoPageIn(**{k: v for k, v in raw.items() if k in FIELDS})
            data = clean(item)
        except HTTPException as e:
            errors.append({"index": i, "slug": raw.get("slug", ""), "error": e.detail})
            continue
        except Exception as e:  # bad field types etc.
            errors.append({"index": i, "slug": raw.get("slug", ""), "error": str(e)[:200]})
            continue
        existing = db.scalar(select(SeoPage).where(SeoPage.slug == data["slug"]))
        if existing:
            if _listed(existing):
                slugs.append(existing.slug)
            for k, v in data.items():
                setattr(existing, k, v)
            existing.updated_at = datetime.now(timezone.utc)
            updated += 1
        else:
            existing = SeoPage(**data)
            db.add(existing)
            created += 1
        if _listed(existing):
            slugs.append(existing.slug)
        db.flush()
    db.commit()
    return {"created": created, "updated": updated, "errors": errors, "search_notice": notify(slugs)}


# ---------- public ----------
@router.get("/api/seo-pages")
def public_list(search: str = "", category: str = "", social: bool = False,
                db: Session = Depends(get_db)):
    q = _filtered(db, search, category, "published")
    if social:
        q = q.where(SeoPage.show_in_social.is_(True))
    rows = db.scalars(q.order_by(SeoPage.updated_at.desc(), SeoPage.id.desc()).limit(500)).all()
    name = site.site(db)["name"]
    # List view does not need full content or big image data URLs in bulk.
    out = []
    for p in rows:
        d = page_out(p)
        d.pop("content", None); d.pop("custom_css", None); d.pop("custom_js", None)
        out.append(_named(d, name))
    return out


def _named(d: dict, name: str) -> dict:
    return {k: site.rename(v, name) if isinstance(v, str) else v for k, v in d.items()}


def _published(db, slug):
    return db.scalar(select(SeoPage).where(SeoPage.slug == slug, SeoPage.status == "published"))


def _related(db, p):
    related = db.scalars(
        select(SeoPage).where(SeoPage.status == "published", SeoPage.id != p.id,
                              SeoPage.category == p.category)
        .order_by(SeoPage.updated_at.desc()).limit(6)).all()
    if len(related) < 3:
        more = db.scalars(
            select(SeoPage).where(SeoPage.status == "published", SeoPage.id != p.id)
            .order_by(SeoPage.updated_at.desc()).limit(6)).all()
        seen = {r.id for r in related}
        related += [r for r in more if r.id not in seen]
    return related[:6]


@router.get("/seo/{slug}", response_class=HTMLResponse)
def public_html(slug: str, db: Session = Depends(get_db)):
    """Finished HTML page. The frontend's vercel.json sends /seo/<slug> here."""
    p = _published(db, slug)
    s = site.site(db)
    if p is None:
        return HTMLResponse(site.rename(render_missing(), s["name"]), status_code=404)
    page = render_page(p, _related(db, p), SITE).replace(WHATSAPP, f"https://wa.me/{s['whatsapp']}")
    theme = _LAYOUT_CSS.replace("#07122e", s["color_dark"]).replace("#1257d6", s["color_main"]).replace("#fdf100", s["color_accent"])
    page = page.replace(_LAYOUT_CSS, theme)
    return HTMLResponse(site.rename(page, s["name"]))


@router.get("/api/seo-pages/{slug}")
def public_get(slug: str, db: Session = Depends(get_db)):
    p = _published(db, slug)
    if p is None:
        raise HTTPException(404, "Page not found.")
    name = site.site(db)["name"]
    data = _named(page_out(p), name)
    data["related"] = [
        {"title": site.rename(r.title, name), "slug": r.slug, "category": r.category,
         "meta_description": r.meta_description} for r in _related(db, p)
    ]
    return data


@router.get("/api/sitemap.xml")
def sitemap(db: Session = Depends(get_db)):
    urls = [(f"{SITE}/blog", None, "0.8", "weekly")]
    urls += [(f"{SITE}/blog/{s}", None, "0.8", "monthly") for s in BLOG_SLUGS]
    urls.append((f"{SITE}/seo", None, "0.7", "daily"))
    pages = db.scalars(select(SeoPage).where(SeoPage.status == "published")
                       .order_by(SeoPage.slug)).all()
    for p in pages:
        if "noindex" in (p.robots or ""):
            continue  # a sitemap should list only pages Google may index
        lastmod = p.updated_at.date().isoformat() if p.updated_at else None
        urls.append((f"{SITE}/seo/{p.slug}", lastmod,
                     f"{p.priority:.1f}" if p.priority is not None else "0.8",
                     p.change_frequency or "weekly"))
    parts = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, lastmod, priority, freq in urls:
        parts.append("  <url>")
        parts.append(f"    <loc>{escape(loc)}</loc>")
        if lastmod:
            parts.append(f"    <lastmod>{lastmod}</lastmod>")
        parts.append(f"    <changefreq>{escape(freq)}</changefreq>")
        parts.append(f"    <priority>{priority}</priority>")
        parts.append("  </url>")
    parts.append("</urlset>")
    return Response("\n".join(parts) + "\n", media_type="application/xml")
