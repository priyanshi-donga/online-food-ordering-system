from decimal import Decimal
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.models.food import Food
from src.models.category import Category
from src.models.user import User
from src.schemas.food import FoodCreate, FoodUpdate, FoodResponse
from src.schemas.common import MessageResponse, PaginatedResponse
from src.dependencies.auth import require_admin

router = APIRouter(prefix="/foods", tags=["Foods"])


@router.get("", response_model=PaginatedResponse[FoodResponse])
def list_foods(
    search: Optional[str] = Query(None, description="Search by food name or description"),
    category_id: Optional[int] = Query(None, description="Filter by category ID"),
    min_price: Optional[Decimal] = Query(None, ge=0, description="Minimum price filter"),
    max_price: Optional[Decimal] = Query(None, ge=0, description="Maximum price filter"),
    is_available: Optional[bool] = Query(None, description="Filter by availability"),
    sort: Optional[str] = Query(None, description="Sort order: 'price_asc' or 'price_desc'"),
    page: int = Query(1, ge=1, description="Page number"),
    size: int = Query(10, ge=1, le=100, description="Items per page"),
    include_deleted: bool = Query(False, description="Include soft-deleted foods (Admin only)"),
    db: Session = Depends(get_db)
):
    """
    Lists foods with rich filtering (search, category, price range, availability)
    and deterministic sorting (price_asc, price_desc) with pagination.
    """
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="min_price cannot be greater than max_price."
        )

    query = db.query(Food).join(Category, Food.category_id == Category.id)

    if not include_deleted:
        query = query.filter(Food.is_deleted == False, Category.is_active == True)

    if search:
        search_pattern = f"%{search.strip()}%"
        query = query.filter(
            (Food.name.ilike(search_pattern)) | (Food.description.ilike(search_pattern))
        )

    if category_id:
        query = query.filter(Food.category_id == category_id)

    if min_price is not None:
        query = query.filter(Food.price >= min_price)

    if max_price is not None:
        query = query.filter(Food.price <= max_price)

    if is_available is not None:
        query = query.filter(Food.is_available == is_available)

    # Sorting
    if sort == "price_asc":
        query = query.order_by(Food.price.asc(), Food.id.asc())
    elif sort == "price_desc":
        query = query.order_by(Food.price.desc(), Food.id.asc())
    else:
        query = query.order_by(Food.id.desc())

    total = query.count()
    foods = query.offset((page - 1) * size).limit(size).all()

    # Enrich with category_name
    items = []
    for f in foods:
        resp = FoodResponse.model_validate(f)
        resp.category_name = f.category.name if f.category else None
        items.append(resp)

    pages = (total + size - 1) // size if total > 0 else 0

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=pages
    )


@router.get("/{food_id}", response_model=FoodResponse)
def get_food(food_id: int, db: Session = Depends(get_db)):
    """Retrieves full details of a specific food item."""
    food = db.query(Food).filter(Food.id == food_id, Food.is_deleted == False).first()
    if not food:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Food item with ID {food_id} not found."
        )
    resp = FoodResponse.model_validate(food)
    resp.category_name = food.category.name if food.category else None
    return resp


@router.post("", response_model=FoodResponse, status_code=status.HTTP_201_CREATED)
def create_food(
    data: FoodCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Adds a new dish to the restaurant menu."""
    category = db.query(Category).filter(Category.id == data.category_id, Category.is_active == True).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Active category with ID {data.category_id} does not exist."
        )

    new_food = Food(
        category_id=data.category_id,
        name=data.name.strip(),
        description=data.description.strip() if data.description else None,
        price=data.price,
        image=data.image.strip() if data.image else None,
        is_available=data.is_available,
        is_deleted=False
    )
    db.add(new_food)
    db.commit()
    db.refresh(new_food)

    resp = FoodResponse.model_validate(new_food)
    resp.category_name = category.name
    return resp


@router.put("/{food_id}", response_model=FoodResponse)
def update_food(
    food_id: int,
    data: FoodUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Updates a dish's details, pricing, or availability."""
    food = db.query(Food).filter(Food.id == food_id, Food.is_deleted == False).first()
    if not food:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Food item with ID {food_id} not found."
        )

    if data.category_id is not None:
        cat = db.query(Category).filter(Category.id == data.category_id, Category.is_active == True).first()
        if not cat:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Active category with ID {data.category_id} not found."
            )
        food.category_id = data.category_id

    if data.name is not None and data.name.strip():
        food.name = data.name.strip()
    if data.description is not None:
        food.description = data.description.strip()
    if data.price is not None:
        food.price = data.price
    if data.image is not None:
        food.image = data.image.strip()
    if data.is_available is not None:
        food.is_available = data.is_available

    db.commit()
    db.refresh(food)

    resp = FoodResponse.model_validate(food)
    resp.category_name = food.category.name if food.category else None
    return resp


@router.delete("/{food_id}", response_model=MessageResponse)
def soft_delete_food(
    food_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Soft-deletes a dish from the menu."""
    food = db.query(Food).filter(Food.id == food_id, Food.is_deleted == False).first()
    if not food:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Food item with ID {food_id} not found."
        )

    food.is_deleted = True
    food.is_available = False
    db.commit()

    return MessageResponse(
        message=f"Food item '{food.name}' has been soft-deleted.",
        detail=f"ID: {food.id}"
    )
