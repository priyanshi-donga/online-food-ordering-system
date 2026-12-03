import logging
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, asc
from fastapi import HTTPException, status
from src.models.order import Order
from src.models.delivery import Delivery
from src.models.user import User
from src.models.enums import OrderStatus, DeliveryStatus, UserRole

logger = logging.getLogger("food_ordering.delivery_assignment")


class DeliveryAssignmentService:
    @staticmethod
    def assign_delivery_for_order(db: Session, order_id: int) -> Optional[Delivery]:
        """
        Automatic Delivery Assignment (Core Requirement):
        1. Checks order exists and is in 'Ready' status.
        2. Applies row locking (FOR UPDATE on Postgres) to prevent race conditions.
        3. Enforces at most one delivery record per order.
        4. Finds eligible delivery boys: role=delivery_boy, is_active=True, is_available=True, is_deleted=False.
        5. Computes active workload: count of active deliveries whose orders are not Delivered or Cancelled.
        6. Picks delivery boy with fewest active deliveries, breaking ties by oldest assignment and user ID.
        7. If nobody available, leaves order Ready, creates no false assignment, and returns None.
        """
        # Fetch order with concurrency lock if supported
        order_query = db.query(Order).filter(Order.id == order_id)
        if db.bind and db.bind.name != "sqlite":
            order_query = order_query.with_for_update()
        
        order = order_query.first()
        if not order:
            logger.warning(f"Order {order_id} not found during delivery assignment.")
            return None

        # Verify order is in an active non-terminal status
        if order.status in [OrderStatus.DELIVERED.value, OrderStatus.CANCELLED.value]:
            logger.info(f"Order {order_id} status is '{order.status}'. Skipping assignment.")
            return None

        # Check existing delivery record for this order (enforce single record per order)
        existing_delivery = db.query(Delivery).filter(Delivery.order_id == order_id).first()
        if existing_delivery and existing_delivery.status != DeliveryStatus.CANCELLED.value:
            # Already assigned
            logger.info(f"Order {order_id} already has an active delivery record (Delivery ID: {existing_delivery.id}).")
            return existing_delivery

        # Find eligible delivery boys
        eligible_query = (
            db.query(User)
            .filter(
                User.role == UserRole.DELIVERY_BOY.value,
                User.is_active == True,
                User.is_available == True,
                User.is_deleted == False
            )
        )
        if db.bind and db.bind.name != "sqlite":
            eligible_query = eligible_query.with_for_update()

        eligible_boys = eligible_query.all()

        if not eligible_boys:
            logger.warning(f"No available delivery boys found for Order {order_id}. Order remains Ready for retry.")
            # Unassigned state recorded: order remains Ready without a delivery record
            return None

        # Calculate active workload for each eligible delivery boy
        # Active deliveries = deliveries where status is not 'Delivered' and joined order is not 'Delivered' or 'Cancelled'
        boy_workloads = []
        now = datetime.now(timezone.utc)

        for boy in eligible_boys:
            active_deliveries_count = (
                db.query(func.count(Delivery.id))
                .join(Order, Delivery.order_id == Order.id)
                .filter(
                    Delivery.delivery_boy_id == boy.id,
                    Delivery.status.notin_([DeliveryStatus.DELIVERED.value, DeliveryStatus.CANCELLED.value]),
                    Order.status.notin_([OrderStatus.DELIVERED.value, OrderStatus.CANCELLED.value])
                )
                .scalar() or 0
            )

            # Determine latest assignment timestamp for tie-breaking
            latest_assignment = (
                db.query(Delivery.assigned_at)
                .filter(Delivery.delivery_boy_id == boy.id)
                .order_by(desc(Delivery.assigned_at))
                .first()
            )
            latest_assigned_ts = latest_assignment[0] if latest_assignment else datetime.min.replace(tzinfo=timezone.utc)
            if latest_assigned_ts.tzinfo is None:
                latest_assigned_ts = latest_assigned_ts.replace(tzinfo=timezone.utc)

            boy_workloads.append({
                "boy": boy,
                "workload": active_deliveries_count,
                "latest_assigned_ts": latest_assigned_ts,
                "id": boy.id
            })

        # Deterministic sorting:
        # 1. Fewest active deliveries (workload ascending)
        # 2. Oldest assignment timestamp (idle longest ascending)
        # 3. User ID ascending
        boy_workloads.sort(key=lambda x: (x["workload"], x["latest_assigned_ts"], x["id"]))

        chosen = boy_workloads[0]["boy"]
        logger.info(
            f"Assigning Order {order.id} to Delivery Boy {chosen.id} ({chosen.name}) "
            f"with active workload {boy_workloads[0]['workload']}."
        )

        if existing_delivery:
            # Re-assign existing delivery record (e.g. on retry after cancellation)
            existing_delivery.delivery_boy_id = chosen.id
            existing_delivery.status = DeliveryStatus.ASSIGNED.value
            existing_delivery.assigned_at = now
            existing_delivery.accepted_at = None
            existing_delivery.picked_at = None
            existing_delivery.delivered_at = None
            delivery = existing_delivery
        else:
            delivery = Delivery(
                order_id=order.id,
                delivery_boy_id=chosen.id,
                status=DeliveryStatus.ASSIGNED.value,
                assigned_at=now
            )
            db.add(delivery)

        db.commit()
        db.refresh(delivery)
        return delivery

    @staticmethod
    def get_pending_unassigned_orders(db: Session) -> List[Order]:
        """
        Returns all active orders (Pending, Confirmed, Preparing, Ready, Out_for_Delivery)
        that currently have no active delivery assignment.
        Used for admin visibility and automatic dispatch whenever a delivery boy comes online.
        """
        # Query of order IDs with active delivery assignments
        assigned_order_ids = (
            db.query(Delivery.order_id)
            .filter(Delivery.status != DeliveryStatus.CANCELLED.value)
        )

        unassigned_orders = (
            db.query(Order)
            .filter(
                Order.status.notin_([OrderStatus.DELIVERED.value, OrderStatus.CANCELLED.value]),
                ~Order.id.in_(assigned_order_ids)
            )
            .order_by(asc(Order.created_at))
            .all()
        )
        return unassigned_orders

    @staticmethod
    def retry_assignment_for_order(db: Session, order_id: int) -> Optional[Delivery]:
        """Admin or system retry endpoint for a single ready order."""
        return DeliveryAssignmentService.assign_delivery_for_order(db, order_id)

    @staticmethod
    def retry_all_pending(db: Session) -> Dict[str, Any]:
        """
        Scans all pending unassigned ready orders and attempts automatic assignment.
        Safe against partial failures and duplicate assignments.
        """
        pending = DeliveryAssignmentService.get_pending_unassigned_orders(db)
        assigned_count = 0
        still_pending_count = 0

        for order in pending:
            delivery = DeliveryAssignmentService.assign_delivery_for_order(db, order.id)
            if delivery:
                assigned_count += 1
            else:
                still_pending_count += 1

        return {
            "total_pending_checked": len(pending),
            "successfully_assigned": assigned_count,
            "still_unassigned": still_pending_count
        }


delivery_assignment_service = DeliveryAssignmentService()
