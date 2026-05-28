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
  full_name?: string
  display_name?: string
  bio?: string
  social_media?: { twitter?: string; instagram?: string; facebook?: string }
  profile_picture?: string | null
}

export interface MeUpdatePayload {
  full_name: string
  display_name?: string
  bio?: string
  social_media?: { twitter?: string; instagram?: string; facebook?: string }
}

export const authApi = {
  login: (data: LoginPayload) =>
    api.post<UserProfile>('/auth/login', data).then((r) => r.data),

  logout: () => api.post('/auth/logout'),

  refresh: () => api.post('/auth/refresh'),

  me: () => api.get<UserProfile>('/admin/me').then((r) => r.data),
}

export const meApi = {
  update: (data: MeUpdatePayload) =>
    api.put<UserProfile>('/admin/me', data).then((r) => r.data),

  changePassword: (data: { current_password: string; new_password: string; confirm_password: string }) =>
    api.post<{ message: string }>('/admin/me/change-password', data).then((r) => r.data),

  uploadPhoto: (file: File) => {
    const form = new FormData()
    form.append('photo', file)
    return api.post<{ profile_picture: string }>('/admin/me/upload-photo', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data)
  },
}
