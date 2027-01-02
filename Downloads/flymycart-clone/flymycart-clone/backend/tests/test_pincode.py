"""The pincode list from the admin fills in the state and city for customers."""
from test_booking_page import admin  # noqa: F401 (fixture)


def test_place_of_a_pincode(client, admin):  # noqa: F811
    add = lambda **d: client.post("/api/admin/rows/pincode", headers=admin, json=d).json()["id"]
    get = lambda p: client.get(f"/api/pincode/{p}")
    made = [add(start=781000, end=781999, state="Assam - Urban", city="Guwahati"), add(start=781001, end=781010, state="Assam - Metro/Tier1"), add(start=782000, end=782999, state="Assam")]
    assert get("781500").json() == {"state": "Assam", "city": "Guwahati"}
    assert get("781005").json() == {"state": "Assam", "city": "Guwahati"}  # the city comes from the wider range
    assert get("782001").json() == {"state": "Assam", "city": ""}
    assert get("999998").json() == {"state": "", "city": ""}
    assert get("12345").status_code == 422 and get("abcdef").status_code == 422
    client.put(f"/api/admin/rows/pincode/{made[2]}", headers=admin, json={"start": 782000, "end": 782999, "state": "Assam", "active": False})
    assert get("782001").json()["state"] == ""
    for i in made:
        client.delete(f"/api/admin/rows/pincode/{i}", headers=admin)
