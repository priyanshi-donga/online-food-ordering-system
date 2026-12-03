from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.models.user import User
from src.models.payment import Payment
from src.models.enums import PaymentMethod
from src.schemas.payment import (
    PaymentResponse,
    PaymentInitiateResponse,
    PaymentWebhookPayload,
)
from src.schemas.common import MessageResponse
from src.services.payment_service import payment_service
from src.services.order_service import order_service
from src.dependencies.auth import get_current_verified_user, require_staff_or_admin

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.get("/{order_id}", response_model=PaymentResponse)
def get_payment_details(
    order_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Retrieves payment details for an order ensuring ownership or staff privileges."""
    order = order_service.get_order_by_id(
        db, order_id, user_id=current_user.id if current_user.role == "user" else None
    )
    if not order.payment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No payment record found for this order."
        )
    return PaymentResponse.model_validate(order.payment)


@router.post("/{order_id}/initiate", response_model=PaymentInitiateResponse)
def initiate_payment(
    order_id: int,
    method: PaymentMethod = PaymentMethod.COD,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Initiates payment for an order.
    Returns clear 'gateway_not_configured' information if online payment credentials are not setup,
    without pretending that fake online transactions work.
    """
    order = order_service.get_order_by_id(db, order_id, user_id=current_user.id)
    return payment_service.initiate_payment(db, order, method)


@router.post("/webhook", response_model=PaymentResponse)
def payment_webhook(
    payload: PaymentWebhookPayload,
    db: Session = Depends(get_db)
):
    """
    External payment gateway webhook endpoint.
    Verifies cryptographic signature before marking online transactions successful.
    """
    return PaymentResponse.model_validate(
        payment_service.verify_webhook_and_update(db, payload)
    )


@router.post("/{order_id}/cod-collect", response_model=PaymentResponse)
def mark_cod_collected(
    order_id: int,
    current_user: User = Depends(require_staff_or_admin),
    db: Session = Depends(get_db)
):
    """
    Authorized process: Delivery Boy upon order handoff or Admin marks COD as collected.
    """
    return PaymentResponse.model_validate(
        payment_service.record_cod_collection(db, order_id)
    )
