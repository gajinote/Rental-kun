import client from './client'
import type { RequestStatus } from '../types'

export const statusesApi = {
  getRequestStatuses: () =>
    client.get<RequestStatus[]>('/api/statuses/request').then(r => r.data),
}
