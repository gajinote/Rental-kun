// ============================================================================
// Master Data
// ============================================================================

export interface RequestStatus {
  request_status_id: number
  name: string
  sort_order: number
  is_active: number
}

export interface AddressLocation {
  location_id: number
  name: string
  kind?: string
  address?: string
  note?: string
}

export interface EquipmentType {
  type_id: number
  type_name: string
  maker?: string
  model?: string
  spec?: string
}

export interface Party {
  party_id: number
  party_type: 'person' | 'org'
  name: string
  email?: string
  phone?: string
  note?: string
}

export interface User {
  user_id: number
  display_name: string
  dept?: string
  email?: string
  role: 'general' | 'admin'
  party_id?: number
}

// ============================================================================
// Equipment
// ============================================================================

export interface EquipmentItem {
  item_id: number
  type_id: number
  asset_no?: string
  serial_no?: string
  home_location_id?: number
  equipment_status_id: number
  note?: string
}

// ============================================================================
// Loan
// ============================================================================

export interface Loan {
  loan_id: number
  requester_user_id: number
  borrower_party_id: number
  contact_party_id?: number
  purpose?: string
  start_dt: string
  end_dt: string
  pickup_location_id?: number
  return_location_id?: number
  request_status_id: number
  approver_user_id?: number
  approved_dt?: string
  note?: string
  estimate_external_id?: string
  estimate_billing_status_id?: number
  invoice_external_id?: string
  invoice_billing_status_id?: number
  billing_note?: string
  billing_updated_by_user_id?: number
  billing_updated_dt?: string
}

export interface LoanCreate {
  requester_user_id: number
  borrower_party_id: number
  contact_party_id?: number
  purpose?: string
  start_dt: string
  end_dt: string
  pickup_location_id?: number
  return_location_id?: number
  request_status_id: number
  note?: string
}

export interface LoanUpdate {
  purpose?: string
  start_dt?: string
  end_dt?: string
  pickup_location_id?: number
  return_location_id?: number
  request_status_id?: number
  approver_user_id?: number
  approved_dt?: string
  note?: string
}

// ============================================================================
// Reservation
// ============================================================================

export interface LoanReservation {
  reservation_id: number
  loan_id: number
  item_id: number
  reserve_status: 'provisional' | 'confirmed' | 'cancelled'
  reserved_dt: string
  reserved_by_user_id: number
}

export interface LoanReservationCreate {
  item_id: number
  reserve_status: 'provisional' | 'confirmed' | 'cancelled'
  reserved_by_user_id: number
}

// ============================================================================
// Loan Action
// ============================================================================

export interface LoanAction {
  action_id: number
  loan_id: number
  action_type: string
  action_dt: string
  actor_user_id: number
  note?: string
}

export interface LoanActionCreate {
  action_type: string
  actor_user_id: number
  note?: string
}

// ============================================================================
// Loan Extension
// ============================================================================

export interface LoanExtension {
  extension_id: number
  loan_id: number
  requested_end_dt: string
  reason?: string
  status: '申請中' | '承認' | '却下' | '取消'
  requested_by_user_id: number
  requested_dt: string
  approved_by_user_id?: number
  approved_dt?: string
}

export interface LoanExtensionCreate {
  requested_end_dt: string
  reason?: string
  status: string
  requested_by_user_id: number
}

// ============================================================================
// Maintenance
// ============================================================================

export interface MaintenanceTicket {
  ticket_id: number
  item_id: number
  ticket_type: string
  status: string
  description?: string
  opened_by_user_id?: number
  start_dt?: string
  end_dt?: string
  result_note?: string
}

export interface MaintenanceBlock {
  block_id: number
  item_id: number
  start_dt: string
  end_dt: string
  reason?: string
}
