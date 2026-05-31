import { api } from '../axios'

export interface Article {
  post_id: number
  site_id: number
  author_id: number
  editor_id: number | null
  category_id: number | null
  title: string
  slug: string
  content: string
  excerpt: string
  image: string | null
  image_caption: string | null
  image_credit: string | null
  author_name: string
  editor_name: string | null
  category_name: string | null
  category_slug: string | null
  tag_list: string | null
  tag_ids: number[]
  type: string
  status: string
  is_headline: number
  is_featured: number
  is_indepth: number
  published_at: string | null
  scheduled_at: string | null
  meta_title: string | null
  meta_desc: string | null
  meta_keyword: string | null
  created_at: string
  updated_at: string
}

export interface ArticleListResponse {
  data: Article[]
  total: number
  page: number
  per_page: number
}

export interface ArticleListParams {
  page?: number
  status?: string
  category_id?: number
  q?: string
  type?: string
  site_id?: number
}

export interface ArticlePayload {
  title: string
  content: string
  excerpt?: string
  category_id?: number | null
  tag_ids?: number[]
  image?: string | null
  image_caption?: string | null
  image_credit?: string | null
  is_headline?: number
  is_featured?: number
  is_indepth?: number
  meta_title?: string | null
  meta_desc?: string | null
  meta_keyword?: string | null
  type?: string
  status?: string
  scheduled_at?: string | null
  published_at?: string | null
}

export interface ArticleRevision {
  revision_id: number
  post_id: number
  user_id: number
  user_name: string
  title: string
  note: string
  created_at: string
}

export const articlesApi = {
  list: (params?: ArticleListParams) =>
    api.get<ArticleListResponse>('/admin/content', { params }).then((r) => r.data),

  get: (id: number) =>
    api.get<Article>(`/admin/content/${id}`).then((r) => r.data),

  create: (data: ArticlePayload) =>
    api.post<Article>('/admin/content', data).then((r) => r.data),

  update: (id: number, data: Partial<ArticlePayload>) =>
    api.put<Article>(`/admin/content/${id}`, data).then((r) => r.data),

  delete: (id: number) => api.delete(`/admin/content/${id}`),

  changeStatus: (id: number, status: string) =>
    api.patch<Article>(`/admin/content/${id}/status`, { status }).then((r) => r.data),

  revisions: (id: number) =>
    api.get<ArticleRevision[]>(`/admin/content/${id}/revisions`).then((r) => r.data),

  restoreRevision: (id: number, revId: number) =>
    api.post<Article>(`/admin/content/${id}/revisions/${revId}/restore`).then((r) => r.data),

  clone: (id: number) =>
    api.post<Article>(`/admin/content/${id}/clone`).then((r) => r.data),

  bulk: (ids: number[], action: 'publish' | 'archive' | 'delete') =>
    api.post<{ affected: number }>('/admin/content/bulk', { ids, action }).then((r) => r.data),
}
