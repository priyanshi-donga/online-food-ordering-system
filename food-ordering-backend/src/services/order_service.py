from datetime import datetime, timezone
from decimal import Decimal
from typing import List, Optional, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import desc
from fastapi import HTTPException, status
from src.models.order import Order, OrderItem
from src.models.cart import Cart, CartItem
from src.models.food import Food
from src.models.address import Address
from src.models.payment import Payment
from src.models.enums import OrderStatus, PaymentStatus, PaymentMethod, DeliveryStatus
from src.schemas.order import OrderCreate
from src.services.address_service import address_service
from src.services.payment_service import payment_service
from src.services.delivery_assignment_service import delivery_assignment_service


# Legal status progression map (Admin can advance step-by-step or jump forward)
ALLOWED_ORDER_TRANSITIONS = {
    OrderStatus.PENDING: [
        OrderStatus.CONFIRMED,
        OrderStatus.PREPARING,
        OrderStatus.READY,
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
        OrderStatus.CANCELLED,
    ],
    OrderStatus.CONFIRMED: [
        OrderStatus.PREPARING,
        OrderStatus.READY,
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
        OrderStatus.CANCELLED,
    ],
    OrderStatus.PREPARING: [
        OrderStatus.READY,
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
        OrderStatus.CANCELLED,
    ],
    OrderStatus.READY: [
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
        OrderStatus.CANCELLED,
    ],
    OrderStatus.OUT_FOR_DELIVERY: [
        OrderStatus.DELIVERED,
        OrderStatus.CANCELLED,
    ],
    OrderStatus.DELIVERED: [],
    OrderStatus.CANCELLED: [],
}


