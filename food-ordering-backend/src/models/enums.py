from enum import Enum


class UserRole(str, Enum):
    USER = "user"
    ADMIN = "admin"
    DELIVERY_BOY = "delivery_boy"


class OTPPurpose(str, Enum):
    REGISTRATION = "registration"
    PASSWORD_RESET = "password_reset"


class OrderStatus(str, Enum):
    PENDING = "Pending"
    CONFIRMED = "Confirmed"
    PREPARING = "Preparing"
    READY = "Ready"
    OUT_FOR_DELIVERY = "Out_for_Delivery"
    DELIVERED = "Delivered"
    CANCELLED = "Cancelled"


class PaymentStatus(str, Enum):
    PENDING = "Pending"
    SUCCESS = "Success"
    FAILED = "Failed"
    REFUNDED = "Refunded"


class PaymentMethod(str, Enum):
    COD = "COD"
    UPI = "UPI"
    CARD = "CARD"


class DeliveryStatus(str, Enum):
    ASSIGNED = "Assigned"
    ACCEPTED = "Accepted"
    PICKED_UP = "Picked_Up"
    OUT_FOR_DELIVERY = "Out_for_Delivery"
    DELIVERED = "Delivered"
    CANCELLED = "Cancelled"
