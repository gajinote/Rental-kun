import client from './client'
import type { AddressLocation } from '../types'

export const locationsApi = {
  getAll: () => client.get<AddressLocation[]>('/api/locations').then(r => r.data),
  getById: (id: number) => client.get<AddressLocation>(`/api/locations/${id}`).then(r => r.data),
  create: (data: Omit<AddressLocation, 'location_id'>) => client.post<AddressLocation>('/api/locations', data).then(r => r.data),
  update: (id: number, data: Partial<Omit<AddressLocation, 'location_id'>>) => client.put<AddressLocation>(`/api/locations/${id}`, data).then(r => r.data),
  delete: (id: number) => client.delete(`/api/locations/${id}`),
}
