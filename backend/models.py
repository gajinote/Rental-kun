"""SQLAlchemy models for rental system"""
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Index, func
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base


# ============================================================================
# Master Tables
# ============================================================================

class EquipmentType(Base):
    """機材種類"""
    __tablename__ = "equipment_type"

    type_id = Column(Integer, primary_key=True, autoincrement=True)
    type_name = Column(String(255), nullable=False)
    maker = Column(String(255))
    model = Column(String(255))
    spec = Column(Text)

    # Relationships
    equipment_items = relationship("EquipmentItem", back_populates="type")


class StatusEquipment(Base):
    """機材状態ステータス"""
    __tablename__ = "status_equipment"

    equipment_status_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(50), nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)
    is_active = Column(Integer, nullable=False, default=1)

    # Relationships
    equipment_items = relationship("EquipmentItem", back_populates="status")


class StatusRequest(Base):
    """貸出依頼ステータス"""
    __tablename__ = "status_request"

    request_status_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(50), nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)
    is_active = Column(Integer, nullable=False, default=1)

    # Relationships
    loans = relationship("Loan", back_populates="request_status")


class BillingStatusMaster(Base):
    """見積/請求ステータス"""
    __tablename__ = "billing_status_master"

    billing_status_id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(50), nullable=False, unique=True)
    name = Column(String(255), nullable=False)
    sort_order = Column(Integer, nullable=False, default=0)
    is_active = Column(Integer, nullable=False, default=1)


# ============================================================================
# Basic Information (External)
# ============================================================================

class Party(Base):
    """相手先：個人/組織"""
    __tablename__ = "party"

    party_id = Column(Integer, primary_key=True, autoincrement=True)
    party_type = Column(String(10), nullable=False)  # 'person' or 'org'
    name = Column(String(255), nullable=False)
    email = Column(String(255))
    phone = Column(String(20))
    note = Column(Text)

    # Relationships
    users = relationship("User", back_populates="party")
    borrower_loans = relationship("Loan", foreign_keys="Loan.borrower_party_id", back_populates="borrower")
    contact_loans = relationship("Loan", foreign_keys="Loan.contact_party_id", back_populates="contact")


class AddressLocation(Base):
    """場所：社内/社外/配送先"""
    __tablename__ = "address_location"

    location_id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(255), nullable=False)
    kind = Column(String(50))  # '社内', '社外', '配送先', etc.
    address = Column(Text)
    note = Column(Text)

    # Relationships
    equipment_items = relationship("EquipmentItem", back_populates="home_location")
    loans_pickup = relationship("Loan", foreign_keys="Loan.pickup_location_id", back_populates="pickup_location")
    loans_return = relationship("Loan", foreign_keys="Loan.return_location_id", back_populates="return_location")


class User(Base):
    """社内ユーザ/窓口担当"""
    __tablename__ = "user"

    user_id = Column(Integer, primary_key=True, autoincrement=True)
    display_name = Column(String(255), nullable=False)
    dept = Column(String(255))
    email = Column(String(255))
    role = Column(String(50), nullable=False, default='general')
    party_id = Column(Integer, ForeignKey("party.party_id"))

    # Relationships
    party = relationship("Party", back_populates="users")
    loans_requested = relationship("Loan", foreign_keys="Loan.requester_user_id", back_populates="requester")
    loans_approved = relationship("Loan", foreign_keys="Loan.approver_user_id", back_populates="approver")
    loan_actions = relationship("LoanAction", back_populates="actor")
    loan_extensions_requested = relationship("LoanExtension", foreign_keys="LoanExtension.requested_by_user_id", back_populates="requested_by")
    loan_extensions_approved = relationship("LoanExtension", foreign_keys="LoanExtension.approved_by_user_id", back_populates="approved_by")
    loan_reservations = relationship("LoanReservation", back_populates="reserved_by")
    billing_status_history = relationship("LoanBillingStatusHistory", back_populates="changed_by")


# ============================================================================
# Equipment Management
# ============================================================================

