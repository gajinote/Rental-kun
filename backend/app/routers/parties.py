"""Party API endpoints"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Party
from schemas import PartyCreate, PartyResponse

router = APIRouter()


@router.get("/", response_model=list[PartyResponse])
async def list_parties(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """List all parties"""
    parties = db.query(Party).offset(skip).limit(limit).all()
    return parties


@router.get("/{party_id}", response_model=PartyResponse)
async def get_party(
    party_id: int,
    db: Session = Depends(get_db),
):
    """Get party by ID"""
    party = db.query(Party).filter(Party.party_id == party_id).first()
    if not party:
        raise HTTPException(status_code=404, detail="Party not found")
    return party


@router.post("/", response_model=PartyResponse)
async def create_party(
    party: PartyCreate,
    db: Session = Depends(get_db),
):
    """Create new party"""
    db_party = Party(**party.dict())
    db.add(db_party)
    db.commit()
    db.refresh(db_party)
    return db_party
