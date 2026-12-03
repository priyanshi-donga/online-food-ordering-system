from typing import List, Optional
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.models.user import User
from src.models.order import Order
from src.models.enums import OrderStatus
from src.schemas.order import OrderCreate, OrderResponse, OrderItemResponse
from src.schemas.common import MessageResponse, PaginatedResponse
from src.schemas.address import AddressResponse
from src.schemas.payment import PaymentResponse
from src.schemas.delivery import DeliveryResponse
from src.services.order_service import order_service
from src.services.delivery_assignment_service import delivery_assignment_service
from src.dependencies.auth import get_current_verified_user

router = APIRouter(prefix="/orders", tags=["Orders"])


def _build_order_response(order: Order) -> OrderResponse:
    """Helper to assemble full nested order response."""
    items = [
        OrderItemResponse(
            id=i.id,
            food_id=i.food_id,
            food_name=i.food.name if i.food else "Unknown Dish",
            quantity=i.quantity,
            price=i.price,
            item_total=(i.price * i.quantity)
        )
        for i in order.items
    ]
    addr_resp = AddressResponse.model_validate(order.address) if order.address else None
    addr_snapshot = None
    if order.address:
        addr_snapshot = {
            "id": order.address.id,
            "address": order.address.address,
            "house_no": order.address.address,
            "street": "",
            "area": order.address.city,
            "city": order.address.city,
            "state": order.address.state,
            "pincode": order.address.pincode,
        }

    pay_resp = None
    if order.payment:
        pay_resp = PaymentResponse(
            id=order.payment.id,
            order_id=order.payment.order_id,
            payment_method=order.payment.payment_method,
            amount=order.payment.amount,
            transaction_id=order.payment.transaction_id,
            status=order.payment.status,
            payment_status=order.payment.status,
            created_at=order.payment.created_at,
        )

    deliv_resp = None
    if order.delivery:
        boy = order.delivery.delivery_boy
        addr_str = f"{order.address.address}, {order.address.city} - {order.address.pincode}" if order.address else "Surat, Gujarat"
        deliv_resp = DeliveryResponse(
            id=order.delivery.id,
            order_id=order.delivery.order_id,
            delivery_boy_id=order.delivery.delivery_boy_id,
            delivery_boy_name=boy.name if boy else None,
            delivery_boy_phone=boy.phoneno if boy else None,
            delivery_boy={
                "id": boy.id,
                "name": boy.name,
                "email": boy.email,
                "phoneno": boy.phoneno,
            } if boy else None,
            status=order.delivery.status,
            delivery_status=order.delivery.status,
            assigned_at=order.delivery.assigned_at,
            accepted_at=order.delivery.accepted_at,
            picked_at=order.delivery.picked_at,
            delivered_at=order.delivery.delivered_at,
            order_total=order.total_amount,
            customer_name=order.user.name if order.user else None,
            customer_phone=order.user.phoneno if order.user else None,
            delivery_address=addr_str,
            payment_method=order.payment.payment_method if order.payment else "COD",
            payment_status=order.payment_status,
            items_count=len(items),
        )

    user_dict = None
    if order.user:
        user_dict = {
            "id": order.user.id,
            "name": order.user.name,
            "email": order.user.email,
            "phoneno": order.user.phoneno,
        }

    return OrderResponse(
        id=order.id,
        user_id=order.user_id,
        user_name=order.user.name if order.user else None,
        user_email=order.user.email if order.user else None,
        user_phone=order.user.phoneno if order.user else None,
        user=user_dict,
        address_id=order.address_id,
        total_amount=order.total_amount,
        status=order.status,
        payment_status=order.payment_status,
        created_at=order.created_at,
        updated_at=order.updated_at,
        items=items,
        order_items=items,
        address=addr_resp,
        delivery_address_snapshot=addr_snapshot,
        payment=pay_resp,
        delivery=deliv_resp
    )


@router.post("", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
def checkout_order(
    data: OrderCreate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Creates an order from the user's active cart.
    Freezes item prices, computes server totals, validates Surat delivery scope,
    initializes payment, and clears cart transactionally.
    """
    order = order_service.create_order_from_cart(db, current_user.id, data)
    return _build_order_response(order)


@router.get("", response_model=PaginatedResponse[OrderResponse])
def list_my_orders(
    status_filter: Optional[OrderStatus] = Query(None, description="Filter by order status"),
    status_alias: Optional[OrderStatus] = Query(None, alias="status", description="Alias for status_filter"),
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=50),
    limit: Optional[int] = Query(None, ge=1, le=50),
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Lists order history for the authenticated customer."""
    try:
        delivery_assignment_service.retry_all_pending(db)
    except Exception:
        pass
    effective_status = status_filter or status_alias
    effective_size = limit or size
    orders, total = order_service.list_user_orders(
        db, current_user.id, status_filter=effective_status, page=page, size=effective_size
    )
    items = [_build_order_response(o) for o in orders]
    pages = (total + effective_size - 1) // effective_size if total > 0 else 0

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        size=effective_size,
        pages=pages
    )


@router.get("/{order_id}", response_model=OrderResponse)
def get_order_details(
    order_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Retrieves full order details ensuring ownership."""
    order = order_service.get_order_by_id(db, order_id, user_id=current_user.id)
    if not order.delivery and order.status not in [OrderStatus.DELIVERED.value, OrderStatus.CANCELLED.value]:
        try:
            delivery_assignment_service.assign_delivery_for_order(db, order.id)
            db.refresh(order)
        except Exception:
            pass
    return _build_order_response(order)


@router.get("/{order_id}/status")
def get_order_status(
    order_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Fast status polling endpoint for tracking an order in real-time."""
    order = order_service.get_order_by_id(db, order_id, user_id=current_user.id)
    delivery_status = order.delivery.status if order.delivery else None
    return {
        "order_id": order.id,
        "status": order.status,
        "payment_status": order.payment_status,
        "delivery_status": delivery_status,
        "updated_at": order.updated_at
    }


@router.post("/{order_id}/cancel", response_model=OrderResponse)
def cancel_order(
    order_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Cancels an order for the customer (or admin).
    """
    uid = current_user.id if current_user.role == "user" else None
    order = order_service.cancel_order(db, order_id, uid)
    return _build_order_response(order)


@router.post("/{order_id}/return-payment", response_model=OrderResponse)
def return_order_payment(
    order_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Processes payment return / refund for a cancelled order.
    """
    uid = current_user.id if current_user.role == "user" else None
    order = order_service.return_order_payment(db, order_id, uid)
    return _build_order_response(order)
