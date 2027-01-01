"""SEO Pages: admin CRUD, draft hidden in public, import, sitemap."""


def _headers(client):
    token = client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_seo_seed_and_public(client):
    rows = client.get("/api/seo-pages").json()
    slugs = {r["slug"] for r in rows}
    assert "courier-from-bangalore-to-usa" in slugs
    page = client.get("/api/seo-pages/courier-from-bangalore-to-usa")
    assert page.status_code == 200
    assert page.json()["content"]
    assert "related" in page.json()


def test_seo_admin_crud_and_draft_hidden(client):
    h = _headers(client)
    assert client.get("/api/admin/seo-pages").status_code == 401
    r = client.post("/api/admin/seo-pages", headers=h, json={
        "title": "Test Draft Page", "content": "Hello", "status": "draft"})
    assert r.status_code == 201, r.text
    pid = r.json()["id"]
    assert r.json()["slug"] == "test-draft-page"
    # Draft is hidden from public and sitemap.
    assert client.get("/api/seo-pages/test-draft-page").status_code == 404
    assert "test-draft-page" not in client.get("/api/sitemap.xml").text
    # Duplicate slug is a clear 400.
    dup = client.post("/api/admin/seo-pages", headers=h, json={"title": "Test Draft Page"})
    assert dup.status_code == 400
    # Bad JSON-LD is rejected.
    bad = client.post("/api/admin/seo-pages", headers=h, json={
        "title": "Bad Json Page", "json_ld": "{not json"})
    assert bad.status_code == 400
    # Publish through patch, then public + sitemap show it.
    r = client.patch(f"/api/admin/seo-pages/{pid}", headers=h, json={"status": "published"})
    assert r.status_code == 200 and r.json()["status"] == "published"
    assert client.get("/api/seo-pages/test-draft-page").status_code == 200
    sm = client.get("/api/sitemap.xml").text
    assert "/seo/test-draft-page" in sm
    assert "/blog/how-to-send-medicines-abroad-from-india" in sm
    # Search and stats.
    found = client.get("/api/admin/seo-pages", headers=h, params={"search": "draft page"}).json()
    assert found["total"] >= 1
    stats = client.get("/api/admin/seo-pages/stats", headers=h).json()
    assert stats["total"] >= 4 and stats["published"] >= 4
    assert client.delete(f"/api/admin/seo-pages/{pid}", headers=h).status_code == 200
    assert client.get("/api/seo-pages/test-draft-page").status_code == 404


def test_seo_import(client):
    h = _headers(client)
    r = client.post("/api/admin/seo-pages/import", headers=h, json={"pages": [
        {"title": "Imported Page One", "slug": "imported-page-one",
         "content": "Imported content", "status": "published", "category": "Guides"},
        {"title": "", "slug": "broken"},
    ]})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["created"] == 1 and len(data["errors"]) == 1
    assert client.get("/api/seo-pages/imported-page-one").status_code == 200
    # Import again updates by slug.
    r2 = client.post("/api/admin/seo-pages/import", headers=h, json={"pages": [
        {"title": "Imported Page One Updated", "slug": "imported-page-one",
         "content": "New content", "status": "published"}]})
    assert r2.json()["updated"] == 1
    page = client.get("/api/seo-pages/imported-page-one").json()
    assert page["title"] == "Imported Page One Updated"


def test_seo_custom_css_js_round_trip(client):
    h = _headers(client)
    css = ".seo-page h1 { color: #b91c1c; }"
    js = "document.querySelector('.seo-page h1').dataset.ready = '1';"
    r = client.post("/api/admin/seo-pages", headers=h, json={
        "title": "Styled Page", "slug": "styled-page", "content": "Hello",
        "custom_css": css, "custom_js": js, "status": "published"})
    assert r.status_code == 201, r.text
    assert r.json()["custom_css"] == css and r.json()["custom_js"] == js
    page = client.get("/api/seo-pages/styled-page").json()
    assert page["custom_css"] == css and page["custom_js"] == js
    # List view stays light: no css/js bodies in bulk.
    row = [x for x in client.get("/api/seo-pages").json() if x["slug"] == "styled-page"][0]
    assert "custom_css" not in row and "custom_js" not in row
    # Import updates css/js by slug too.
    r2 = client.post("/api/admin/seo-pages/import", headers=h, json={"pages": [
        {"title": "Styled Page", "slug": "styled-page", "content": "Hello",
         "custom_css": ".seo-page { background: #fff7ed; }", "custom_js": "",
         "status": "published"}]})
    assert r2.json()["updated"] == 1
    page = client.get("/api/seo-pages/styled-page").json()
    assert page["custom_css"] == ".seo-page { background: #fff7ed; }"
    assert page["custom_js"] == ""


def test_seo_large_page_round_trip(client):
    """A pasted full page can be large. 200 KB HTML plus CSS and JS,
    over 500 KB in total, must save and come back whole."""
    h = _headers(client)
    block = "<section><h2>Heading</h2><p>" + ("Parcel text. " * 40) + "</p></section>\n"
    content = block * 400  # about 200 KB of generated HTML
    css = ".seo-page section { margin: 8px; }\n" * 4500
    js = "console.log('ready');\n" * 7000
    assert len(content) > 200_000
    assert len(content) + len(css) + len(js) > 500_000
    r = client.post("/api/admin/seo-pages", headers=h, json={
        "title": "Large Pasted Page", "slug": "large-pasted-page",
        "content_type": "html", "content": content,
        "custom_css": css, "custom_js": js, "status": "published"})
    assert r.status_code == 201, r.text[:300]
    page = client.get("/api/seo-pages/large-pasted-page").json()
    assert page["content"] == content
    assert page["custom_css"] == css and page["custom_js"] == js