class EquipmentItem(Base):
    """機材個体"""
    __tablename__ = "equipment_item"

    item_id = Column(Integer, primary_key=True, autoincrement=True)
    type_id = Column(Integer, ForeignKey("equipment_type.type_id"), nullable=False)
    asset_no = Column(String(100))
    serial_no = Column(String(100))
    home_location_id = Column(Integer, ForeignKey("address_location.location_id"))
    equipment_status_id = Column(Integer, ForeignKey("status_equipment.equipment_status_id"), nullable=False)
    note = Column(Text)

    # Relationships
    type = relationship("EquipmentType", back_populates="equipment_items")
    home_location = relationship("AddressLocation", back_populates="equipment_items")
    status = relationship("StatusEquipment", back_populates="equipment_items")
    loan_reservations = relationship("LoanReservation", back_populates="item")
    maintenance_tickets = relationship("MaintenanceTicket", back_populates="item")
    maintenance_blocks = relationship("MaintenanceBlock", back_populates="item")

    # Indexes
    __table_args__ = (
        Index("idx_equipment_item_status", "equipment_status_id"),
        Index("idx_equipment_item_home_location", "home_location_id"),
    )


# ============================================================================
# Loan Management (Reservation ~ Return)
# ============================================================================

class Loan(Base):
    """貸出案件ヘッダ"""
    __tablename__ = "loan"

    loan_id = Column(Integer, primary_key=True, autoincrement=True)
    requester_user_id = Column(Integer, ForeignKey("user.user_id"), nullable=False)
    borrower_party_id = Column(Integer, ForeignKey("party.party_id"), nullable=False)
    contact_party_id = Column(Integer, ForeignKey("party.party_id"))
    purpose = Column(Text)
    start_dt = Column(String(50), nullable=False)  # ISO 8601 format
    end_dt = Column(String(50), nullable=False)    # ISO 8601 format
    pickup_location_id = Column(Integer, ForeignKey("address_location.location_id"))
    return_location_id = Column(Integer, ForeignKey("address_location.location_id"))
    request_status_id = Column(Integer, ForeignKey("status_request.request_status_id"), nullable=False)
    approver_user_id = Column(Integer, ForeignKey("user.user_id"))
    approved_dt = Column(String(50))  # ISO 8601 format
    note = Column(Text)
    estimate_external_id = Column(String(100))
    estimate_billing_status_id = Column(Integer, ForeignKey("billing_status_master.billing_status_id"))
    invoice_external_id = Column(String(100))
    invoice_billing_status_id = Column(Integer, ForeignKey("billing_status_master.billing_status_id"))
    billing_note = Column(Text)
    billing_updated_by_user_id = Column(Integer, ForeignKey("user.user_id"))
    billing_updated_dt = Column(String(50))  # ISO 8601 format

    # Relationships
    requester = relationship("User", foreign_keys=[requester_user_id], back_populates="loans_requested")
    borrower = relationship("Party", foreign_keys=[borrower_party_id], back_populates="borrower_loans")
    contact = relationship("Party", foreign_keys=[contact_party_id], back_populates="contact_loans")
    pickup_location = relationship("AddressLocation", foreign_keys=[pickup_location_id], back_populates="loans_pickup")
    return_location = relationship("AddressLocation", foreign_keys=[return_location_id], back_populates="loans_return")
    request_status = relationship("StatusRequest", back_populates="loans")
    approver = relationship("User", foreign_keys=[approver_user_id], back_populates="loans_approved")
    reservations = relationship("LoanReservation", back_populates="loan", cascade="all, delete-orphan")
    actions = relationship("LoanAction", back_populates="loan", cascade="all, delete-orphan")
    extensions = relationship("LoanExtension", back_populates="loan", cascade="all, delete-orphan")
    billing_history = relationship("LoanBillingStatusHistory", back_populates="loan", cascade="all, delete-orphan")

    # Indexes
    __table_args__ = (
        Index("idx_loan_borrower", "borrower_party_id"),
        Index("idx_loan_requester", "requester_user_id"),
        Index("idx_loan_status", "request_status_id"),
        Index("idx_loan_date_range", "start_dt", "end_dt"),
    )


class LoanReservation(Base):
    """仮押さえ/確定：個体割当"""
    __tablename__ = "loan_reservation"

    reservation_id = Column(Integer, primary_key=True, autoincrement=True)
    loan_id = Column(Integer, ForeignKey("loan.loan_id"), nullable=False)
    item_id = Column(Integer, ForeignKey("equipment_item.item_id"), nullable=False)
    reserve_status = Column(String(20), nullable=False)  # 'provisional', 'confirmed', 'cancelled'
    reserved_dt = Column(String(50), nullable=False)  # ISO 8601 format
    reserved_by_user_id = Column(Integer, ForeignKey("user.user_id"), nullable=False)

    # Relationships
    loan = relationship("Loan", back_populates="reservations")
    item = relationship("EquipmentItem", back_populates="loan_reservations")
    reserved_by = relationship("User", back_populates="loan_reservations")

    # Indexes
    __table_args__ = (
        Index("idx_loan_reservation_item", "item_id"),
        Index("idx_loan_reservation_loan", "loan_id"),
    )


