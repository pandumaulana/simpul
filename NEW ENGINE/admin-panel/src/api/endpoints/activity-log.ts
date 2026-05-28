import { api } from '../axios'

export interface ActivityLog {
  log_id: number
  user_id: number | null
  site_id: number | null
  action: string
  entity_type: string | null
  entity_id: number | null
  description: string | null
  old_value: string | null
  new_value: string | null
  ip_address: string | null
  user_email: string | null
  created_at: string
}

export interface ActivityLogListResponse {
  data: ActivityLog[]
  total: number
  page: number
  per_page: number
}

export interface ActivityLogParams {
  page?: number
  action?: string
  q?: string
  from?: string
  to?: string
}

export const activityLogApi = {
  list: (params?: ActivityLogParams) =>
    api.get<ActivityLogListResponse>('/admin/activity-log', { params }).then((r) => r.data),
}

export const contentApi = {
  pendingCount: () =>
    api.get<{ count: number }>('/admin/content/pending-count').then((r) => r.data.count),
}
