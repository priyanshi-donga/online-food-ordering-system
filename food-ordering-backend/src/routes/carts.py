from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.models.user import User
from src.schemas.cart import CartResponse, CartItemAdd, CartItemUpdate
from src.schemas.common import MessageResponse
from src.services.cart_service import cart_service
from src.dependencies.auth import get_current_verified_user

router = APIRouter(prefix="/cart", tags=["Cart"])


@router.get("", response_model=CartResponse)
def view_cart(
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Retrieves the user's active cart.
    Line totals and grand total are always calculated server-side from active database food prices.
    """
    return cart_service.get_cart_response(db, current_user.id)


@router.post("/items", response_model=CartResponse, status_code=status.HTTP_201_CREATED)
def add_item_to_cart(
    data: CartItemAdd,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Adds a food item to user's cart or increments quantity if already present.
    Validates food availability and positive quantity.
    """
    return cart_service.add_to_cart(db, current_user.id, data.food_id, data.quantity)


@router.put("/items/{item_id}", response_model=CartResponse)
def update_cart_item_quantity(
    item_id: int,
    data: CartItemUpdate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Updates quantity of an item in the user's cart."""
    return cart_service.update_cart_item(db, current_user.id, item_id, data.quantity)


@router.delete("/items/{item_id}", response_model=CartResponse)
def remove_cart_item(
    item_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Removes a specific item from the cart."""
    return cart_service.remove_cart_item(db, current_user.id, item_id)


@router.delete("", response_model=CartResponse)
def clear_cart(
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Clears all items from the user's active cart."""
    return cart_service.clear_cart(db, current_user.id)
