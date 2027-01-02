"""Offers, vendor applications, enquiries."""
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_admin
from ..coupons import discount_of
from ..models import Enquiry, Offer, User, VendorApplication
from ..schemas import (
    EnquiryIn, MessageOut, OfferOut, OfferValidateIn, OfferValidateOut,
    VendorApplicationOut, VendorApplyIn,
)

router = APIRouter(prefix="/api", tags=["misc"])


@router.get("/offers", response_model=list[OfferOut])
def list_offers(db: Session = Depends(get_db)):
    return db.scalars(select(Offer).where(Offer.is_active).order_by(Offer.id)).all()


@router.post("/offers/validate", response_model=OfferValidateOut)
def validate_offer(body: OfferValidateIn, db: Session = Depends(get_db)):
    code = body.code.strip().upper()
    off, problem, c = discount_of(db, code, body.amount or 1000)  # without an amount, only say if the code works
    off = off if body.amount else 0
    percent = 0 if c is None or problem else c.discount_percent if isinstance(c, Offer) else c.discount_value if c.discount_type == "percent" else 0
    return OfferValidateOut(valid=not problem, code=code, discount_percent=percent, discount_amount=off, final_amount=body.amount - off,
                            message=problem or (f"{percent}% off applied." if percent else f"₹{off} off applied."))


@router.post("/vendor/apply", response_model=MessageOut, status_code=201)
def vendor_apply(body: VendorApplyIn, db: Session = Depends(get_db)):
    application = VendorApplication(**body.model_dump())
    db.add(application)
    db.commit()
    db.refresh(application)
    return MessageOut(
        id=application.id,
        message="Application received. Our team will contact you on WhatsApp/email.",
    )


@router.get("/vendor/applications", response_model=list[VendorApplicationOut])
def vendor_applications(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    return db.scalars(
        select(VendorApplication).order_by(VendorApplication.id.desc())
    ).all()


@router.post("/enquiries", response_model=MessageOut, status_code=201)
def create_enquiry(body: EnquiryIn, db: Session = Depends(get_db)):
    enquiry = Enquiry(**body.model_dump())
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)
    return MessageOut(id=enquiry.id, message="Enquiry received. We will get back to you soon.")
