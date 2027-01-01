"""Offers, vendor applications, enquiries."""
from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_admin
from ..coupons import coupon_discount
from ..models import Coupon, Enquiry, Offer, User, VendorApplication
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
    offer = db.scalar(select(Offer).where(Offer.code == code, Offer.is_active))
    if offer is None:
        coupon = db.scalar(select(Coupon).where(Coupon.code == code))
        if coupon is not None:
            discount, problem = coupon_discount(coupon, body.amount)
            return OfferValidateOut(valid=not problem, code=code, discount_amount=discount, final_amount=body.amount - discount,
                                    discount_percent=coupon.discount_value if coupon.discount_type == "percent" and not problem else 0,
                                    message=problem or f"₹{discount} off applied.")
        return OfferValidateOut(valid=False, code=code, message="This offer code is not valid.")
    today = date.today().isoformat()
    if (offer.valid_from and today < offer.valid_from) or (offer.valid_to and today > offer.valid_to):
        return OfferValidateOut(
            valid=False, code=code,
            message=f"This offer is valid from {offer.valid_from} to {offer.valid_to}.",
        )
    discount = round(body.amount * offer.discount_percent / 100)
    return OfferValidateOut(
        valid=True, code=code, discount_percent=offer.discount_percent,
        discount_amount=discount, final_amount=body.amount - discount,
        message=f"{offer.discount_percent}% off applied.",
    )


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