def _create(client, **fields):
    r = client.post("/api/admin/seo-pages", headers=_headers(client),
                    json={"status": "published", **fields})
    assert r.status_code == 201, r.text
    return r.json()


def test_seo_html_is_complete_without_javascript(client):
    r = client.get("/seo/courier-from-bangalore-to-usa")
    assert r.status_code == 200 and r.headers["content-type"].startswith("text/html")
    assert "<title>Courier from Bangalore to USA | Rates" in r.text
    assert '<link rel="canonical" href="https://flymycart-clone.vercel.app/seo/courier-from-bangalore-to-usa">' in r.text
    assert "<h2>What people send</h2>" in r.text
    assert '"@type": "WebPage"' in r.text
    assert 'href="/seo/' in r.text  # related pages are linked


def test_seo_html_missing_and_draft_are_real_404(client):
    _create(client, title="Secret Draft", slug="secret-draft", content="hidden words", status="draft")
    for slug in ("no-such-page", "secret-draft"):
        r = client.get(f"/seo/{slug}")
        assert r.status_code == 404
        assert "noindex" in r.text and "hidden words" not in r.text


def test_seo_html_pasted_design_keeps_its_own_layout(client):
    _create(client, title="Own Design", slug="own-design", content_type="html",
            content="<header>Mine</header><h1>One heading</h1>", custom_css="h1{color:red}",
            custom_js="window.ok=1", json_ld='{"@type":"Service","name":"</script><b>x"}')
    t = client.get("/seo/own-design").text
    assert t.count("<h1") == 1 and "fmc-bar" not in t
    assert "h1{color:red}" in t and "window.ok=1" in t
    assert "</script><b>x" not in t and '"@type": "WebPage"' not in t


def test_seo_html_escapes_fields_and_edit_is_live_at_once(client):
    p = _create(client, title='A "quote" <b>', slug="escape-page", content="first <i>text</i>")
    t = client.get("/seo/escape-page").text
    assert "<b>" not in t and "<i>" not in t and "&lt;b&gt;" in t
    client.put(f"/api/admin/seo-pages/{p['id']}", headers=_headers(client),
               json={**p, "content": "second text"})
    assert "second text" in client.get("/seo/escape-page").text


def test_sitemap_skips_noindex(client):
    _create(client, title="Hidden From Google", slug="hidden-from-google", robots="noindex, follow")
    assert "hidden-from-google" not in client.get("/api/sitemap.xml").text


def test_search_engines_are_told_about_public_changes_only(client, monkeypatch):
    from app import indexnow
    sent = []

    class Ok:
        status_code = 202

    monkeypatch.setattr(indexnow, "enabled", lambda: True)
    monkeypatch.setattr(indexnow.httpx, "post", lambda url, json, timeout: sent.append(json["urlList"]) or Ok())
    base, h = "https://flymycart-clone.vercel.app/seo/", _headers(client)
    _create(client, title="Quiet Draft", slug="quiet-draft", status="draft")
    _create(client, title="Quiet Noindex", slug="quiet-noindex", robots="noindex, follow")
    assert sent == []
    p = _create(client, title="Loud Page", slug="loud-page")
    assert p["search_notice"] == "sent" and sent.pop() == [base + "loud-page"]
    url = f"/api/admin/seo-pages/{p['id']}"
    client.put(url, headers=h, json={**p, "slug": "loud-new"})
    assert sent.pop() == [base + "loud-page", base + "loud-new"]
    client.patch(url, headers=h, json={"show_in_social": True})
    assert sent == []
    client.patch(url, headers=h, json={"status": "draft"})
    assert sent.pop() == [base + "loud-new"]
    client.post("/api/admin/seo-pages/import", headers=h, json={"pages": [
        {"title": "Bulk A", "status": "published"}, {"title": "Bulk B", "status": "published"}]})
    assert sent.pop() == [base + "bulk-a", base + "bulk-b"]

    def down(*a, **k):
        raise indexnow.httpx.ConnectError("down")
    monkeypatch.setattr(indexnow.httpx, "post", down)
    assert _create(client, title="Still Saved", slug="still-saved")["search_notice"] == "failed"
    assert client.get("/seo/still-saved").status_code == 200
    monkeypatch.undo()
    assert not indexnow.enabled()  # tests and local runs never send


def test_index_key_file_matches():
    from pathlib import Path
    from app.indexnow import KEY
    assert (Path(__file__).parents[2] / "public" / f"{KEY}.txt").read_text() == KEY


def test_long_keywords_and_titles_are_saved(client):
    token = client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    body = {"title": "Long keywords page", "meta_keywords": "courier bangalore, " * 100,
            "og_title": "x" * 400, "twitter_title": "y" * 400, "seo_title": "z" * 400, "image_alt": "a" * 400}
    r = client.post("/api/admin/seo-pages", headers=h, json=body)
    assert r.status_code == 201, r.text
    assert r.json()["meta_keywords"] == body["meta_keywords"]
    assert client.delete(f"/api/admin/seo-pages/{r.json()['id']}", headers=h).status_code == 200


def test_blank_title_has_a_clear_message(client):
    token = client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]
    r = client.post("/api/admin/seo-pages", headers={"Authorization": f"Bearer {token}"}, json={"title": "   "})
    assert r.status_code == 400 and "title" in r.json()["detail"].lower()
