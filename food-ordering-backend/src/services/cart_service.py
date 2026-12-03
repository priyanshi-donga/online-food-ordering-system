from decimal import Decimal
from typing import Tuple
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from src.models.cart import Cart, CartItem
from src.models.food import Food
from src.schemas.cart import CartResponse, CartItemResponse


class CartService:
    @staticmethod
    def get_or_create_cart(db: Session, user_id: int) -> Cart:
        """Finds or initializes the single active cart for a user."""
        cart = db.query(Cart).filter(Cart.user_id == user_id).first()
        if not cart:
            cart = Cart(user_id=user_id)
            db.add(cart)
            db.commit()
            db.refresh(cart)
        return cart

    @staticmethod
    def get_cart_response(db: Session, user_id: int) -> CartResponse:
        """
        Builds the complete cart response with server-calculated line totals
        and grand total using current database prices.
        """
        cart = CartService.get_or_create_cart(db, user_id)
        
        items_response = []
        grand_total = Decimal("0.00")
        total_items = 0

        for item in cart.items:
            # Check current food availability
            food = item.food
            if not food or food.is_deleted or not food.is_available:
                # Still show in cart or notify availability status
                pass
            
            # Use current DB food price to compute totals securely
            current_price = food.price if food else item.price
            line_total = (current_price * item.quantity).quantize(Decimal("0.01"))
            grand_total += line_total
            total_items += item.quantity

            items_response.append(
                CartItemResponse(
                    id=item.id,
                    food_id=item.food_id,
                    food_name=food.name if food else "Unknown Item",
                    price=current_price,
                    quantity=item.quantity,
                    item_total=line_total
                )
            )

        return CartResponse(
            id=cart.id,
            user_id=cart.user_id,
            items=items_response,
            grand_total=grand_total.quantize(Decimal("0.01")),
            total_items=total_items
        )

    @staticmethod
    def add_to_cart(db: Session, user_id: int, food_id: int, quantity: int = 1) -> CartResponse:
        """Adds a food item to user's cart or increments quantity if already present."""
        if quantity <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Quantity must be greater than zero."
            )

        food = db.query(Food).filter(Food.id == food_id, Food.is_deleted == False).first()
        if not food:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Food item not found or has been removed."
            )

        if not food.is_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"'{food.name}' is currently unavailable."
            )

        cart = CartService.get_or_create_cart(db, user_id)

        # Check if item already in cart
        existing_item = (
            db.query(CartItem)
            .filter(CartItem.cart_id == cart.id, CartItem.food_id == food_id)
            .first()
        )

        if existing_item:
            existing_item.quantity += quantity
            existing_item.price = food.price
        else:
            new_item = CartItem(
                cart_id=cart.id,
                food_id=food_id,
                quantity=quantity,
                price=food.price
            )
            db.add(new_item)

        db.commit()
        return CartService.get_cart_response(db, user_id)

    @staticmethod
    def update_cart_item(db: Session, user_id: int, cart_item_id: int, quantity: int) -> CartResponse:
        """Updates quantity for a specific cart item."""
        if quantity <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Quantity must be greater than zero. To remove, use delete."
            )

        cart = CartService.get_or_create_cart(db, user_id)
        item = (
            db.query(CartItem)
            .filter(CartItem.id == cart_item_id, CartItem.cart_id == cart.id)
            .first()
        )

        if not item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cart item not found in your cart."
            )

        # Verify availability
        food = item.food
        if not food or food.is_deleted or not food.is_available:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Item is no longer available."
            )

        item.quantity = quantity
        item.price = food.price
        db.commit()

        return CartService.get_cart_response(db, user_id)

    @staticmethod
    def remove_cart_item(db: Session, user_id: int, cart_item_id: int) -> CartResponse:
        """Removes a single item from the cart."""
        cart = CartService.get_or_create_cart(db, user_id)
        item = (
            db.query(CartItem)
            .filter(CartItem.id == cart_item_id, CartItem.cart_id == cart.id)
            .first()
        )

        if not item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Cart item not found in your cart."
            )

        db.delete(item)
        db.commit()
        return CartService.get_cart_response(db, user_id)

    @staticmethod
    def clear_cart(db: Session, user_id: int) -> CartResponse:
        """Clears all items from user's cart."""
        cart = CartService.get_or_create_cart(db, user_id)
        db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
        db.commit()
        return CartService.get_cart_response(db, user_id)


cart_service = CartService()
