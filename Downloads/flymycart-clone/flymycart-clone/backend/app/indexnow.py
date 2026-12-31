"""Tell search engines about changed pages (IndexNow: Bing, Yandex and others).

Google does not use IndexNow. It finds the pages through /sitemap.xml.
The key is public by design: the same value is served at SITE_URL/<key>.txt
(public/<key>.txt in the frontend).
"""
import os

import httpx

from .config import DATABASE_URL, SITE_URL

KEY = "5b5b9a4b236df8126e045ce03de8d640"
ENDPOINT = "https://api.indexnow.org/indexnow"


def enabled() -> bool:
    """Only the live site. Local runs, tests and Vercel previews stay silent."""
    return (SITE_URL.startswith("https://") and not DATABASE_URL.startswith("sqlite")
            and os.getenv("VERCEL_ENV", "production") == "production")


def notify(slugs) -> str:
    """Returns sent, failed or off. A failure never blocks saving a page."""
    urls = [f"{SITE_URL}/seo/{s}" for s in dict.fromkeys(slugs)]
    if not urls or not enabled():
        return "off"
    try:
        r = httpx.post(ENDPOINT, timeout=5, json={
            "host": SITE_URL.split("//", 1)[1], "key": KEY,
            "keyLocation": f"{SITE_URL}/{KEY}.txt", "urlList": urls[:10_000]})
    except httpx.HTTPError as e:
        print(f"IndexNow failed: {type(e).__name__}")
        return "failed"
    if r.status_code in (200, 202):
        return "sent"
    print(f"IndexNow failed: HTTP {r.status_code}")
    return "failed"
