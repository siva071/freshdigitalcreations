"""Shopza products + orders. Payment is a placeholder (WhatsApp/COD) — Razorpay TODO."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Product, ShopzaOrder, ShopzaOrderItem, User
from ..schemas import OrderIn, OrderOut, ProductOut

router = APIRouter(prefix="/api/shopza", tags=["shopza"])


@router.get("/products", response_model=list[ProductOut])
def list_products(db: Session = Depends(get_db)):
    return db.scalars(select(Product).where(Product.is_active).order_by(Product.id)).all()


@router.post("/orders", response_model=OrderOut, status_code=201)
def create_order(body: OrderIn, user: User = Depends(get_current_user),
                 db: Session = Depends(get_db)):
    if body.payment_method not in ("whatsapp", "cod"):
        raise HTTPException(422, "payment_method must be 'whatsapp' or 'cod' for now.")
    items, total = [], 0
    for line in body.items:
        product = db.get(Product, line.product_id)
        if product is None or not product.is_active:
            raise HTTPException(404, f"Product {line.product_id} not found.")
        total += product.price * line.quantity  # server-side total, never trust client price
        items.append(ShopzaOrderItem(product_id=product.id, product_name=product.name,
                                     unit_price=product.price, quantity=line.quantity))
    order = ShopzaOrder(user_id=user.id, total=total, status="placed",
                        payment_status="pending", payment_method=body.payment_method,
                        delivery_country=body.delivery_country, note=body.note, items=items)
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


@router.get("/orders", response_model=list[OrderOut])
def my_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(
        select(ShopzaOrder).where(ShopzaOrder.user_id == user.id)
        .order_by(ShopzaOrder.id.desc())
    ).all()
