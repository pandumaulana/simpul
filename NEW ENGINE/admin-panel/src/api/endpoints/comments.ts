import { api } from '../axios'

export interface Comment {
  comment_id: number
  post_id: number
  parent_id: number | null
  author_name: string
  author_email: string | null
  author_ip: string | null
  content: string
  status: 'pending' | 'approved' | 'spam' | 'trash'
  created_at: string
  post_title?: string
  post_slug?: string
}

export interface CommentListResponse {
  data: Comment[]
  total: number
  page: number
  per_page: number
}

export interface CommentListParams {
  page?: number
  status?: string
  post_id?: number
  q?: string
}

export const commentsApi = {
  list:   (params?: CommentListParams) =>
    api.get<CommentListResponse>('/admin/comments', { params }).then((r) => r.data),
  setStatus: (id: number, status: string) =>
    api.patch(`/admin/comments/${id}/status`, { status }).then((r) => r.data),
  delete: (id: number) =>
    api.delete(`/admin/comments/${id}`).then((r) => r.data),
  bulk:   (ids: number[], action: 'approve' | 'spam' | 'trash') =>
    api.post('/admin/comments/bulk', { ids, action }).then((r) => r.data),
}
