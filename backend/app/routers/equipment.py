"""Equipment API endpoints"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import EquipmentItem, EquipmentType
from schemas import EquipmentItemCreate, EquipmentItemUpdate, EquipmentItemResponse, EquipmentTypeResponse

router = APIRouter()


@router.get("/items", response_model=list[EquipmentItemResponse])
async def list_equipment_items(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """List all equipment items"""
    items = db.query(EquipmentItem).offset(skip).limit(limit).all()
    return items


@router.get("/items/{item_id}", response_model=EquipmentItemResponse)
async def get_equipment_item(
    item_id: int,
    db: Session = Depends(get_db),
):
    """Get equipment item by ID"""
    item = db.query(EquipmentItem).filter(EquipmentItem.item_id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Equipment item not found")
    return item


@router.post("/items", response_model=EquipmentItemResponse)
async def create_equipment_item(
    item: EquipmentItemCreate,
    db: Session = Depends(get_db),
):
    """Create new equipment item"""
    db_item = EquipmentItem(**item.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item


@router.put("/items/{item_id}", response_model=EquipmentItemResponse)
async def update_equipment_item(
    item_id: int,
    item_update: EquipmentItemUpdate,
    db: Session = Depends(get_db),
):
    """Update equipment item"""
    db_item = db.query(EquipmentItem).filter(EquipmentItem.item_id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Equipment item not found")

    for key, value in item_update.model_dump(exclude_unset=True).items():
        setattr(db_item, key, value)

    db.commit()
    db.refresh(db_item)
    return db_item


@router.delete("/items/{item_id}")
async def delete_equipment_item(
    item_id: int,
    db: Session = Depends(get_db),
):
    """Delete equipment item"""
    db_item = db.query(EquipmentItem).filter(EquipmentItem.item_id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Equipment item not found")

    db.delete(db_item)
    db.commit()
    return {"status": "success"}


@router.get("/types", response_model=list[EquipmentTypeResponse])
async def list_equipment_types(
    db: Session = Depends(get_db),
):
    """List all equipment types"""
    types = db.query(EquipmentType).all()
    return types
