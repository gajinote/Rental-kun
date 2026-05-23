"""Loan Reservations API endpoints"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models import Loan, LoanReservation, EquipmentItem
from schemas import LoanReservationCreate, LoanReservationUpdate, LoanReservationResponse

router = APIRouter()


@router.get("/{loan_id}/reservations", response_model=list[LoanReservationResponse])
async def list_reservations(
    loan_id: int,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """List all reservations for a loan"""
    loan = db.query(Loan).filter(Loan.loan_id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")

    reservations = (
        db.query(LoanReservation)
        .filter(LoanReservation.loan_id == loan_id)
        .offset(skip)
        .limit(limit)
        .all()
    )
    return reservations


@router.post("/{loan_id}/reservations", response_model=LoanReservationResponse)
async def create_reservation(
    loan_id: int,
    reservation: LoanReservationCreate,
    db: Session = Depends(get_db),
):
    """Create new reservation (with conflict prevention)"""
    # Verify loan exists and get its date range
    loan = db.query(Loan).filter(Loan.loan_id == loan_id).first()
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")

    # Verify item exists
    item = db.query(EquipmentItem).filter(EquipmentItem.item_id == reservation.item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Equipment item not found")

    # Check for conflicts: same item, provisional/confirmed, overlapping period, different loan
    conflict = (
        db.query(LoanReservation)
        .join(Loan, LoanReservation.loan_id == Loan.loan_id)
        .filter(
            LoanReservation.item_id == reservation.item_id,
            LoanReservation.reserve_status.in_(["provisional", "confirmed"]),
            LoanReservation.loan_id != loan_id,  # Different loan
            Loan.start_dt < loan.end_dt,  # Period overlap check
            Loan.end_dt > loan.start_dt,
        )
        .first()
    )

    if conflict:
        raise HTTPException(
            status_code=409,
            detail="Item already reserved for this period",
        )

    # Create reservation with server-generated fields
    db_reservation = LoanReservation(
        loan_id=loan_id,
        item_id=reservation.item_id,
        reserve_status=reservation.reserve_status,
        reserved_dt=datetime.now(timezone.utc).isoformat(),
        reserved_by_user_id=reservation.reserved_by_user_id,
    )

    db.add(db_reservation)
    db.commit()
    db.refresh(db_reservation)
    return db_reservation


@router.get("/{loan_id}/reservations/{reservation_id}", response_model=LoanReservationResponse)
async def get_reservation(
    loan_id: int,
    reservation_id: int,
    db: Session = Depends(get_db),
):
    """Get reservation details"""
    reservation = (
        db.query(LoanReservation)
        .filter(
            LoanReservation.reservation_id == reservation_id,
            LoanReservation.loan_id == loan_id,
        )
        .first()
    )
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
    return reservation


@router.put("/{loan_id}/reservations/{reservation_id}", response_model=LoanReservationResponse)
async def update_reservation(
    loan_id: int,
    reservation_id: int,
    reservation_update: LoanReservationUpdate,
    db: Session = Depends(get_db),
):
    """Update reservation status"""
    db_reservation = (
        db.query(LoanReservation)
        .filter(
            LoanReservation.reservation_id == reservation_id,
            LoanReservation.loan_id == loan_id,
        )
        .first()
    )
    if not db_reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    db_reservation.reserve_status = reservation_update.reserve_status

    db.commit()
    db.refresh(db_reservation)
    return db_reservation


@router.delete("/{loan_id}/reservations/{reservation_id}")
async def delete_reservation(
    loan_id: int,
    reservation_id: int,
    db: Session = Depends(get_db),
):
    """Cancel reservation (logical delete - sets status to cancelled)"""
    db_reservation = (
        db.query(LoanReservation)
        .filter(
            LoanReservation.reservation_id == reservation_id,
            LoanReservation.loan_id == loan_id,
        )
        .first()
    )
    if not db_reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")

    db_reservation.reserve_status = "cancelled"

    db.commit()
    return {"status": "success"}
