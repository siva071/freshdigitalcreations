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
