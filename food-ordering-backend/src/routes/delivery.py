from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.models.user import User
from src.models.delivery import Delivery
from src.models.order import Order
from src.models.payment import Payment
from src.models.enums import DeliveryStatus, OrderStatus, PaymentStatus, PaymentMethod
from src.schemas.delivery import (
    DeliveryResponse,
    DeliveryBoyAvailabilityUpdate,
)
from src.schemas.order import OrderResponse
from src.schemas.user import UserResponse
from src.schemas.common import MessageResponse
from src.dependencies.auth import require_delivery_boy
from src.routes.orders import _build_order_response
from src.services.delivery_assignment_service import delivery_assignment_service

router = APIRouter(prefix="/delivery", tags=["Delivery Boy"])


def _delivery_to_response(d: Delivery) -> DeliveryResponse:
    boy = d.delivery_boy
    order = d.order
    addr_str = None
    if order and order.address:
        addr_str = f"{order.address.address}, {order.address.city} - {order.address.pincode}"
    return DeliveryResponse(
        id=d.id,
        order_id=d.order_id,
        delivery_boy_id=d.delivery_boy_id,
        delivery_boy_name=boy.name if boy else None,
        delivery_boy_phone=boy.phoneno if boy else None,
        delivery_boy={
            "id": boy.id,
            "name": boy.name,
            "email": boy.email,
            "phoneno": boy.phoneno,
        } if boy else None,
        status=d.status,
        delivery_status=d.status,
        assigned_at=d.assigned_at,
        accepted_at=d.accepted_at,
        picked_at=d.picked_at,
        delivered_at=d.delivered_at,
        order_total=order.total_amount if order else None,
        customer_name=order.user.name if (order and order.user) else None,
        customer_phone=order.user.phoneno if (order and order.user) else None,
        delivery_address=addr_str,
        payment_method=order.payment.payment_method if (order and order.payment) else "COD",
        payment_status=order.payment_status if order else None,
        items_count=len(order.items) if (order and order.items) else 0,
    )


@router.get("/profile", response_model=UserResponse)
def get_delivery_boy_profile(
    current_boy: User = Depends(require_delivery_boy)
):
    """Retrieves Delivery Boy's own profile and availability state."""
    return UserResponse.model_validate(current_boy)


@router.put("/availability", response_model=UserResponse)
def toggle_availability(
    data: DeliveryBoyAvailabilityUpdate,
    current_boy: User = Depends(require_delivery_boy),
    db: Session = Depends(get_db)
):
    """
    Toggles availability for receiving new automatic deliveries.
    When a delivery boy turns Online (is_available=True), any unassigned active orders
    are immediately auto-assigned!
    """
    current_boy.is_available = data.is_available
    db.commit()
    db.refresh(current_boy)

    if current_boy.is_available and current_boy.is_active:
        try:
            delivery_assignment_service.retry_all_pending(db)
        except Exception:
            pass

    return UserResponse.model_validate(current_boy)


@router.get("/assigned-orders", response_model=List[OrderResponse])
def list_active_assigned_orders(
    current_boy: User = Depends(require_delivery_boy),
    db: Session = Depends(get_db)
):
    """Lists currently active (non-delivered, non-cancelled) deliveries assigned to this delivery boy."""
    # If this delivery boy is online, auto-assign any waiting orders first!
    if current_boy.is_available and current_boy.is_active:
        try:
            delivery_assignment_service.retry_all_pending(db)
        except Exception:
            pass

    deliveries = (
        db.query(Delivery)
        .filter(
            Delivery.delivery_boy_id == current_boy.id,
            Delivery.status.notin_([DeliveryStatus.DELIVERED.value, DeliveryStatus.CANCELLED.value])
        )
        .order_by(Delivery.assigned_at.desc())
        .all()
    )
    return [_build_order_response(d.order) for d in deliveries if d.order]


@router.get("/history", response_model=List[DeliveryResponse])
def list_delivery_history(
    current_boy: User = Depends(require_delivery_boy),
    db: Session = Depends(get_db)
):
    """Lists complete delivery assignment history for this delivery boy."""
    deliveries = (
        db.query(Delivery)
        .filter(Delivery.delivery_boy_id == current_boy.id)
        .order_by(Delivery.assigned_at.desc())
        .all()
    )
    return [_delivery_to_response(d) for d in deliveries]