class OrderService:
    @staticmethod
    def create_order_from_cart(db: Session, user_id: int, data: OrderCreate) -> Order:
        """
        Creates an order from the user's active cart within a database transaction:
        1. Validates address exists, belongs to user, and is within Surat delivery scope.
        2. Validates cart has items and every food item is currently active and available.
        3. Freezes prices at order creation time directly from current Food database prices.
        4. Calculates server-side total amount (never trusting client numbers).
        5. Creates Order, OrderItems, and Payment records.
        6. Clears the cart only after successful persistence.
        """
        # Validate delivery address
        address = db.query(Address).filter(Address.id == data.address_id, Address.user_id == user_id).first()
        if not address:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Selected address was not found or does not belong to you."
            )
        address_service.validate_delivery_scope(address.city, address.state, address.pincode)

        # Retrieve cart
        cart = db.query(Cart).filter(Cart.user_id == user_id).first()
        if not cart or not cart.items:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Your cart is empty. Please add items before placing an order."
            )

        # Validate items and compute server-side totals
        total_amount = Decimal("0.00")
        items_to_create = []

        for item in cart.items:
            food = db.query(Food).filter(Food.id == item.food_id, Food.is_deleted == False).first()
            if not food:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Item with ID {item.food_id} no longer exists."
                )
            if not food.is_available:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"'{food.name}' is currently marked unavailable."
                )

            # Freeze price at current database price
            frozen_price = food.price
            line_total = (frozen_price * item.quantity).quantize(Decimal("0.01"))
            total_amount += line_total

            items_to_create.append({
                "food_id": food.id,
                "quantity": item.quantity,
                "price": frozen_price
            })

        # Transaction block for atomic creation
        try:
            is_online_paid = data.payment_method in (PaymentMethod.UPI, PaymentMethod.CARD)
            initial_pay_status = (
                PaymentStatus.SUCCESS.value if is_online_paid else PaymentStatus.PENDING.value
            )

            new_order = Order(
                user_id=user_id,
                address_id=address.id,
                total_amount=total_amount.quantize(Decimal("0.01")),
                status=OrderStatus.PENDING.value,
                payment_status=initial_pay_status
            )
            db.add(new_order)
            db.flush()  # Obtain new_order.id

            # Create OrderItems with frozen prices
            for itm in items_to_create:
                order_item = OrderItem(
                    order_id=new_order.id,
                    food_id=itm["food_id"],
                    quantity=itm["quantity"],
                    price=itm["price"]
                )
                db.add(order_item)

            tx_id = (
                f"{data.payment_method.value}-SR{new_order.id}-{int(datetime.now(timezone.utc).timestamp())}"
                if is_online_paid
                else None
            )

            # Initialize Payment record
            payment = Payment(
                order_id=new_order.id,
                payment_method=data.payment_method.value,
                amount=total_amount.quantize(Decimal("0.01")),
                transaction_id=tx_id,
                status=initial_pay_status
            )
            db.add(payment)

            # Clear cart only after items and order are created
            db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()

            db.commit()
            db.refresh(new_order)

            # Immediately auto-assign any online delivery boy as soon as the order is placed!
            try:
                delivery_assignment_service.assign_delivery_for_order(db, new_order.id)
                db.refresh(new_order)
            except Exception:
                pass

            return new_order
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Order creation failed: {str(e)}"
            )

    @staticmethod
    def get_order_by_id(db: Session, order_id: int, user_id: Optional[int] = None) -> Order:
        """Retrieves an order with ownership verification (if user_id provided)."""
        query = db.query(Order).filter(Order.id == order_id)
        if user_id is not None:
            query = query.filter(Order.user_id == user_id)
        
        order = query.first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found or you do not have permission to access it."
            )
        return order

    @staticmethod
    def list_user_orders(
        db: Session,
        user_id: int,
        status_filter: Optional[OrderStatus] = None,
        page: int = 1,
        size: int = 10
    ) -> Tuple[List[Order], int]:
        """Lists orders for the authenticated customer with pagination and optional filter."""
        query = db.query(Order).filter(Order.user_id == user_id)
        if status_filter:
            query = query.filter(Order.status == status_filter.value)
        
        total = query.count()
        orders = query.order_by(desc(Order.created_at)).offset((page - 1) * size).limit(size).all()
        return orders, total

    @staticmethod
    def cancel_order(db: Session, order_id: int, user_id: Optional[int] = None, reason: str = "Customer requested cancellation") -> Order:
        """
        Cancels an order if not already Delivered or Cancelled.
        Payment can then be returned via return_order_payment.
        """
        order = OrderService.get_order_by_id(db, order_id, user_id)

        if order.status in [OrderStatus.DELIVERED.value, OrderStatus.CANCELLED.value]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot cancel an order that is already '{order.status}'."
            )

        order.status = OrderStatus.CANCELLED.value

        # If delivery was assigned, cancel delivery record
        if order.delivery:
            order.delivery.status = DeliveryStatus.CANCELLED.value

        db.commit()
        db.refresh(order)
        return order

    @staticmethod
    def return_order_payment(db: Session, order_id: int, user_id: Optional[int] = None, reason: str = "Payment return requested") -> Order:
        """
        Processes payment return / refund for a cancelled order (by Customer or Admin).
        """
        order = OrderService.get_order_by_id(db, order_id, user_id)

        if order.status != OrderStatus.CANCELLED.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Order must be cancelled first before processing payment return."
            )

        payment_service.process_refund(db, order.id, reason=reason)
        db.refresh(order)
        return order

    @staticmethod
    def update_order_status(db: Session, order_id: int, new_status: OrderStatus) -> Order:
        """
        Admin / System order status transition with validation.
        When order becomes 'Ready', triggers automatic delivery assignment!
        """
        order = db.query(Order).filter(Order.id == order_id).first()
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Order {order_id} not found."
            )

        current_status = OrderStatus(order.status)
        allowed_next = ALLOWED_ORDER_TRANSITIONS.get(current_status, [])

        if new_status not in allowed_next and current_status != new_status:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Illegal order transition from '{current_status.value}' to '{new_status.value}'. "
                    f"Allowed transitions: {[s.value for s in allowed_next]}."
                )
            )

        order.status = new_status.value

        # Synchronize delivery and payment states when Admin updates status
        now = datetime.now(timezone.utc)
        if new_status == OrderStatus.CANCELLED:
            if order.delivery:
                order.delivery.status = DeliveryStatus.CANCELLED.value
        elif new_status == OrderStatus.OUT_FOR_DELIVERY:
            if order.delivery and order.delivery.status not in [
                DeliveryStatus.OUT_FOR_DELIVERY.value,
                DeliveryStatus.DELIVERED.value,
            ]:
                order.delivery.status = DeliveryStatus.OUT_FOR_DELIVERY.value
                if not order.delivery.picked_at:
                    order.delivery.picked_at = now
        elif new_status == OrderStatus.DELIVERED:
            if order.delivery:
                order.delivery.status = DeliveryStatus.DELIVERED.value
                order.delivery.delivered_at = now
            if order.payment and order.payment.payment_method == PaymentMethod.COD.value:
                order.payment.status = PaymentStatus.SUCCESS.value
                order.payment_status = PaymentStatus.SUCCESS.value

        db.commit()
        db.refresh(order)

        # Trigger automatic delivery assignment on any active order status if unassigned
        if new_status not in [OrderStatus.DELIVERED, OrderStatus.CANCELLED] and not order.delivery:
            delivery_assignment_service.assign_delivery_for_order(db, order.id)
            db.refresh(order)

        return order


order_service = OrderService()
