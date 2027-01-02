"""The customer's wallet. Courier bookings and store orders both pay from it, and every change is one line in its history."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Payment, User, WalletTransaction


def balance(db: Session, user_id: int) -> int:
    return int(db.scalar(select(func.coalesce(func.sum(WalletTransaction.amount), 0)).where(WalletTransaction.user_id == user_id)))


def lock(db: Session, user_id: int):
    """One payment from a wallet at a time, so the same money is never used twice. Call it before reading the balance."""
    db.scalar(select(User.id).where(User.id == user_id).with_for_update(key_share=True))


def take(db: Session, user_id: int, amount: int, ref: str, note: str):
    db.add(WalletTransaction(user_id=user_id, amount=-amount, note=note))
    db.add(Payment(awb=ref, amount=amount, method="wallet"))


def give_back(db: Session, user_id: int, amount: int, ref: str, note: str):
    db.add(WalletTransaction(user_id=user_id, amount=amount, note=note))
    db.add(Payment(awb=ref, type="refund", amount=amount, method="wallet", status="refunded"))
