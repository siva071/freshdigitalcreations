"""Server-side HTML for /seo/<slug>.

Search engines get the finished page (title, meta tags, JSON-LD and content)
in the first response. Pages are rendered from the database on request, so a
saved change is live without a rebuild.

Content, custom_css and custom_js are written by the admin and go out as
written. Every other field is escaped.
"""
import html
import json
import re

from .site import DEFAULT_NAME

SITE_NAME = DEFAULT_NAME
WHATSAPP = "https://wa.me/919945786417"

_BASE_CSS = """*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,sans-serif;color:#334155;background:#fff}
img{max-width:100%}"""

# Only for pages that use our layout. A pasted full design keeps its own look.
_LAYOUT_CSS = """.fmc-bar{background:#07122e;color:#fff}.fmc-in{max-width:900px;margin:0 auto;padding:16px;display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center}
.fmc-bar a{color:#fff;text-decoration:none;font-weight:600}.fmc-bar .fmc-logo{color:#fdf100;font-size:20px;font-weight:900;margin-right:auto}
.seo-page{max-width:900px;margin:0 auto;padding:32px 16px;line-height:1.7}
.seo-page h1,.seo-page h2,.seo-page h3{color:#07122e;line-height:1.25}.seo-page h1{font-size:36px;margin:8px 0}
.fmc-crumb{font-size:14px;color:#64748b}.fmc-cat{color:#1257d6;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;margin-top:24px}
.fmc-summary{font-size:18px}.fmc-hero{width:100%;max-height:384px;object-fit:cover;border-radius:24px;margin-top:16px}
.fmc-end{max-width:900px;margin:0 auto;padding:0 16px 40px}.fmc-end a{color:#1257d6;font-weight:700}
.fmc-cta{display:flex;flex-wrap:wrap;gap:12px;margin:16px 0 32px}.fmc-cta a{background:#1257d6;color:#fff;border-radius:12px;padding:12px 18px;text-decoration:none}
.fmc-end h2{color:#07122e}"""


def _e(value) -> str:
    return html.escape(str(value or ""), quote=True)


def _inline(text: str) -> str:
    out = html.escape(text, quote=True)
    out = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", out)
    return re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+|/[^)\s]*)\)", r'<a href="\2">\1</a>', out)


def markdown_html(content: str) -> str:
    """Same small markdown set as renderContentHtml in src/seoPublic.jsx."""
    out, items = [], []

    def flush():
        if items:
            out.append("<ul>" + "".join(f"<li>{_inline(i)}</li>" for i in items) + "</ul>")
            items.clear()

    for raw in (content or "").split("\n"):
        line = raw.strip()
        if line.startswith(("- ", "* ")):
            items.append(line[2:])
            continue
        flush()
        if not line:
            continue
        if line.startswith("### "):
            out.append(f"<h3>{_inline(line[4:])}</h3>")
        elif line.startswith(("## ", "# ")):
            out.append(f"<h2>{_inline(line.lstrip('#').strip())}</h2>")
        else:
            out.append(f"<p>{_inline(line)}</p>")
    flush()
    return "\n".join(out)


def _json_ld(page, title, desc, url) -> str:
    data = None
    if (page.json_ld or "").strip():
        try:
            data = json.loads(page.json_ld)
        except json.JSONDecodeError:
            data = None
    if data is None:
        data = {"@context": "https://schema.org", "@type": "WebPage",
                "name": title, "description": desc, "url": url}
        if page.updated_at:
            data["dateModified"] = page.updated_at.isoformat()
    # "<" escaped so the text cannot close the script tag.
    return json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")


def _public_image(site, *candidates) -> str:
    """First usable image URL. Uploaded data: images cannot be used for sharing."""
    for c in candidates:
        c = (c or "").strip()
        if c.startswith(("http://", "https://")):
            return c
        if c.startswith("/"):
            return site + c
    return ""


def _document(head: str, body: str) -> str:
    return ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            f"{head}\n</head>\n<body>\n{body}\n</body>\n</html>\n")


_HEADER = (f'<header class="fmc-bar"><div class="fmc-in"><a class="fmc-logo" href="/">{SITE_NAME}</a>'
           '<a href="/shipping_rate">Shipping rate</a><a href="/track">Track</a>'
           '<a href="/seo">Services and guides</a></div></header>')
_FOOTER = ('<footer class="fmc-bar"><div class="fmc-in"><a href="/">Home</a>'
           '<a href="/terms">Terms</a><a href="/privacy">Privacy</a></div></footer>')


