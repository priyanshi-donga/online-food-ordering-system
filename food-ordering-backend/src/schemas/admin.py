from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, ConfigDict
from src.models.enums import OrderStatus, PaymentStatus, UserRole


class DashboardStats(BaseModel):
    total_users: int
    total_customers: int
    total_delivery_boys: int
    total_orders: int
    total_revenue: Decimal
    pending_orders: int
    active_delivery_boys: int
    unassigned_ready_orders: int


class AdminPendingAssignmentItem(BaseModel):
    order_id: int
    user_id: int
    user_name: str
    total_amount: Decimal
    delivery_address: str
    status: OrderStatus
    payment_status: PaymentStatus
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AdminRoleUpdateRequest(BaseModel):
    role: UserRole


class AdminUserStatusUpdateRequest(BaseModel):
    is_active: bool


class AdminUserAvailabilityUpdateRequest(BaseModel):
    is_available: bool


class AdminCreateUserRequest(BaseModel):
    name: str
    email: str
    password: str
    phoneno: Optional[str] = None
    role: UserRole = UserRole.DELIVERY_BOY
    is_available: bool = True


class AdminManualAssignRequest(BaseModel):
    delivery_boy_id: int

