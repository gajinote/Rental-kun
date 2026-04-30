import client from './client'
import type { User, Party } from '../types'

export const usersApi = {
  getAll: () => client.get<User[]>('/api/users').then(r => r.data),
  getById: (id: number) => client.get<User>(`/api/users/${id}`).then(r => r.data),
  create: (data: Omit<User, 'user_id'>) => client.post<User>('/api/users', data).then(r => r.data),
  update: (id: number, data: Partial<User>) => client.put<User>(`/api/users/${id}`, data).then(r => r.data),
  delete: (id: number) => client.delete(`/api/users/${id}`),
}

export const partiesApi = {
  getAll: () => client.get<Party[]>('/api/parties').then(r => r.data),
  getById: (id: number) => client.get<Party>(`/api/parties/${id}`).then(r => r.data),
  create: (data: Omit<Party, 'party_id'>) => client.post<Party>('/api/parties', data).then(r => r.data),
  update: (id: number, data: Partial<Party>) => client.put<Party>(`/api/parties/${id}`, data).then(r => r.data),
  delete: (id: number) => client.delete(`/api/parties/${id}`),
}