class LoanAction(Base):
    """申請・承認・受渡・返却などの履歴"""
    __tablename__ = "loan_action"

    action_id = Column(Integer, primary_key=True, autoincrement=True)
    loan_id = Column(Integer, ForeignKey("loan.loan_id"), nullable=False)
    action_type = Column(String(50), nullable=False)
    action_dt = Column(String(50), nullable=False)  # ISO 8601 format
    actor_user_id = Column(Integer, ForeignKey("user.user_id"), nullable=False)
    note = Column(Text)

    # Relationships
    loan = relationship("Loan", back_populates="actions")
    actor = relationship("User", back_populates="loan_actions")


class LoanExtension(Base):
    """延長申請：別管理"""
    __tablename__ = "loan_extension"

    extension_id = Column(Integer, primary_key=True, autoincrement=True)
    loan_id = Column(Integer, ForeignKey("loan.loan_id"), nullable=False)
    requested_end_dt = Column(String(50), nullable=False)  # ISO 8601 format
    reason = Column(Text)
    status = Column(String(20), nullable=False)  # '申請中', '承認', '却下'
    requested_by_user_id = Column(Integer, ForeignKey("user.user_id"), nullable=False)
    requested_dt = Column(String(50), nullable=False)  # ISO 8601 format
    approved_by_user_id = Column(Integer, ForeignKey("user.user_id"))
    approved_dt = Column(String(50))  # ISO 8601 format

    # Relationships
    loan = relationship("Loan", back_populates="extensions")
    requested_by = relationship("User", foreign_keys=[requested_by_user_id], back_populates="loan_extensions_requested")
    approved_by = relationship("User", foreign_keys=[approved_by_user_id], back_populates="loan_extensions_approved")


# ============================================================================
# Maintenance
# ============================================================================

class MaintenanceTicket(Base):
    """修理/点検チケット"""
    __tablename__ = "maintenance_ticket"

    ticket_id = Column(Integer, primary_key=True, autoincrement=True)
    item_id = Column(Integer, ForeignKey("equipment_item.item_id"), nullable=False)
    ticket_type = Column(String(50), nullable=False)
    status = Column(String(50), nullable=False)
    description = Column(Text)
    opened_by_user_id = Column(Integer, ForeignKey("user.user_id"))
    start_dt = Column(String(50))  # ISO 8601 format
    end_dt = Column(String(50))    # ISO 8601 format
    result_note = Column(Text)

    # Relationships
    item = relationship("EquipmentItem", back_populates="maintenance_tickets")


class MaintenanceBlock(Base):
    """修理不可期間"""
    __tablename__ = "maintenance_block"

    block_id = Column(Integer, primary_key=True, autoincrement=True)
    item_id = Column(Integer, ForeignKey("equipment_item.item_id"), nullable=False)
    start_dt = Column(String(50), nullable=False)  # ISO 8601 format
    end_dt = Column(String(50), nullable=False)    # ISO 8601 format
    reason = Column(Text)

    # Relationships
    item = relationship("EquipmentItem", back_populates="maintenance_blocks")

    # Indexes
    __table_args__ = (
        Index("idx_maintenance_block", "item_id", "start_dt", "end_dt"),
    )


# ============================================================================
# Billing Status History
# ============================================================================

class LoanBillingStatusHistory(Base):
    """見積/請求ステータスの変更履歴"""
    __tablename__ = "loan_billing_status_history"

    history_id = Column(Integer, primary_key=True, autoincrement=True)
    loan_id = Column(Integer, ForeignKey("loan.loan_id"), nullable=False)
    target = Column(String(20), nullable=False)  # 'estimate' or 'invoice'
    old_billing_status_id = Column(Integer, ForeignKey("billing_status_master.billing_status_id"))
    new_billing_status_id = Column(Integer, ForeignKey("billing_status_master.billing_status_id"))
    changed_by_user_id = Column(Integer, ForeignKey("user.user_id"), nullable=False)
    changed_dt = Column(String(50), nullable=False)  # ISO 8601 format
    note = Column(Text)

    # Relationships
    loan = relationship("Loan", back_populates="billing_history")
    changed_by = relationship("User", back_populates="billing_status_history")
