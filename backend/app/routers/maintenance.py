"""Maintenance Tickets and Blocks API endpoints"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import MaintenanceTicket, MaintenanceBlock
from schemas import (
    MaintenanceTicketCreate,
    MaintenanceTicketUpdate,
    MaintenanceTicketResponse,
    MaintenanceBlockCreate,
    MaintenanceBlockUpdate,
    MaintenanceBlockResponse,
)

router = APIRouter()


# ============================================================================
# Maintenance Tickets
# ============================================================================

@router.get("/tickets", response_model=list[MaintenanceTicketResponse])
async def list_tickets(
    item_id: int | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """List maintenance tickets, optionally filtered by item_id"""
    query = db.query(MaintenanceTicket)
    if item_id is not None:
        query = query.filter(MaintenanceTicket.item_id == item_id)
    return query.offset(skip).limit(limit).all()


@router.post("/tickets", response_model=MaintenanceTicketResponse, status_code=201)
async def create_ticket(
    ticket: MaintenanceTicketCreate,
    db: Session = Depends(get_db),
):
    """Create a new maintenance ticket"""
    db_ticket = MaintenanceTicket(**ticket.model_dump())
    db.add(db_ticket)
    db.commit()
    db.refresh(db_ticket)
    return db_ticket


@router.get("/tickets/{ticket_id}", response_model=MaintenanceTicketResponse)
async def get_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
):
    """Get a maintenance ticket by ID"""
    ticket = db.query(MaintenanceTicket).filter(MaintenanceTicket.ticket_id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket


@router.put("/tickets/{ticket_id}", response_model=MaintenanceTicketResponse)
async def update_ticket(
    ticket_id: int,
    ticket_update: MaintenanceTicketUpdate,
    db: Session = Depends(get_db),
):
    """Update a maintenance ticket"""
    db_ticket = db.query(MaintenanceTicket).filter(MaintenanceTicket.ticket_id == ticket_id).first()
    if not db_ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    for field, value in ticket_update.model_dump(exclude_none=True).items():
        setattr(db_ticket, field, value)

    db.commit()
    db.refresh(db_ticket)
    return db_ticket


@router.delete("/tickets/{ticket_id}")
async def delete_ticket(
    ticket_id: int,
    db: Session = Depends(get_db),
):
    """Cancel a maintenance ticket (logical delete - sets status to '取消')"""
    db_ticket = db.query(MaintenanceTicket).filter(MaintenanceTicket.ticket_id == ticket_id).first()
    if not db_ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    db_ticket.status = "取消"
    db.commit()
    return {"status": "success"}


# ============================================================================
# Maintenance Blocks
# ============================================================================

@router.get("/blocks", response_model=list[MaintenanceBlockResponse])
async def list_blocks(
    item_id: int | None = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """List maintenance blocks, optionally filtered by item_id"""
    query = db.query(MaintenanceBlock)
    if item_id is not None:
        query = query.filter(MaintenanceBlock.item_id == item_id)
    return query.offset(skip).limit(limit).all()


@router.post("/blocks", response_model=MaintenanceBlockResponse, status_code=201)
async def create_block(
    block: MaintenanceBlockCreate,
    db: Session = Depends(get_db),
):
    """Create a new maintenance block period"""
    db_block = MaintenanceBlock(**block.model_dump())
    db.add(db_block)
    db.commit()
    db.refresh(db_block)
    return db_block


@router.get("/blocks/{block_id}", response_model=MaintenanceBlockResponse)
async def get_block(
    block_id: int,
    db: Session = Depends(get_db),
):
    """Get a maintenance block by ID"""
    block = db.query(MaintenanceBlock).filter(MaintenanceBlock.block_id == block_id).first()
    if not block:
        raise HTTPException(status_code=404, detail="Block not found")
    return block


@router.put("/blocks/{block_id}", response_model=MaintenanceBlockResponse)
async def update_block(
    block_id: int,
    block_update: MaintenanceBlockUpdate,
    db: Session = Depends(get_db),
):
    """Update a maintenance block period"""
    db_block = db.query(MaintenanceBlock).filter(MaintenanceBlock.block_id == block_id).first()
    if not db_block:
        raise HTTPException(status_code=404, detail="Block not found")

    for field, value in block_update.model_dump(exclude_none=True).items():
        setattr(db_block, field, value)

    db.commit()
    db.refresh(db_block)
    return db_block


@router.delete("/blocks/{block_id}")
async def delete_block(
    block_id: int,
    db: Session = Depends(get_db),
):
    """Delete a maintenance block period (physical delete)"""
    db_block = db.query(MaintenanceBlock).filter(MaintenanceBlock.block_id == block_id).first()
    if not db_block:
        raise HTTPException(status_code=404, detail="Block not found")

    db.delete(db_block)
    db.commit()
    return {"status": "success"}
