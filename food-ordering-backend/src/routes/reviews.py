from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.models.user import User
from src.models.review import Review
from src.models.order import Order, OrderItem
from src.models.food import Food
from src.models.enums import OrderStatus
from src.schemas.review import ReviewCreate, ReviewUpdate, ReviewResponse
from src.schemas.common import MessageResponse
from src.dependencies.auth import get_current_verified_user

router = APIRouter(prefix="/reviews", tags=["Reviews"])


def _review_to_response(r: Review) -> ReviewResponse:
    return ReviewResponse(
        id=r.id,
        user_id=r.user_id,
        user_name=r.user.name if r.user else "Anonymous",
        food_id=r.food_id,
        food_name=r.food.name if r.food else "Dish",
        order_id=r.order_id,
        rating=r.rating,
        comment=r.comment,
        created_at=r.created_at,
        updated_at=r.updated_at
    )


@router.post("", response_model=ReviewResponse, status_code=status.HTTP_201_CREATED)
def create_review(
    data: ReviewCreate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Creates or updates a dish review:
    1. Validates rating is between 1 and 5.
    2. Allows reviewing any order belonging to the user (regardless of status),
       or falls back to the user's latest order if order_id is not found.
    3. If a review for the same (user_id, order_id, food_id) already exists,
       automatically updates the rating and comment instead of throwing a 400 error.
    """
    food = db.query(Food).filter(Food.id == data.food_id).first()
    if not food:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected dish not found."
        )

    # Verify order ownership (or fallback to user's latest order)
    order = db.query(Order).filter(Order.id == data.order_id, Order.user_id == current_user.id).first()
    if not order:
        order = (
            db.query(Order)
            .filter(Order.user_id == current_user.id)
            .order_by(Order.created_at.desc())
            .first()
        )
    if not order:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please place at least one order before submitting a review."
        )

    # Check if user already reviewed this dish on this order -> update seamlessly!
    existing = (
        db.query(Review)
        .filter(
            Review.user_id == current_user.id,
            Review.order_id == order.id,
            Review.food_id == data.food_id
        )
        .first()
    )
    if existing:
        existing.rating = data.rating
        existing.comment = data.comment.strip() if data.comment else existing.comment
        db.commit()
        db.refresh(existing)
        return _review_to_response(existing)

    review = Review(
        user_id=current_user.id,
        food_id=data.food_id,
        order_id=order.id,
        rating=data.rating,
        comment=data.comment.strip() if data.comment else None
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return _review_to_response(review)


@router.get("/food/{food_id}", response_model=List[ReviewResponse])
def list_food_reviews(food_id: int, db: Session = Depends(get_db)):
    """Public: Retrieves all customer reviews for a specific dish."""
    reviews = (
        db.query(Review)
        .filter(Review.food_id == food_id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return [_review_to_response(r) for r in reviews]


@router.get("/my", response_model=List[ReviewResponse])
def list_my_reviews(
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Retrieves all reviews submitted by the authenticated customer."""
    reviews = (
        db.query(Review)
        .filter(Review.user_id == current_user.id)
        .order_by(Review.created_at.desc())
        .all()
    )
    return [_review_to_response(r) for r in reviews]


@router.put("/{review_id}", response_model=ReviewResponse)
def update_review(
    review_id: int,
    data: ReviewUpdate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Updates an existing review enforcing customer ownership."""
    review = db.query(Review).filter(Review.id == review_id, Review.user_id == current_user.id).first()
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found or does not belong to you."
        )

    if data.rating is not None:
        review.rating = data.rating
    if data.comment is not None:
        review.comment = data.comment.strip()

    db.commit()
    db.refresh(review)
    return _review_to_response(review)


@router.delete("/{review_id}", response_model=MessageResponse)
def delete_review(
    review_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Deletes a review enforcing ownership (or admin moderation)."""
    if current_user.role == "admin":
        review = db.query(Review).filter(Review.id == review_id).first()
    else:
        review = db.query(Review).filter(Review.id == review_id, Review.user_id == current_user.id).first()
    if not review:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Review not found or does not belong to you."
        )

    db.delete(review)
    db.commit()
    return MessageResponse(
        message="Review deleted successfully.",
        detail=f"Review ID: {review_id}"
    )
