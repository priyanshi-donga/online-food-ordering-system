from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


class CartItemAdd(BaseModel):
    food_id: int
    quantity: int = Field(default=1, ge=1)


class CartItemUpdate(BaseModel):
    quantity: int = Field(..., ge=1)


class CartItemResponse(BaseModel):
    id: int
    food_id: int
    food_name: str
    price: Decimal
    quantity: int
    item_total: Decimal

    model_config = ConfigDict(from_attributes=True)


class CartResponse(BaseModel):
    id: int
    user_id: int
    items: List[CartItemResponse]
    grand_total: Decimal
    total_items: int

    model_config = ConfigDict(from_attributes=True)
