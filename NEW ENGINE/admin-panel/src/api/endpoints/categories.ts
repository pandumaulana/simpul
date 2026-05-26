import { api } from '../axios'

export interface Category {
  category_id: number
  site_id: number
  name: string
  slug: string
  description: string | null
  created_at: string
}

export interface CategoryPayload {
  name: string
  slug?: string
  description?: string
}

export const categoriesApi = {
  list: () => api.get<Category[]>('/admin/category').then((r) => r.data),

  create: (data: CategoryPayload) =>
    api.post<Category>('/admin/category', data).then((r) => r.data),

  update: (id: number, data: CategoryPayload) =>
    api.put<Category>(`/admin/category/${id}`, data).then((r) => r.data),

  delete: (id: number) => api.delete(`/admin/category/${id}`),
}
