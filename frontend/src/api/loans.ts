import client from './client'
import type { Loan, LoanCreate, LoanUpdate, LoanReservation, LoanReservationCreate, LoanAction, LoanActionCreate, LoanExtension, LoanExtensionCreate } from '../types'

export const loansApi = {
  getAll: () => client.get<Loan[]>('/api/loans').then(r => r.data),
  getById: (id: number) => client.get<Loan>(`/api/loans/${id}`).then(r => r.data),
  create: (data: LoanCreate) => client.post<Loan>('/api/loans', data).then(r => r.data),
  update: (id: number, data: LoanUpdate) => client.put<Loan>(`/api/loans/${id}`, data).then(r => r.data),
  delete: (id: number) => client.delete(`/api/loans/${id}`),
}

export const reservationsApi = {
  getAll: (loanId: number) => client.get<LoanReservation[]>(`/api/loans/${loanId}/reservations`).then(r => r.data),
  create: (loanId: number, data: LoanReservationCreate) => client.post<LoanReservation>(`/api/loans/${loanId}/reservations`, data).then(r => r.data),
  update: (loanId: number, reservationId: number, data: { reserve_status: string }) => client.put<LoanReservation>(`/api/loans/${loanId}/reservations/${reservationId}`, data).then(r => r.data),
  delete: (loanId: number, reservationId: number) => client.delete(`/api/loans/${loanId}/reservations/${reservationId}`),
}

export const actionsApi = {
  getAll: (loanId: number) => client.get<LoanAction[]>(`/api/loans/${loanId}/actions`).then(r => r.data),
  create: (loanId: number, data: LoanActionCreate) => client.post<LoanAction>(`/api/loans/${loanId}/actions`, data).then(r => r.data),
}

export const extensionsApi = {
  getAll: (loanId: number) => client.get<LoanExtension[]>(`/api/loans/${loanId}/extensions`).then(r => r.data),
  create: (loanId: number, data: LoanExtensionCreate) => client.post<LoanExtension>(`/api/loans/${loanId}/extensions`, data).then(r => r.data),
  update: (loanId: number, extensionId: number, data: { status: string; approved_by_user_id?: number }) => client.put<LoanExtension>(`/api/loans/${loanId}/extensions/${extensionId}`, data).then(r => r.data),
  delete: (loanId: number, extensionId: number) => client.delete(`/api/loans/${loanId}/extensions/${extensionId}`),
}
