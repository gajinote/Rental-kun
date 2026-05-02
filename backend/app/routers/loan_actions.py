"""Loan Actions API endpoints"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Loan, LoanAction
from schemas import LoanActionCreate, LoanActionResponse

router = APIRouter()


@router.get("/{loan_id}/actions", response_model=list[LoanActionResponse])
async def list_actions(
    loan_id: int,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """List all actions for a loan"""
    loan = db.query(Loan).filter(Loan.loan_id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")

    actions = (
        db.query(LoanAction)
        .filter(LoanAction.loan_id == loan_id)
        .offset(skip)
        .limit(limit)
        .all()
    )
    return actions


@router.post("/{loan_id}/actions", response_model=LoanActionResponse)
async def create_action(
    loan_id: int,
    action: LoanActionCreate,
    db: Session = Depends(get_db),
):
    """Record a new action for a loan"""
    # Verify loan exists
    loan = db.query(Loan).filter(Loan.loan_id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")

    # Create action with server-generated fields
    db_action = LoanAction(
        loan_id=loan_id,
        action_type=action.action_type,
        action_dt=datetime.now(timezone.utc).isoformat(),
        actor_user_id=action.actor_user_id,
        note=action.note,
    )

    db.add(db_action)
    db.commit()
    db.refresh(db_action)
    return db_action


@router.get("/{loan_id}/actions/{action_id}", response_model=LoanActionResponse)
async def get_action(
    loan_id: int,
    action_id: int,
    db: Session = Depends(get_db),
):
    """Get action details"""
    action = (
        db.query(LoanAction)
        .filter(
            LoanAction.action_id == action_id,
            LoanAction.loan_id == loan_id,
        )
        .first()
    )
    if not action:
        raise HTTPException(status_code=404, detail="Action not found")
    return action
