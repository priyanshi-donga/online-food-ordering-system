from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class FoodBase(BaseModel):
    category_id: int
    name: str = Field(..., min_length=2, max_length=150)
    description: Optional[str] = None
    price: Decimal = Field(..., gt=0, decimal_places=2)
    image: Optional[str] = None
    is_available: bool = True


class FoodCreate(FoodBase):
    pass


class FoodUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = Field(None, min_length=2, max_length=150)
    description: Optional[str] = None
    price: Optional[Decimal] = Field(None, gt=0, decimal_places=2)
    image: Optional[str] = None
    is_available: Optional[bool] = None


class FoodResponse(FoodBase):
    id: int
    is_deleted: bool
    created_at: datetime
    updated_at: datetime
    category_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
