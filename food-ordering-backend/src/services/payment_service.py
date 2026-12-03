import hmac
import hashlib
from decimal import Decimal
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from src.config import settings
from src.models.payment import Payment
from src.models.order import Order
from src.models.enums import PaymentStatus, PaymentMethod, OrderStatus
from src.schemas.payment import PaymentInitiateResponse, PaymentWebhookPayload


class PaymentService:
    @staticmethod
    def is_gateway_configured() -> bool:
        """Returns True if an online payment provider and credentials are configured."""
        return bool(
            settings.PAYMENT_GATEWAY_PROVIDER
            and settings.PAYMENT_GATEWAY_KEY
            and settings.PAYMENT_GATEWAY_SECRET
        )

    @staticmethod
    def initiate_payment(db: Session, order: Order, method: PaymentMethod) -> PaymentInitiateResponse:
        """
        Initiates payment for an order.
        For COD, creates/updates the payment record as Pending.
        For Online (UPI / CARD), verifies gateway configuration and creates an initiation intent.
        """
        # Fetch or initialize payment record
        payment = db.query(Payment).filter(Payment.order_id == order.id).first()
        if not payment:
            payment = Payment(
                order_id=order.id,
                payment_method=method.value,
                amount=order.total_amount,
                status=PaymentStatus.PENDING.value
            )
            db.add(payment)
            db.commit()
            db.refresh(payment)

        if method == PaymentMethod.COD:
            return PaymentInitiateResponse(
                payment_id=payment.id,
                order_id=order.id,
                amount=payment.amount,
                payment_method=method,
                status=PaymentStatus(payment.status),
                note="Cash on Delivery selected. Payment will be collected upon delivery.",
                gateway_data=None
            )

        # Online payment requested (UPI or CARD)
        if not PaymentService.is_gateway_configured():
            # Return clear not-configured response as required
            return PaymentInitiateResponse(
                payment_id=payment.id,
                order_id=order.id,
                amount=payment.amount,
                payment_method=method,
                status=PaymentStatus.PENDING,
                note=(
                    f"Online payment gateway '{settings.PAYMENT_GATEWAY_PROVIDER or 'Unconfigured'}' "
                    f"is not active in this environment. Please configure PAYMENT_GATEWAY_KEY and "
                    f"PAYMENT_GATEWAY_SECRET in .env, or place order using Cash on Delivery (COD)."
                ),
                gateway_data={"status": "gateway_not_configured"}
            )

        # Provider is configured: generate real/mock intent payload
        gateway_data = {
            "provider": settings.PAYMENT_GATEWAY_PROVIDER,
            "key": settings.PAYMENT_GATEWAY_KEY,
            "order_id": order.id,
            "amount_in_cents": int(payment.amount * 100),
            "currency": "INR",
        }
        return PaymentInitiateResponse(
            payment_id=payment.id,
            order_id=order.id,
            amount=payment.amount,
            payment_method=method,
            status=PaymentStatus(payment.status),
            note="Payment intent initiated with configured provider.",
            gateway_data=gateway_data
        )

    @staticmethod
    def verify_webhook_and_update(
        db: Session,
        payload: PaymentWebhookPayload
    ) -> Payment:
        """
        Verifies gateway webhooks/signatures before marking online payments successful.
        """
        payment = db.query(Payment).filter(Payment.order_id == payload.order_id).first()
        if not payment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Payment for order {payload.order_id} not found."
            )

        # Signature verification if secret configured
        if settings.PAYMENT_WEBHOOK_SECRET:
            if not payload.signature:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Missing webhook signature."
                )
            expected_sig = hmac.new(
                settings.PAYMENT_WEBHOOK_SECRET.encode("utf-8"),
                f"{payload.order_id}:{payload.transaction_id}".encode("utf-8"),
                hashlib.sha256
            ).hexdigest()
            if not hmac.compare_digest(expected_sig, payload.signature):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Invalid webhook signature."
                )

        # Update payment
        payment.transaction_id = payload.transaction_id
        payment.status = payload.status.value

        # Synchronize order payment status
        order = payment.order
        if order:
            order.payment_status = payload.status.value

        db.commit()
        db.refresh(payment)
        return payment

    @staticmethod
    def record_cod_collection(db: Session, order_id: int) -> Payment:
        """
        Marks COD as collected/paid by an authorized process (delivery boy on delivery or admin).
        """
        payment = db.query(Payment).filter(Payment.order_id == order_id).first()
        if not payment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Payment record for order {order_id} not found."
            )

        payment.status = PaymentStatus.SUCCESS.value
        order = payment.order
        if order:
            order.payment_status = PaymentStatus.SUCCESS.value

        db.commit()
        db.refresh(payment)
        return payment

    @staticmethod
    def process_refund(db: Session, order_id: int, reason: str = "Order Cancelled") -> Payment:
        """
        Safely processes payment return / refund workflow for cancelled orders.
        """
        from datetime import datetime, timezone

        order = db.query(Order).filter(Order.id == order_id).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Order {order_id} not found."
            )

        payment = db.query(Payment).filter(Payment.order_id == order_id).first()
        if not payment:
            payment = Payment(
                order_id=order.id,
                payment_method=PaymentMethod.COD.value,
                amount=order.total_amount,
                status=PaymentStatus.REFUNDED.value,
                transaction_id=f"REFUND-SR{order.id}-{int(datetime.now(timezone.utc).timestamp())}",
            )
            db.add(payment)
        else:
            payment.status = PaymentStatus.REFUNDED.value
            if not payment.transaction_id or not str(payment.transaction_id).startswith("REFUND-"):
                payment.transaction_id = f"REFUND-SR{order.id}-{int(datetime.now(timezone.utc).timestamp())}"

        order.payment_status = PaymentStatus.REFUNDED.value

        db.commit()
        db.refresh(payment)
        return payment


payment_service = PaymentService()
