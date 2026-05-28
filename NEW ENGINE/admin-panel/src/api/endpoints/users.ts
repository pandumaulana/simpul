import { api } from '../axios'

export interface User {
  user_id: number
  email: string
  role: 'superadmin' | 'admin' | 'editor' | 'author' | 'viewer'
  is_active: number
  last_login: string | null
  created_at: string
  full_name: string | null
  display_name: string | null
  profile_picture: string | null
  bio: string | null
  site_ids: number[]
  site_names: string[]
  generated_password?: string
}

export interface UserPayload {
  email: string
  full_name: string
  role: string
  site_ids?: number[]
  is_active?: number
}

export interface UserListParams {
  q?: string
  role?: string
}

export const usersApi = {
  list: (params?: UserListParams) =>
    api.get<User[]>('/admin/users', { params }).then((r) => r.data),

  get: (id: number) =>
    api.get<User>(`/admin/users/${id}`).then((r) => r.data),

  create: (data: UserPayload) =>
    api.post<User>('/admin/users', data).then((r) => r.data),

  update: (id: number, data: Partial<UserPayload>) =>
    api.put<User>(`/admin/users/${id}`, data).then((r) => r.data),

  delete: (id: number) => api.delete(`/admin/users/${id}`),

  resetPassword: (id: number) =>
    api
      .post<{ generated_password: string }>(`/admin/users/${id}/reset-password`)
      .then((r) => r.data),
}
