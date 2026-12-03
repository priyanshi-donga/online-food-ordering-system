from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, ConfigDict
from src.models.enums import OrderStatus, PaymentStatus, PaymentMethod
from src.schemas.address import AddressResponse
from src.schemas.payment import PaymentResponse
from src.schemas.delivery import DeliveryResponse


class OrderCreate(BaseModel):
    address_id: int
    payment_method: PaymentMethod = PaymentMethod.COD


class OrderItemResponse(BaseModel):
    id: int
    food_id: int
    food_name: str
    quantity: int
    price: Decimal
    item_total: Decimal

    model_config = ConfigDict(from_attributes=True)


class OrderResponse(BaseModel):
    id: int
    user_id: int
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    user_phone: Optional[str] = None
    user: Optional[dict] = None
    address_id: int
    total_amount: Decimal
    status: OrderStatus
    payment_status: PaymentStatus
    created_at: datetime
    updated_at: datetime
    items: List[OrderItemResponse] = []
    order_items: List[OrderItemResponse] = []
    payment: Optional[PaymentResponse] = None
    delivery: Optional[DeliveryResponse] = None
    address: Optional[AddressResponse] = None
    delivery_address_snapshot: Optional[dict] = None

    model_config = ConfigDict(from_attributes=True)


class OrderStatusUpdate(BaseModel):
    status: OrderStatus
