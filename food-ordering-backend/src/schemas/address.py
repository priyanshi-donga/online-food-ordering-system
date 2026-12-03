from datetime import datetime
from typing import Optional, Any
from pydantic import BaseModel, Field, ConfigDict, model_validator


class AddressBase(BaseModel):
    address: Optional[str] = Field(None, min_length=3)
    house_no: Optional[str] = None
    street: Optional[str] = None
    landmark: Optional[str] = None
    area: Optional[str] = None
    city: str = Field(..., min_length=2, max_length=100)
    state: str = Field(..., min_length=2, max_length=100)
    pincode: str = Field(..., min_length=4, max_length=20)
    is_default: bool = False

    @model_validator(mode="before")
    @classmethod
    def assemble_address(cls, data: Any):
        if isinstance(data, dict):
            addr = data.get("address")
            if not addr:
                parts = [
                    data.get("house_no"),
                    data.get("street"),
                    f"Near {data.get('landmark')}" if data.get("landmark") else None,
                    data.get("area")
                ]
                composed = ", ".join([str(p).strip() for p in parts if p and str(p).strip()])
                if composed:
                    data["address"] = composed
                elif not addr:
                    data["address"] = f"{data.get('city', 'Surat')}, {data.get('state', 'Gujarat')}"
        return data


class AddressCreate(AddressBase):
    pass


class AddressUpdate(BaseModel):
    address: Optional[str] = Field(None, min_length=5)
    city: Optional[str] = Field(None, min_length=2, max_length=100)
    state: Optional[str] = Field(None, min_length=2, max_length=100)
    pincode: Optional[str] = Field(None, min_length=4, max_length=20)
    is_default: Optional[bool] = None


class AddressResponse(AddressBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
