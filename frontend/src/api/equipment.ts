import client from './client'
import type { EquipmentItem, EquipmentType } from '../types'

export const equipmentApi = {
  getAll: () => client.get<EquipmentItem[]>('/api/equipment/items').then(r => r.data),
  getById: (id: number) => client.get<EquipmentItem>(`/api/equipment/items/${id}`).then(r => r.data),
  create: (data: Omit<EquipmentItem, 'item_id'>) => client.post<EquipmentItem>('/api/equipment/items', data).then(r => r.data),
  update: (id: number, data: Partial<EquipmentItem>) => client.put<EquipmentItem>(`/api/equipment/items/${id}`, data).then(r => r.data),
  delete: (id: number) => client.delete(`/api/equipment/items/${id}`),
}

export const equipmentTypesApi = {
  getAll: () => client.get<EquipmentType[]>('/api/equipment/types').then(r => r.data),
}
