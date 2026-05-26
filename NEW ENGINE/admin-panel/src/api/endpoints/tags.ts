import { api } from '../axios'

export interface Tag {
  tag_id: number
  site_id: number
  name: string
  slug: string
  created_at: string
}

export interface TagPayload {
  name: string
}

export const tagsApi = {
  list: (search?: string) =>
    api.get<Tag[]>('/admin/tag', { params: search ? { q: search } : undefined }).then((r) => r.data),

  create: (data: TagPayload) =>
    api.post<Tag>('/admin/tag', data).then((r) => r.data),

  delete: (id: number) => api.delete(`/admin/tag/${id}`),
}
