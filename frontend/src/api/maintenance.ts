import client from './client'
import type { MaintenanceTicket, MaintenanceBlock } from '../types'

type TicketCreate = Omit<MaintenanceTicket, 'ticket_id' | 'end_dt' | 'result_note'>
type TicketUpdate = { status?: string; end_dt?: string; result_note?: string }
type BlockCreate = Omit<MaintenanceBlock, 'block_id'>
type BlockUpdate = { start_dt?: string; end_dt?: string; reason?: string }

export const ticketsApi = {
  getAll: (item_id?: number) =>
    client.get<MaintenanceTicket[]>('/api/maintenance/tickets', { params: item_id ? { item_id } : {} }).then(r => r.data),
  getById: (id: number) => client.get<MaintenanceTicket>(`/api/maintenance/tickets/${id}`).then(r => r.data),
  create: (data: TicketCreate) => client.post<MaintenanceTicket>('/api/maintenance/tickets', data).then(r => r.data),
  update: (id: number, data: TicketUpdate) => client.put<MaintenanceTicket>(`/api/maintenance/tickets/${id}`, data).then(r => r.data),
  delete: (id: number) => client.delete(`/api/maintenance/tickets/${id}`),
}

export const blocksApi = {
  getAll: (item_id?: number) =>
    client.get<MaintenanceBlock[]>('/api/maintenance/blocks', { params: item_id ? { item_id } : {} }).then(r => r.data),
  getById: (id: number) => client.get<MaintenanceBlock>(`/api/maintenance/blocks/${id}`).then(r => r.data),
  create: (data: BlockCreate) => client.post<MaintenanceBlock>('/api/maintenance/blocks', data).then(r => r.data),
  update: (id: number, data: BlockUpdate) => client.put<MaintenanceBlock>(`/api/maintenance/blocks/${id}`, data).then(r => r.data),
  delete: (id: number) => client.delete(`/api/maintenance/blocks/${id}`),
}
