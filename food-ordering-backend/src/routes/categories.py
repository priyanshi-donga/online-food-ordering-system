from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.models.category import Category
from src.models.user import User
from src.schemas.category import CategoryCreate, CategoryUpdate, CategoryResponse
from src.schemas.common import MessageResponse
from src.dependencies.auth import require_admin

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=List[CategoryResponse])
def list_categories(
    include_inactive: bool = Query(False, description="Include inactive categories (Admin default)"),
    db: Session = Depends(get_db)
):
    """Lists categories for customers and menu display."""
    query = db.query(Category)
    if not include_inactive:
        query = query.filter(Category.is_active == True)
    return query.order_by(Category.name.asc()).all()


@router.get("/{category_id}", response_model=CategoryResponse)
def get_category(category_id: int, db: Session = Depends(get_db)):
    """Retrieves a single category by ID."""
    category = db.query(Category).filter(Category.id == category_id).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category with ID {category_id} not found."
        )
    return category


@router.post("", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
def create_category(
    data: CategoryCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Creates a new menu category."""
    clean_name = data.name.strip()
    existing = db.query(Category).filter(Category.name.ilike(clean_name)).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"A category named '{clean_name}' already exists."
        )

    cat = Category(
        name=clean_name,
        description=data.description.strip() if data.description else None,
        is_active=data.is_active
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int,
    data: CategoryUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Updates category details."""
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category with ID {category_id} not found."
        )

    if data.name is not None:
        clean_name = data.name.strip()
        dup = db.query(Category).filter(Category.name.ilike(clean_name), Category.id != category_id).first()
        if dup:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Another category named '{clean_name}' already exists."
            )
        cat.name = clean_name

    if data.description is not None:
        cat.description = data.description.strip()

    if data.is_active is not None:
        cat.is_active = data.is_active

    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/{category_id}", response_model=MessageResponse)
def delete_or_deactivate_category(
    category_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Admin-only: Deactivates category."""
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Category with ID {category_id} not found."
        )

    cat.is_active = False
    db.commit()

    return MessageResponse(
        message=f"Category '{cat.name}' has been deactivated.",
        detail=f"ID: {cat.id}"
    )
