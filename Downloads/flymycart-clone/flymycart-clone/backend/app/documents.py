"""Identity documents of senders. Saved encrypted, apart from the booking, and opened only in the admin panel."""
import base64
import hashlib
import re

from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException
from sqlalchemy.orm import Session

from .config import JWT_SECRET
from .models import Booking, BookingDocument

KINDS = {b"%PDF-": ("application/pdf", "pdf"), b"\x89PNG\r\n\x1a\n": ("image/png", "png"), b"\xff\xd8\xff": ("image/jpeg", "jpg")}


def _box() -> Fernet:
    return Fernet(base64.urlsafe_b64encode(hashlib.sha256(b"documents:" + JWT_SECRET.encode()).digest()))


def kind(data: bytes) -> tuple[str, str] | None:
    """Read from the content, because a file name or type can say anything"""
    return next((v for k, v in KINDS.items() if data.startswith(k)), None)


def save(db: Session, b: Booking, name: str, data: bytes):
    row = db.get(BookingDocument, b.id) or BookingDocument(booking_id=b.id)
    row.data = _box().encrypt(data)
    db.add(row)
    b.document_name = re.sub(r"[^\w. ()-]", "_", name).strip()[:150] or "document"


def load(db: Session, booking_id: int) -> tuple[bytes, str, str]:
    row = db.get(BookingDocument, booking_id)
    if row is None:
        raise HTTPException(404, "This booking has no document.")
    try:
        data = _box().decrypt(row.data)
    except InvalidToken:
        raise HTTPException(409, "This document cannot be opened, because the secret key of the server changed.")
    return data, *kind(data)


def remove(db: Session, b: Booking):
    if row := db.get(BookingDocument, b.id):
        db.delete(row)
        db.flush()
    b.document_name = ""
