import { api } from '../axios'

export interface LoginPayload {
  email: string
  password: string
}

export interface UserProfile {
  id: number
  email: string
  name: string
  role: string
  site_ids: number[]
}

export const authApi = {
  login: (data: LoginPayload) =>
    api.post<UserProfile>('/auth/login', data).then((r) => r.data),

  logout: () => api.post('/auth/logout'),

  refresh: () => api.post('/auth/refresh'),

  me: () => api.get<UserProfile>('/admin/me').then((r) => r.data),
}
