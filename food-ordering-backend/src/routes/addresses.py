from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from src.database.database import get_db
from src.models.user import User
from src.schemas.address import AddressCreate, AddressUpdate, AddressResponse
from src.schemas.common import MessageResponse
from src.services.address_service import address_service
from src.dependencies.auth import get_current_verified_user

router = APIRouter(prefix="/addresses", tags=["Addresses"])


@router.post("", response_model=AddressResponse, status_code=status.HTTP_201_CREATED)
def create_address(
    data: AddressCreate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """
    Creates a new delivery address for the authenticated user.
    Enforces delivery scope inside Surat, Gujarat.
    """
    return address_service.create_address(db, current_user.id, data)


@router.get("", response_model=List[AddressResponse])
def list_my_addresses(
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Lists all saved addresses belonging to the authenticated user."""
    return address_service.list_user_addresses(db, current_user.id)


@router.get("/{address_id}", response_model=AddressResponse)
def get_address(
    address_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Retrieves an address ensuring ownership."""
    return address_service.get_address_by_id(db, address_id, current_user.id)


@router.put("/{address_id}", response_model=AddressResponse)
def update_address(
    address_id: int,
    data: AddressUpdate,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Updates an address verifying ownership and Surat delivery scope."""
    return address_service.update_address(db, address_id, current_user.id, data)


@router.delete("/{address_id}", response_model=MessageResponse)
def delete_address(
    address_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Deletes an address with ownership enforcement."""
    address_service.delete_address(db, address_id, current_user.id)
    return MessageResponse(
        message="Address deleted successfully.",
        detail=f"Address ID: {address_id}"
    )


@router.put("/{address_id}/default", response_model=AddressResponse)
def set_default_address(
    address_id: int,
    current_user: User = Depends(get_current_verified_user),
    db: Session = Depends(get_db)
):
    """Marks an address as default for future checkout."""
    return address_service.set_default_address(db, address_id, current_user.id)
