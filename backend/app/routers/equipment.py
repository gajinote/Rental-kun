"""Equipment API endpoints"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import EquipmentItem, EquipmentType
from schemas import EquipmentItemCreate, EquipmentItemUpdate, EquipmentItemResponse, EquipmentTypeCreate, EquipmentTypeUpdate, EquipmentTypeResponse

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


@router.get("/types/{type_id}", response_model=EquipmentTypeResponse)
async def get_equipment_type(
    type_id: int,
    db: Session = Depends(get_db),
):
    """Get equipment type by ID"""
    t = db.query(EquipmentType).filter(EquipmentType.type_id == type_id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Equipment type not found")
    return t


@router.post("/types", response_model=EquipmentTypeResponse, status_code=201)
async def create_equipment_type(
    data: EquipmentTypeCreate,
    db: Session = Depends(get_db),
):
    """Create a new equipment type"""
    db_type = EquipmentType(**data.model_dump())
    db.add(db_type)
    db.commit()
    db.refresh(db_type)
    return db_type


@router.put("/types/{type_id}", response_model=EquipmentTypeResponse)
async def update_equipment_type(
    type_id: int,
    data: EquipmentTypeUpdate,
    db: Session = Depends(get_db),
):
    """Update equipment type"""
    db_type = db.query(EquipmentType).filter(EquipmentType.type_id == type_id).first()
    if not db_type:
        raise HTTPException(status_code=404, detail="Equipment type not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(db_type, key, value)
    db.commit()
    db.refresh(db_type)
    return db_type


@router.delete("/types/{type_id}")
async def delete_equipment_type(
    type_id: int,
    db: Session = Depends(get_db),
):
    """Delete equipment type (rejected if items reference it)"""
    db_type = db.query(EquipmentType).filter(EquipmentType.type_id == type_id).first()
    if not db_type:
        raise HTTPException(status_code=404, detail="Equipment type not found")
    if db.query(EquipmentItem).filter(EquipmentItem.type_id == type_id).first():
        raise HTTPException(status_code=409, detail="Cannot delete type with existing equipment items")
    db.delete(db_type)
    db.commit()
    return {"status": "success"}
