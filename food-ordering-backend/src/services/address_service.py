from typing import List, Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from src.config import settings
from src.models.address import Address
from src.schemas.address import AddressCreate, AddressUpdate


class AddressService:
    @staticmethod
    def validate_delivery_scope(city: str, state: str, pincode: str) -> None:
        """
        Validates that an address is within the configured delivery area (Surat, Gujarat).
        Configurable via settings.
        """
        if city.strip().lower() != settings.DELIVERY_CITY.strip().lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Delivery is currently only available in {settings.DELIVERY_CITY}. Received city: '{city}'."
            )

        if state.strip().lower() != settings.DELIVERY_STATE.strip().lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Delivery is currently only available in {settings.DELIVERY_STATE}. Received state: '{state}'."
            )

        # If specific pincodes are configured, validate against them
        if settings.DELIVERY_PINCODES:
            clean_pincode = pincode.strip()
            # Allow matching either exact pin in list or Surat prefix 395
            if clean_pincode not in settings.DELIVERY_PINCODES and not clean_pincode.startswith("395"):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Pincode '{pincode}' is outside our active delivery area in {settings.DELIVERY_CITY}."
                )

    @staticmethod
    def create_address(db: Session, user_id: int, data: AddressCreate) -> Address:
        """Creates a new address for the user, validating delivery scope."""
        AddressService.validate_delivery_scope(data.city, data.state, data.pincode)

        # If set as default or this is the user's first address, handle default flags
        existing_count = db.query(Address).filter(Address.user_id == user_id).count()
        is_default = data.is_default or (existing_count == 0)

        if is_default:
            db.query(Address).filter(Address.user_id == user_id).update({"is_default": False})

        new_addr = Address(
            user_id=user_id,
            address=data.address,
            city=data.city,
            state=data.state,
            pincode=data.pincode,
            is_default=is_default
        )
        db.add(new_addr)
        db.commit()
        db.refresh(new_addr)
        return new_addr

    @staticmethod
    def list_user_addresses(db: Session, user_id: int) -> List[Address]:
        """Returns all addresses for a user ordered by default first."""
        return (
            db.query(Address)
            .filter(Address.user_id == user_id)
            .order_by(Address.is_default.desc(), Address.id.desc())
            .all()
        )

    @staticmethod
    def get_address_by_id(db: Session, address_id: int, user_id: int) -> Address:
        """Retrieves an address ensuring ownership."""
        addr = db.query(Address).filter(Address.id == address_id, Address.user_id == user_id).first()
        if not addr:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Address not found or does not belong to you."
            )
        return addr

    @staticmethod
    def update_address(db: Session, address_id: int, user_id: int, data: AddressUpdate) -> Address:
        """Updates an address verifying ownership and delivery scope."""
        addr = AddressService.get_address_by_id(db, address_id, user_id)

        city = data.city if data.city is not None else addr.city
        state = data.state if data.state is not None else addr.state
        pincode = data.pincode if data.pincode is not None else addr.pincode

        AddressService.validate_delivery_scope(city, state, pincode)

        if data.is_default is True:
            db.query(Address).filter(Address.user_id == user_id).update({"is_default": False})
            addr.is_default = True
        elif data.is_default is False:
            addr.is_default = False

        if data.address is not None:
            addr.address = data.address
        if data.city is not None:
            addr.city = data.city
        if data.state is not None:
            addr.state = data.state
        if data.pincode is not None:
            addr.pincode = data.pincode

        db.commit()
        db.refresh(addr)
        return addr

    @staticmethod
    def delete_address(db: Session, address_id: int, user_id: int) -> None:
        """Deletes an address with ownership enforcement."""
        addr = AddressService.get_address_by_id(db, address_id, user_id)
        db.delete(addr)
        db.commit()

    @staticmethod
    def set_default_address(db: Session, address_id: int, user_id: int) -> Address:
        """Sets a specified address as default."""
        addr = AddressService.get_address_by_id(db, address_id, user_id)
        db.query(Address).filter(Address.user_id == user_id).update({"is_default": False})
        addr.is_default = True
        db.commit()
        db.refresh(addr)
        return addr


address_service = AddressService()