def render_page(page, related, site: str) -> str:
    url = f"{site}/seo/{page.slug}"
    title = page.seo_title or f"{page.title} | {SITE_NAME}"
    desc = page.meta_description or page.ai_summary or ""
    og_title = page.og_title or title
    og_desc = page.og_description or desc
    og_image = _public_image(site, page.og_image, page.featured_image_url)
    tw_image = _public_image(site, page.twitter_image, page.og_image, page.featured_image_url)

    is_html = page.content_type == "html"
    content = (page.content or "") if is_html else markdown_html(page.content)
    # A pasted full design brings its own header, so ours would be a duplicate.
    own_layout = is_html and bool(re.search(r"<(header|nav)[\s>]", content, re.I))
    has_h1 = bool(re.search(r"<h1[\s>]", content, re.I))

    head = [f"<title>{_e(title)}</title>",
            f'<meta name="description" content="{_e(desc)}">',
            f'<meta name="robots" content="{_e(page.robots or "index, follow")}">',
            f'<link rel="canonical" href="{_e(page.canonical_url or url)}">',
            '<link rel="icon" href="/favicon.svg">',
            f'<meta property="og:site_name" content="{SITE_NAME}">',
            '<meta property="og:type" content="website">',
            f'<meta property="og:url" content="{_e(url)}">',
            f'<meta property="og:title" content="{_e(og_title)}">',
            f'<meta property="og:description" content="{_e(og_desc)}">',
            '<meta name="twitter:card" content="summary_large_image">',
            f'<meta name="twitter:title" content="{_e(page.twitter_title or og_title)}">',
            f'<meta name="twitter:description" content="{_e(page.twitter_description or og_desc)}">']
    if page.meta_keywords:
        head.append(f'<meta name="keywords" content="{_e(page.meta_keywords)}">')
    if og_image:
        head.append(f'<meta property="og:image" content="{_e(og_image)}">')
    if tw_image:
        head.append(f'<meta name="twitter:image" content="{_e(tw_image)}">')
    head.append(f'<script type="application/ld+json">{_json_ld(page, title, desc, url)}</script>')
    head.append(f"<style>{_BASE_CSS if own_layout else _BASE_CSS + _LAYOUT_CSS}</style>")
    if (page.custom_css or "").strip():
        css = re.sub(r"</style", r"<\\/style", page.custom_css, flags=re.I)
        head.append(f"<style>{css}</style>")

    if own_layout:
        body = f'<div id="seo-page" class="seo-page">\n{content}\n</div>'
    else:
        top = [f'<nav class="fmc-crumb"><a href="/">Home</a> / <a href="/seo">Pages</a> / {_e(page.title)}</nav>']
        if not has_h1:
            top.append(f'<div class="fmc-cat">{_e(page.category)}</div><h1>{_e(page.title)}</h1>')
        if page.ai_summary:
            top.append(f'<p class="fmc-summary">{_e(page.ai_summary)}</p>')
        if page.featured_image_url:
            top.append(f'<img class="fmc-hero" src="{_e(page.featured_image_url)}" alt="{_e(page.image_alt or page.title)}">')
        links = "".join(f'<li><a href="/seo/{_e(r.slug)}">{_e(r.title)}</a></li>' for r in related)
        end = ('<div class="fmc-end"><div class="fmc-cta"><a href="/shipping_rate">Get a shipping rate</a>'
               f'<a href="/track">Track a package</a><a href="{WHATSAPP}">Ask on WhatsApp</a></div>'
               + (f"<h2>Related pages</h2><ul>{links}</ul>" if links else "") + "</div>")
        body = (f'{_HEADER}\n<main id="seo-page" class="seo-page">\n' + "\n".join(top)
                + f"\n{content}\n</main>\n{end}\n{_FOOTER}")
    if (page.custom_js or "").strip():
        js = re.sub(r"</script", r"<\\/script", page.custom_js, flags=re.I)
        body += f"\n<script>{js}</script>"
    return _document("\n".join(head), body)


def render_missing() -> str:
    head = (f"<title>Page not found | {SITE_NAME}</title>\n"
            '<meta name="robots" content="noindex">\n'
            f"<style>{_BASE_CSS}{_LAYOUT_CSS}</style>")
    return _document(head, f'{_HEADER}\n<main class="seo-page"><h1>Page not found</h1>'
                           '<p>This page does not exist or is not published yet.</p>'
                           '<p><a href="/seo">See all pages</a></p></main>')
