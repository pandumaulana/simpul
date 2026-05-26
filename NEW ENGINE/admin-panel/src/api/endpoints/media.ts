import { api } from '../axios'

export interface Media {
  media_id: number
  site_id: number
  user_id: number
  filename: string
  filepath: string
  mime_type: string
  file_size: number
  width: number | null
  height: number | null
  alt_text: string | null
  caption: string | null
  credit: string | null
  sizes: string | null
  created_at: string
}

export interface MediaListResponse {
  data: Media[]
  total: number
  page: number
}

export interface MediaUpdatePayload {
  alt_text?: string
  caption?: string
  credit?: string
}

export const mediaApi = {
  list: (page = 1) =>
    api.get<MediaListResponse>('/admin/media', { params: { page } }).then((r) => r.data),

  upload: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post<Media>('/admin/media', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data)
  },

  update: (id: number, data: MediaUpdatePayload) =>
    api.put<Media>(`/admin/media/${id}`, data).then((r) => r.data),

  delete: (id: number) => api.delete(`/admin/media/${id}`),
}
