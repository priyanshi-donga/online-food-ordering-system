from datetime import datetime
from decimal import Decimal
from typing import Optional, Dict, Any
from pydantic import BaseModel, ConfigDict
from src.models.enums import DeliveryStatus


class DeliveryResponse(BaseModel):
    id: int
    order_id: int
    delivery_boy_id: int
    delivery_boy_name: Optional[str] = None
    delivery_boy_phone: Optional[str] = None
    delivery_boy: Optional[Dict[str, Any]] = None
    status: DeliveryStatus
    delivery_status: Optional[DeliveryStatus] = None
    assigned_at: datetime
    accepted_at: Optional[datetime] = None
    picked_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    order_total: Optional[Decimal] = None
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    delivery_address: Optional[str] = None
    payment_method: Optional[str] = None
    payment_status: Optional[str] = None
    items_count: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)


class DeliveryStatusUpdate(BaseModel):
    status: DeliveryStatus


class DeliveryBoyAvailabilityUpdate(BaseModel):
    is_available: bool

