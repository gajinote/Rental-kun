"""Address Location API endpoints"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import AddressLocation, EquipmentItem, Loan
from schemas import AddressLocationCreate, AddressLocationUpdate, AddressLocationResponse

router = APIRouter()


@router.get("", response_model=list[AddressLocationResponse])
async def list_locations(db: Session = Depends(get_db)):
    return db.query(AddressLocation).all()


@router.get("/{location_id}", response_model=AddressLocationResponse)
async def get_location(location_id: int, db: Session = Depends(get_db)):
    loc = db.query(AddressLocation).filter(AddressLocation.location_id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found")
    return loc


@router.post("", response_model=AddressLocationResponse, status_code=201)
async def create_location(data: AddressLocationCreate, db: Session = Depends(get_db)):
    loc = AddressLocation(**data.model_dump())
    db.add(loc)
    db.commit()
    db.refresh(loc)
    return loc


@router.put("/{location_id}", response_model=AddressLocationResponse)
async def update_location(location_id: int, data: AddressLocationUpdate, db: Session = Depends(get_db)):
    loc = db.query(AddressLocation).filter(AddressLocation.location_id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(loc, key, value)
    db.commit()
    db.refresh(loc)
    return loc


@router.delete("/{location_id}")
async def delete_location(location_id: int, db: Session = Depends(get_db)):
    loc = db.query(AddressLocation).filter(AddressLocation.location_id == location_id).first()
    if not loc:
        raise HTTPException(status_code=404, detail="Location not found")
    in_use = (
        db.query(EquipmentItem).filter(EquipmentItem.home_location_id == location_id).first()
        or db.query(Loan).filter(
            (Loan.pickup_location_id == location_id) | (Loan.return_location_id == location_id)
        ).first()
    )
    if in_use:
        raise HTTPException(status_code=409, detail="Cannot delete location that is in use")
    db.delete(loc)
    db.commit()
    return {"status": "success"}
