import { api } from '../axios'

export interface Category {
  category_id: number
  site_id: number
  name: string
  slug: string
  description: string | null
  show_in_menu: number
  sort_order: number
  created_at: string
}

export interface CategoryPayload {
  name?: string
  slug?: string
  description?: string
  show_in_menu?: number
  sort_order?: number
}

export const categoriesApi = {
  list: () => api.get<Category[]>('/admin/category').then((r) => r.data),

  create: (data: CategoryPayload) =>
    api.post<Category>('/admin/category', data).then((r) => r.data),

  update: (id: number, data: CategoryPayload) =>
    api.put<Category>(`/admin/category/${id}`, data).then((r) => r.data),

  delete: (id: number) => api.delete(`/admin/category/${id}`),
}