@router.post("/{delivery_id}/accept", response_model=DeliveryResponse)
def accept_delivery(
    delivery_id: int,
    current_boy: User = Depends(require_delivery_boy),
    db: Session = Depends(get_db)
):
    """Delivery Boy accepts assigned delivery."""
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id,
        Delivery.delivery_boy_id == current_boy.id
    ).first()

    if not delivery:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned delivery not found or does not belong to you."
        )

    if delivery.status != DeliveryStatus.ASSIGNED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot accept delivery from current status '{delivery.status}'."
        )

    now = datetime.now(timezone.utc)
    delivery.status = DeliveryStatus.ACCEPTED.value
    delivery.accepted_at = now
    db.commit()
    db.refresh(delivery)
    return _delivery_to_response(delivery)


@router.post("/{delivery_id}/pick-up", response_model=DeliveryResponse)
def mark_picked_up(
    delivery_id: int,
    current_boy: User = Depends(require_delivery_boy),
    db: Session = Depends(get_db)
):
    """Delivery Boy marks order picked up from restaurant."""
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id,
        Delivery.delivery_boy_id == current_boy.id
    ).first()

    if not delivery:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned delivery not found or does not belong to you."
        )

    if delivery.status not in [DeliveryStatus.ASSIGNED.value, DeliveryStatus.ACCEPTED.value]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot pick up delivery from status '{delivery.status}'."
        )

    now = datetime.now(timezone.utc)
    delivery.status = DeliveryStatus.PICKED_UP.value
    delivery.picked_at = now

    # Synchronize order status
    if delivery.order:
        delivery.order.status = OrderStatus.OUT_FOR_DELIVERY.value

    db.commit()
    db.refresh(delivery)
    return _delivery_to_response(delivery)


@router.post("/{delivery_id}/out-for-delivery", response_model=DeliveryResponse)
def mark_out_for_delivery(
    delivery_id: int,
    current_boy: User = Depends(require_delivery_boy),
    db: Session = Depends(get_db)
):
    """Delivery Boy marks out for delivery to customer."""
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id,
        Delivery.delivery_boy_id == current_boy.id
    ).first()

    if not delivery:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned delivery not found or does not belong to you."
        )

    if delivery.status not in [DeliveryStatus.ACCEPTED.value, DeliveryStatus.PICKED_UP.value]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot set out for delivery from status '{delivery.status}'."
        )

    delivery.status = DeliveryStatus.OUT_FOR_DELIVERY.value
    if delivery.order:
        delivery.order.status = OrderStatus.OUT_FOR_DELIVERY.value

    db.commit()
    db.refresh(delivery)
    return _delivery_to_response(delivery)


@router.post("/{delivery_id}/delivered", response_model=DeliveryResponse)
def mark_delivered(
    delivery_id: int,
    current_boy: User = Depends(require_delivery_boy),
    db: Session = Depends(get_db)
):
    """
    Delivery Boy completes delivery:
    1. Sets delivered_at timestamp.
    2. Sets delivery status to Delivered.
    3. Updates order status to Delivered.
    4. If COD, records payment collection as Success.
    """
    delivery = db.query(Delivery).filter(
        Delivery.id == delivery_id,
        Delivery.delivery_boy_id == current_boy.id
    ).first()

    if not delivery:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned delivery not found or does not belong to you."
        )

    if delivery.status in [DeliveryStatus.DELIVERED.value, DeliveryStatus.CANCELLED.value]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Delivery already in terminal status '{delivery.status}'."
        )

    now = datetime.now(timezone.utc)
    delivery.status = DeliveryStatus.DELIVERED.value
    delivery.delivered_at = now

    order = delivery.order
    if order:
        order.status = OrderStatus.DELIVERED.value
        # If COD, payment is now collected
        if order.payment and order.payment.payment_method == PaymentMethod.COD.value:
            order.payment.status = PaymentStatus.SUCCESS.value
            order.payment_status = PaymentStatus.SUCCESS.value

    db.commit()
    db.refresh(delivery)
    return _delivery_to_response(delivery)
