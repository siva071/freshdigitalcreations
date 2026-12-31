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
