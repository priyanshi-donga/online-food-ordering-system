from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, and_
from src.database.database import get_db
from src.models.user import User
from src.models.order import Order
from src.models.delivery import Delivery
from src.models.payment import Payment
from src.models.review import Review
from src.models.enums import UserRole, OrderStatus, PaymentStatus, DeliveryStatus
from src.schemas.admin import (
    DashboardStats,
    AdminPendingAssignmentItem,
    AdminRoleUpdateRequest,
    AdminUserStatusUpdateRequest,
    AdminUserAvailabilityUpdateRequest,
    AdminCreateUserRequest,
    AdminManualAssignRequest,
)
from src.schemas.user import UserResponse
from src.schemas.order import OrderResponse, OrderStatusUpdate
from src.schemas.review import ReviewResponse
from src.schemas.common import MessageResponse, PaginatedResponse
from src.dependencies.auth import require_admin
from src.services.order_service import order_service
from src.services.delivery_assignment_service import delivery_assignment_service
from src.routes.orders import _build_order_response
from src.routes.reviews import _review_to_response
from src.utils.security import hash_password

router = APIRouter(prefix="/admin", tags=["Admin Operations"])


@router.get("/dashboard", response_model=DashboardStats)
def get_dashboard_statistics(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin Dashboard: Live operational and financial metrics."""
    total_users = db.query(User).filter(User.is_deleted == False).count()
    total_customers = db.query(User).filter(User.role == UserRole.USER.value, User.is_deleted == False).count()
    total_delivery_boys = db.query(User).filter(User.role == UserRole.DELIVERY_BOY.value, User.is_deleted == False).count()
    active_delivery_boys = db.query(User).filter(
        User.role == UserRole.DELIVERY_BOY.value,
        User.is_active == True,
        User.is_available == True,
        User.is_deleted == False
    ).count()

    total_orders = db.query(Order).count()
    pending_orders = db.query(Order).filter(
        Order.status.in_([OrderStatus.PENDING.value, OrderStatus.CONFIRMED.value, OrderStatus.PREPARING.value])
    ).count()

    # Total revenue from successfully paid orders
    total_revenue_result = (
        db.query(func.coalesce(func.sum(Order.total_amount), 0))
        .filter(Order.payment_status == PaymentStatus.SUCCESS.value)
        .scalar()
    )
    total_revenue = Decimal(str(total_revenue_result or "0.00")).quantize(Decimal("0.01"))

    # Unassigned orders in 'Ready' status
    unassigned_count = len(delivery_assignment_service.get_pending_unassigned_orders(db))

    return DashboardStats(
        total_users=total_users,
        total_customers=total_customers,
        total_delivery_boys=total_delivery_boys,
        total_orders=total_orders,
        total_revenue=total_revenue,
        pending_orders=pending_orders,
        active_delivery_boys=active_delivery_boys,
        unassigned_ready_orders=unassigned_count
    )


@router.get("/users", response_model=PaginatedResponse[UserResponse])
def list_users(
    role: Optional[UserRole] = Query(None, description="Filter by user role"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    search: Optional[str] = Query(None, description="Search by name or email"),
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Search, filter, and paginate through system users."""
    query = db.query(User)

    if role:
        query = query.filter(User.role == role.value)
    if is_active is not None:
        query = query.filter(User.is_active == is_active)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter((User.name.ilike(pattern)) | (User.email.ilike(pattern)))

    total = query.count()
    users = query.order_by(User.id.desc()).offset((page - 1) * size).limit(size).all()
    pages = (total + size - 1) // size if total > 0 else 0

    return PaginatedResponse(
        items=[UserResponse.model_validate(u) for u in users],
        total=total,
        page=page,
        size=size,
        pages=pages
    )


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user_by_id(
    user_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: View detailed user profile."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return UserResponse.model_validate(user)


@router.put("/users/{user_id}/status", response_model=UserResponse)
def set_user_status(
    user_id: int,
    data: AdminUserStatusUpdateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Block or unblock a user account."""
    if user_id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admin cannot deactivate their own account."
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    user.is_active = data.is_active
    db.commit()
    db.refresh(user)
    if user.is_active and user.is_available and user.role == UserRole.DELIVERY_BOY.value:
        try:
            delivery_assignment_service.retry_all_pending(db)
        except Exception:
            pass
    return UserResponse.model_validate(user)


@router.put("/users/{user_id}/availability", response_model=UserResponse)
def set_user_availability_by_admin(
    user_id: int,
    data: AdminUserAvailabilityUpdateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Toggle a delivery boy's Online / Offline availability and auto-assign waiting orders."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    user.is_available = data.is_available
    db.commit()
    db.refresh(user)

    if user.is_available and user.is_active and user.role == UserRole.DELIVERY_BOY.value:
        try:
            delivery_assignment_service.retry_all_pending(db)
        except Exception:
            pass

    return UserResponse.model_validate(user)


@router.put("/users/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: int,
    data: AdminRoleUpdateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Controlled role assignment (user, admin, delivery_boy)."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    user.role = data.role.value
    db.commit()
    db.refresh(user)
    return UserResponse.model_validate(user)


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user_by_admin(
    data: AdminCreateUserRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Directly create a verified user, delivery boy, or admin account."""
    existing = db.query(User).filter(User.email == data.email.lower().strip()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )
    new_user = User(
        name=data.name.strip(),
        email=data.email.lower().strip(),
        password_hash=hash_password(data.password),
        phoneno=data.phoneno.strip() if data.phoneno else None,
        role=data.role.value,
        is_verified=True,
        is_active=True,
        is_available=data.is_available if data.role == UserRole.DELIVERY_BOY else False,
        is_deleted=False,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    if new_user.role == UserRole.DELIVERY_BOY.value and new_user.is_available and new_user.is_active:
        try:
            delivery_assignment_service.retry_all_pending(db)
        except Exception:
            pass
    return UserResponse.model_validate(new_user)


@router.get("/orders", response_model=PaginatedResponse[OrderResponse])
def list_all_orders(
    order_status: Optional[OrderStatus] = Query(None, description="Filter by order status"),
    status_alias: Optional[OrderStatus] = Query(None, alias="status", description="Filter by order status"),
    payment_status: Optional[PaymentStatus] = Query(None, description="Filter by payment status"),
    user_id: Optional[int] = Query(None, description="Filter by customer user ID"),
    delivery_boy_id: Optional[int] = Query(None, description="Filter by delivery boy user ID"),
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    limit: Optional[int] = Query(None, ge=1, le=100),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Search and filter all restaurant orders."""
    try:
        delivery_assignment_service.retry_all_pending(db)
    except Exception:
        pass
    query = db.query(Order)
    effective_status = order_status or status_alias
    effective_size = limit or size

    if effective_status:
        query = query.filter(Order.status == effective_status.value)
    if payment_status:
        query = query.filter(Order.payment_status == payment_status.value)
    if user_id:
        query = query.filter(Order.user_id == user_id)
    if delivery_boy_id:
        query = query.join(Delivery, Order.id == Delivery.order_id).filter(
            Delivery.delivery_boy_id == delivery_boy_id
        )

    total = query.count()
    orders = query.order_by(desc(Order.created_at)).offset((page - 1) * effective_size).limit(effective_size).all()
    pages = (total + effective_size - 1) // effective_size if total > 0 else 0

    return PaginatedResponse(
        items=[_build_order_response(o) for o in orders],
        total=total,
        page=page,
        size=effective_size,
        pages=pages
    )


@router.get("/orders/{order_id}", response_model=OrderResponse)
def get_admin_order_details(
    order_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Retrieve complete order details."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")
    return _build_order_response(order)


@router.put("/orders/{order_id}/status", response_model=OrderResponse)
def update_order_status_by_admin(
    order_id: int,
    data: OrderStatusUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin: Advance or update order status.
    NOTE: When status is set to 'Ready', automatic delivery assignment is triggered!
    """
    order = order_service.update_order_status(db, order_id, data.status)
    return _build_order_response(order)


@router.post("/orders/{order_id}/cancel", response_model=OrderResponse)
def cancel_order_by_admin(
    order_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Cancel any non-delivered order."""
    order = order_service.cancel_order(db, order_id, user_id=None, reason="Cancelled by Admin")
    return _build_order_response(order)


@router.post("/orders/{order_id}/return-payment", response_model=OrderResponse)
def return_payment_by_admin(
    order_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Process payment return / refund for a cancelled order."""
    order = order_service.return_order_payment(db, order_id, user_id=None, reason="Payment returned by Admin")
    return _build_order_response(order)


@router.get("/delivery/pending-assignments", response_model=List[AdminPendingAssignmentItem])
def list_pending_delivery_assignments(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin: Lists all active orders that are waiting for delivery boy availability.
    Automatically assigns any waiting order if an online delivery boy is now available!
    """
    try:
        delivery_assignment_service.retry_all_pending(db)
    except Exception:
        pass
    unassigned_orders = delivery_assignment_service.get_pending_unassigned_orders(db)
    items = []
    for o in unassigned_orders:
        address_str = f"{o.address.address}, {o.address.city} - {o.address.pincode}" if o.address else "N/A"
        items.append(
            AdminPendingAssignmentItem(
                order_id=o.id,
                user_id=o.user_id,
                user_name=o.user.name if o.user else "Customer",
                total_amount=o.total_amount,
                delivery_address=address_str,
                status=o.status,
                payment_status=o.payment_status,
                created_at=o.created_at
            )
        )
    return items


@router.post("/delivery/retry-assignments")
def retry_all_pending_assignments(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin: Triggers automatic delivery assignment retry for all unassigned ready orders.
    """
    result = delivery_assignment_service.retry_all_pending(db)
    return {
        "message": "Retry assignment completed.",
        "details": result
    }


@router.post("/delivery/retry/{order_id}", response_model=OrderResponse)
def retry_order_assignment(
    order_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """
    Admin: Triggers automatic delivery assignment retry for a specific order.
    """
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    delivery = delivery_assignment_service.retry_assignment_for_order(db, order_id)
    if not delivery:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No delivery boys are currently available. Order remains in Ready state."
        )

    db.refresh(order)
    return _build_order_response(order)


@router.post("/orders/{order_id}/assign-delivery", response_model=OrderResponse)
def manual_assign_delivery_boy(
    order_id: int,
    data: AdminManualAssignRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Manually assign or reassign a delivery boy to an order."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    boy = db.query(User).filter(
        User.id == data.delivery_boy_id,
        User.role == UserRole.DELIVERY_BOY.value,
        User.is_deleted == False
    ).first()
    if not boy:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Delivery boy not found.")

    now = datetime.now(timezone.utc)
    if order.delivery:
        order.delivery.delivery_boy_id = boy.id
        if order.delivery.status == DeliveryStatus.CANCELLED.value:
            order.delivery.status = DeliveryStatus.ASSIGNED.value
        order.delivery.assigned_at = now
    else:
        delivery = Delivery(
            order_id=order.id,
            delivery_boy_id=boy.id,
            status=DeliveryStatus.ASSIGNED.value,
            assigned_at=now
        )
        db.add(delivery)

    db.commit()
    db.refresh(order)
    return _build_order_response(order)


@router.get("/reviews", response_model=List[ReviewResponse])
def list_all_reviews_admin(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin: Retrieve all customer reviews across all dishes."""
    reviews = db.query(Review).order_by(Review.created_at.desc()).all()
    return [_review_to_response(r) for r in reviews]

