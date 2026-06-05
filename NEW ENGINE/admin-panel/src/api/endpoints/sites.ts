import { api } from '../axios'

export interface Site {
  site_id: number
  site_name: string
  site_domain: string
  site_title: string
  site_tagline: string | null
  site_desc: string | null
  site_keyword: string | null
  site_logo: string | null
  site_favicon: string | null
  site_color: string
  site_company: string | null
  site_address: string | null
  site_workshop: string | null
  site_email: string | null
  site_phone: string | null
  site_social: {
    twitter?: string
    instagram?: string
    facebook?: string
    youtube?: string
    tiktok?: string
  } | null
  site_ga_id: string | null
  site_adsense_id: string | null
  trakteer_url: string | null
  site_status: 'active' | 'maintenance' | 'inactive'
  created_at: string
  updated_at: string
}

export type SitePayload = Omit<Site, 'site_id' | 'created_at' | 'updated_at'>

export const sitesApi = {
  list: () => api.get<Site[]>('/admin/sites').then((r) => r.data),

  get: (id: number) => api.get<Site>(`/admin/sites/${id}`).then((r) => r.data),

  create: (data: Partial<SitePayload>) =>
    api.post<Site>('/admin/sites', data).then((r) => r.data),

  update: (id: number, data: Partial<SitePayload>) =>
    api.put<Site>(`/admin/sites/${id}`, data).then((r) => r.data),

  delete: (id: number) => api.delete(`/admin/sites/${id}`),

  uploadLogo: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return api
      .post<{ path: string }>('/admin/sites/upload-logo', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.path)
  },
}
