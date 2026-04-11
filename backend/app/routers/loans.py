"""Loan API endpoints"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Loan
from schemas import LoanCreate, LoanUpdate, LoanResponse, LoanDetailResponse

router = APIRouter()


@router.get("/", response_model=list[LoanResponse])
async def list_loans(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """List all loans with pagination"""
    loans = db.query(Loan).offset(skip).limit(limit).all()
    return loans


@router.get("/{loan_id}", response_model=LoanDetailResponse)
async def get_loan(
    loan_id: int,
    db: Session = Depends(get_db),
):
    """Get loan details by ID"""
    loan = db.query(Loan).filter(Loan.loan_id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan


@router.post("/", response_model=LoanResponse)
async def create_loan(
    loan: LoanCreate,
    db: Session = Depends(get_db),
):
    """Create a new loan"""
    db_loan = Loan(**loan.model_dump())
    db.add(db_loan)
    db.commit()
    db.refresh(db_loan)
    return db_loan


@router.put("/{loan_id}", response_model=LoanResponse)
async def update_loan(
    loan_id: int,
    loan_update: LoanUpdate,
    db: Session = Depends(get_db),
):
    """Update loan details"""
    db_loan = db.query(Loan).filter(Loan.loan_id == loan_id).first()
    if not db_loan:
        raise HTTPException(status_code=404, detail="Loan not found")

    for key, value in loan_update.model_dump(exclude_unset=True).items():
        setattr(db_loan, key, value)

    db.commit()
    db.refresh(db_loan)
    return db_loan


@router.delete("/{loan_id}")
async def delete_loan(
    loan_id: int,
    db: Session = Depends(get_db),
):
    """Cancel loan"""
    db_loan = db.query(Loan).filter(Loan.loan_id == loan_id).first()
    if not db_loan:
        raise HTTPException(status_code=404, detail="Loan not found")

    db.delete(db_loan)
    db.commit()
    return {"status": "success"}
