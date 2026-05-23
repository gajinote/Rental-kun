"""Loan Extensions API endpoints"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Loan, LoanExtension
from schemas import LoanExtensionCreate, LoanExtensionUpdate, LoanExtensionResponse

router = APIRouter()


@router.get("/{loan_id}/extensions", response_model=list[LoanExtensionResponse])
async def list_extensions(
    loan_id: int,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """List all extension requests for a loan"""
    loan = db.query(Loan).filter(Loan.loan_id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")

    extensions = (
        db.query(LoanExtension)
        .filter(LoanExtension.loan_id == loan_id)
        .offset(skip)
        .limit(limit)
        .all()
    )
    return extensions


@router.post("/{loan_id}/extensions", response_model=LoanExtensionResponse)
async def create_extension(
    loan_id: int,
    extension: LoanExtensionCreate,
    db: Session = Depends(get_db),
):
    """Create a new extension request"""
    loan = db.query(Loan).filter(Loan.loan_id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")

    db_extension = LoanExtension(
        loan_id=loan_id,
        requested_end_dt=extension.requested_end_dt,
        reason=extension.reason,
        status=extension.status,
        requested_by_user_id=extension.requested_by_user_id,
        requested_dt=datetime.now(timezone.utc).isoformat(),
    )

    db.add(db_extension)
    db.commit()
    db.refresh(db_extension)
    return db_extension


@router.get("/{loan_id}/extensions/{extension_id}", response_model=LoanExtensionResponse)
async def get_extension(
    loan_id: int,
    extension_id: int,
    db: Session = Depends(get_db),
):
    """Get extension request details"""
    extension = (
        db.query(LoanExtension)
        .filter(
            LoanExtension.extension_id == extension_id,
            LoanExtension.loan_id == loan_id,
        )
        .first()
    )
    if not extension:
        raise HTTPException(status_code=404, detail="Extension not found")
    return extension


@router.put("/{loan_id}/extensions/{extension_id}", response_model=LoanExtensionResponse)
async def update_extension(
    loan_id: int,
    extension_id: int,
    extension_update: LoanExtensionUpdate,
    db: Session = Depends(get_db),
):
    """Update extension status (approve or reject)"""
    db_extension = (
        db.query(LoanExtension)
        .filter(
            LoanExtension.extension_id == extension_id,
            LoanExtension.loan_id == loan_id,
        )
        .first()
    )
    if not db_extension:
        raise HTTPException(status_code=404, detail="Extension not found")

    db_extension.status = extension_update.status

    if extension_update.approved_by_user_id is not None:
        db_extension.approved_by_user_id = extension_update.approved_by_user_id

    # '承認' の場合のみ approved_dt を自動生成
    if extension_update.status == "承認":
        db_extension.approved_dt = datetime.now(timezone.utc).isoformat()

    db.commit()
    db.refresh(db_extension)
    return db_extension


@router.delete("/{loan_id}/extensions/{extension_id}")
async def delete_extension(
    loan_id: int,
    extension_id: int,
    db: Session = Depends(get_db),
):
    """Cancel extension request (logical delete - sets status to '取消')"""
    db_extension = (
        db.query(LoanExtension)
        .filter(
            LoanExtension.extension_id == extension_id,
            LoanExtension.loan_id == loan_id,
        )
        .first()
    )
    if not db_extension:
        raise HTTPException(status_code=404, detail="Extension not found")

    db_extension.status = "取消"

    db.commit()
    return {"status": "success"}
