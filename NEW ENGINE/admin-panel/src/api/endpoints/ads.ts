import { api } from '../axios'

export interface Ad {
  ads_id: number
  site_id: number
  site_name?: string
  user_id: number
  title: string
  position: string
  type: 'image' | 'script'
  image: string | null
  link: string | null
  script: string | null
  start_date: string | null
  end_date: string | null
  status: 'active' | 'inactive'
  view_count: number
  click_count: number
  created_at: string
  updated_at: string
}

export interface AdListParams {
  site_id?: string
  status?: string
  position?: string
}

export const POSITIONS: { value: string; label: string }[] = [
  { value: 'header_banner',  label: 'Header Banner (728×90)' },
  { value: 'sidebar_top',    label: 'Sidebar Atas (300×250)' },
  { value: 'sidebar_mid',    label: 'Sidebar Tengah (300×250)' },
  { value: 'in_content_1',   label: 'In-Content 1 (setelah par. 3)' },
  { value: 'in_content_2',   label: 'In-Content 2 (setelah par. 7)' },
  { value: 'bottom_home',    label: 'Bawah Homepage' },
  { value: 'flying_left',    label: 'Flying Banner Kiri' },
  { value: 'flying_right',   label: 'Flying Banner Kanan' },
  { value: 'footer_banner',  label: 'Footer Banner (728×90)' },
]

export const adsApi = {
  list: (params?: AdListParams) =>
    api.get<Ad[]>('/admin/ads', { params }).then((r) => r.data),

  get: (id: number) =>
    api.get<Ad>(`/admin/ads/${id}`).then((r) => r.data),

  create: (data: FormData) =>
    api.post<Ad>('/admin/ads', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),

  update: (id: number, data: FormData) =>
    api.post<Ad>(`/admin/ads/${id}`, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),

  delete: (id: number) => api.delete(`/admin/ads/${id}`),

  toggle: (id: number) =>
    api.patch<Ad>(`/admin/ads/${id}/toggle`).then((r) => r.data),
}
