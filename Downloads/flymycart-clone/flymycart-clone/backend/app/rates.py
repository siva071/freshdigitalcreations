"""Estimate rate logic — same table the frontend used, now server-side.

IMPORTANT: these are ESTIMATES only. Live DHL/FedEx/UPS/Aramex prices need
carrier API accounts + keys (see backend/README.md TODOs).
"""
import json

# Rupees per kg by destination country (estimate table from the frontend clone)
ZONE_PER_KG = {
    "United Arab Emirates": 420,
    "Saudi Arabia": 480,
    "Qatar": 480,
    "Singapore": 520,
    "Malaysia": 520,
    "United Kingdom": 680,
    "Germany": 720,
    "France": 720,
    "Netherlands": 720,
    "Ireland": 720,
    "Italy": 720,
    "United States": 780,
    "Canada": 820,
    "Australia": 860,
    "New Zealand": 920,
}
DEFAULT_PER_KG = 750
DOMESTIC_PER_KG = 90

# (carrier, transit, price multiplier)
INTERNATIONAL_CARRIERS = [
    ("DHL Express", "2-4 Days", 1.18),
    ("FedEx Priority", "3-5 Days", 1.08),
    ("UPS Worldwide", "3-5 Days", 1.0),
    ("Aramex Priority", "2-4 Days", 0.94),
]
DOMESTIC_CARRIERS = [
    ("Blue Dart", "1-3 Days", 1.15),
    ("Delhivery", "2-4 Days", 1.0),
]


def chargeable_weight(weight_kg, length_cm=None, width_cm=None, height_cm=None):
    """Return (chargeable, dimensional). Dim weight = L*W*H(cm)/5000, min billing 0.5 kg."""
    dimensional = 0.0
    if length_cm and width_cm and height_cm:
        dimensional = (length_cm * width_cm * height_cm) / 5000
    return max(weight_kg, dimensional, 0.5), dimensional


def default_table() -> dict:
    """Built-in prices. The admin can override them (settings key "rates")."""
    def carriers(rows):
        return [{"name": n, "transit": t, "multiplier": m, "active": True} for n, t, m in rows]
    return {"countries": dict(ZONE_PER_KG), "default_per_kg": DEFAULT_PER_KG, "domestic_per_kg": DOMESTIC_PER_KG,
            "international": carriers(INTERNATIONAL_CARRIERS), "domestic": carriers(DOMESTIC_CARRIERS)}


def load_table(db) -> dict:
    from .models import Setting
    table, row = default_table(), db.get(Setting, "rates")
    if row:
        saved = json.loads(row.value)
        table["countries"].update(saved.pop("countries", {}))
        table.update(saved)
    return table


def quote(shipment_type: str, destination_country: str, weight_kg: float,
          length_cm=None, width_cm=None, height_cm=None, table: dict | None = None) -> dict:
    table = table or default_table()
    chargeable, dimensional = chargeable_weight(weight_kg, length_cm, width_cm, height_cm)
    if shipment_type == "domestic":
        per_kg, carriers = table["domestic_per_kg"], table["domestic"]
    else:
        per_kg = table["countries"].get(destination_country, table["default_per_kg"])
        carriers = table["international"]
    quotes = [
        {"carrier": c["name"], "transit": c["transit"], "price": round(chargeable * per_kg * c["multiplier"])}
        for c in carriers if c["active"]
    ]
    return {
        "chargeable_weight_kg": round(chargeable, 2),
        "dimensional_weight_kg": round(dimensional, 2),
        "quotes": quotes,
    }
