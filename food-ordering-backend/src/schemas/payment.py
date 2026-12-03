from datetime import datetime
from decimal import Decimal
from typing import Optional, Dict, Any
from pydantic import BaseModel, ConfigDict
from src.models.enums import PaymentStatus, PaymentMethod


class PaymentResponse(BaseModel):
    id: int
    order_id: int
    payment_method: PaymentMethod
    amount: Decimal
    transaction_id: Optional[str] = None
    status: PaymentStatus
    payment_status: Optional[PaymentStatus] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PaymentInitiateResponse(BaseModel):
    payment_id: int
    order_id: int
    amount: Decimal
    payment_method: PaymentMethod
    status: PaymentStatus
    note: str
    gateway_data: Optional[Dict[str, Any]] = None


class PaymentWebhookPayload(BaseModel):
    order_id: int
    transaction_id: str
    status: PaymentStatus
    signature: Optional[str] = None
