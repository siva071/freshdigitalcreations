"""Razorpay Standard Checkout. The keys come from Admin > Payments; the secret is stored encrypted and never leaves the server."""
import base64
import hashlib
import hmac
import json

import httpx
from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException
from sqlalchemy.orm import Session

from .config import JWT_SECRET
from .models import Setting

API = "https://api.razorpay.com/v1"


def keys(db: Session) -> tuple[str, str, str] | None:
    """(key id, secret, business name), or None when online payment is not set up"""
    row = db.get(Setting, "razorpay")
    s = json.loads(row.value) if row else {}
    if not s.get("key_id") or not s.get("secret"):
        return None
    box = Fernet(base64.urlsafe_b64encode(hashlib.sha256(b"payments:" + JWT_SECRET.encode()).digest()))
    try:
        return s["key_id"], box.decrypt(s["secret"].encode()).decode(), s.get("business_name", "")
    except InvalidToken:
        return None


def _call(db: Session, method: str, path: str, body: dict | None = None) -> dict:
    k = keys(db)
    if not k:
        raise HTTPException(409, "Online payment is not available right now. Choose another way to pay.")
    try:
        r = httpx.request(method, API + path, auth=k[:2], json=body, timeout=12)
    except httpx.HTTPError:
        raise HTTPException(502, "The payment service did not answer. You have not been charged. Try again.")
    if r.status_code != 200:
        raise HTTPException(502, "The payment service refused the request. You have not been charged. Choose another way to pay.")
    return r.json()


def create_order(db: Session, order_id: int, rupees: int) -> str:
    return _call(db, "POST", "/orders", {"amount": rupees * 100, "currency": "INR", "receipt": f"shop-{order_id}", "payment_capture": 1})["id"]


def signature_ok(db: Session, gateway_order: str, payment_id: str, signature: str) -> bool:
    k = keys(db)
    return bool(k) and hmac.compare_digest(hmac.new(k[1].encode(), f"{gateway_order}|{payment_id}".encode(), hashlib.sha256).hexdigest(), signature)


def captured_payment(db: Session, gateway_order: str, rupees: int) -> str:
    """Payment ID when the full amount has arrived, otherwise an empty text"""
    for p in _call(db, "GET", f"/orders/{gateway_order}/payments").get("items", []):
        if p.get("status") == "captured" and p.get("amount") == rupees * 100 and p.get("currency") == "INR":
            return p["id"]
    return ""
