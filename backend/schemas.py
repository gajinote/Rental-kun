"""Pydantic schemas for API requests/responses"""
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from datetime import datetime


# ============================================================================
# Master Data Schemas
# ============================================================================

class StatusRequestResponse(BaseModel):
    request_status_id: int
    name: str
    sort_order: int
    is_active: int

    model_config = ConfigDict(from_attributes=True)


class EquipmentTypeBase(BaseModel):
    type_name: str
    maker: Optional[str] = None
    model: Optional[str] = None
    spec: Optional[str] = None


class EquipmentTypeCreate(EquipmentTypeBase):
    pass


class EquipmentTypeUpdate(BaseModel):
    type_name: Optional[str] = None
    maker: Optional[str] = None
    model: Optional[str] = None
    spec: Optional[str] = None


class EquipmentTypeResponse(EquipmentTypeBase):
    type_id: int

    model_config = ConfigDict(from_attributes=True)


class PartyBase(BaseModel):
    party_type: str  # 'person' or 'org'
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    note: Optional[str] = None


class PartyCreate(PartyBase):
    pass


class PartyUpdate(BaseModel):
    party_type: Optional[str] = None
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    note: Optional[str] = None


class PartyResponse(PartyBase):
    party_id: int

    model_config = ConfigDict(from_attributes=True)


class AddressLocationBase(BaseModel):
    name: str
    kind: Optional[str] = None
    address: Optional[str] = None
    note: Optional[str] = None


class AddressLocationCreate(AddressLocationBase):
    pass


class AddressLocationUpdate(BaseModel):
    name: Optional[str] = None
    kind: Optional[str] = None
    address: Optional[str] = None
    note: Optional[str] = None


class AddressLocationResponse(AddressLocationBase):
    location_id: int

    model_config = ConfigDict(from_attributes=True)


class UserBase(BaseModel):
    display_name: str
    dept: Optional[str] = None
    email: Optional[str] = None
    role: str = 'general'
    party_id: Optional[int] = None


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    display_name: Optional[str] = None
    dept: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    party_id: Optional[int] = None


class UserResponse(UserBase):
    user_id: int

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Equipment Schemas
# ============================================================================

class EquipmentItemBase(BaseModel):
    type_id: int
    asset_no: Optional[str] = None
    serial_no: Optional[str] = None
    home_location_id: Optional[int] = None
    equipment_status_id: int
    note: Optional[str] = None


class EquipmentItemCreate(EquipmentItemBase):
    pass


class EquipmentItemUpdate(BaseModel):
    home_location_id: Optional[int] = None
    equipment_status_id: Optional[int] = None
    note: Optional[str] = None


class EquipmentItemResponse(EquipmentItemBase):
    item_id: int

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Loan Schemas
# ============================================================================

class LoanReservationBase(BaseModel):
    item_id: int
    reserve_status: str  # 'provisional', 'confirmed', 'cancelled'


class LoanReservationCreate(LoanReservationBase):
    reserved_by_user_id: int


class LoanReservationUpdate(BaseModel):
    reserve_status: str  # 'provisional', 'confirmed', 'cancelled'


class LoanReservationResponse(LoanReservationBase):
    reservation_id: int
    loan_id: int
    reserved_dt: str
    reserved_by_user_id: int

    model_config = ConfigDict(from_attributes=True)


class LoanBase(BaseModel):
    requester_user_id: int
    borrower_party_id: int
    contact_party_id: Optional[int] = None
    purpose: Optional[str] = None
    start_dt: str  # ISO 8601
    end_dt: str    # ISO 8601
    pickup_location_id: Optional[int] = None
    return_location_id: Optional[int] = None
    request_status_id: int
    note: Optional[str] = None


class LoanCreate(LoanBase):
    pass


class LoanUpdate(BaseModel):
    purpose: Optional[str] = None
    start_dt: Optional[str] = None
    end_dt: Optional[str] = None
    pickup_location_id: Optional[int] = None
    return_location_id: Optional[int] = None
    request_status_id: Optional[int] = None
    approver_user_id: Optional[int] = None
    approved_dt: Optional[str] = None
    note: Optional[str] = None


class LoanResponse(LoanBase):
    loan_id: int
    approver_user_id: Optional[int] = None
    approved_dt: Optional[str] = None
    estimate_external_id: Optional[str] = None
    estimate_billing_status_id: Optional[int] = None
    invoice_external_id: Optional[str] = None
    invoice_billing_status_id: Optional[int] = None
    billing_note: Optional[str] = None
    billing_updated_by_user_id: Optional[int] = None
    billing_updated_dt: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class LoanDetailResponse(LoanResponse):
    """Loan with related items"""
    reservations: List[LoanReservationResponse] = []


# ============================================================================
# Loan Action & Extension Schemas
# ============================================================================

class LoanActionBase(BaseModel):
    action_type: str
    action_dt: str  # ISO 8601
    note: Optional[str] = None


class LoanActionCreate(BaseModel):
    action_type: str
    actor_user_id: int
    note: Optional[str] = None
    # action_dt はサーバーサイドで自動生成


class LoanActionResponse(BaseModel):
    action_id: int
    loan_id: int
    action_type: str
    action_dt: str
    actor_user_id: int
    note: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class LoanExtensionBase(BaseModel):
    requested_end_dt: str  # ISO 8601
    reason: Optional[str] = None
    status: str  # '申請中', '承認', '却下'


class LoanExtensionCreate(LoanExtensionBase):
    requested_by_user_id: int
    # requested_dt はサーバーサイドで自動生成


class LoanExtensionUpdate(BaseModel):
    status: str  # '承認' or '却下'
    approved_by_user_id: Optional[int] = None  # 承認時に指定
    # approved_dt はサーバーサイドで自動生成


class LoanExtensionResponse(LoanExtensionBase):
    extension_id: int
    loan_id: int
    requested_by_user_id: int
    requested_dt: str
    approved_by_user_id: Optional[int] = None
    approved_dt: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Maintenance Schemas
# ============================================================================

class MaintenanceTicketBase(BaseModel):
    item_id: int
    ticket_type: str
    status: str
    description: Optional[str] = None


class MaintenanceTicketCreate(MaintenanceTicketBase):
    opened_by_user_id: Optional[int] = None
    start_dt: Optional[str] = None


class MaintenanceTicketUpdate(BaseModel):
    status: Optional[str] = None
    end_dt: Optional[str] = None
    result_note: Optional[str] = None


class MaintenanceTicketResponse(MaintenanceTicketBase):
    ticket_id: int
    opened_by_user_id: Optional[int] = None
    start_dt: Optional[str] = None
    end_dt: Optional[str] = None
    result_note: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class MaintenanceBlockBase(BaseModel):
    item_id: int
    start_dt: str  # ISO 8601
    end_dt: str    # ISO 8601
    reason: Optional[str] = None


class MaintenanceBlockCreate(MaintenanceBlockBase):
    pass


class MaintenanceBlockUpdate(BaseModel):
    start_dt: Optional[str] = None
    end_dt: Optional[str] = None
    reason: Optional[str] = None


class MaintenanceBlockResponse(MaintenanceBlockBase):
    block_id: int

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Error Response
# ============================================================================

class ErrorResponse(BaseModel):
    detail: str
    code: Optional[str] = None
