"""Master status endpoints"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import StatusRequest
from schemas import StatusRequestResponse

router = APIRouter()


@router.get("/request", response_model=List[StatusRequestResponse])
def list_request_statuses(db: Session = Depends(get_db)):
    return db.query(StatusRequest).order_by(StatusRequest.sort_order).all()
