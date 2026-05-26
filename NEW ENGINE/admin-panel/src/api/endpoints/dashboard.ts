import { api } from '../axios'

export interface DashboardStats {
  total: number
  draft: number
  pending: number
  published_this_month: number
}

export interface RecentArticle {
  post_id: number
  title: string
  status: string
  author_name: string
  created_at: string
}

export interface RecentMedia {
  media_id: number
  filename: string
  sizes: string
}

export interface DashboardData {
  stats: DashboardStats
  recent_articles: RecentArticle[]
  recent_media: RecentMedia[]
}

export const dashboardApi = {
  get: () => api.get<DashboardData>('/admin/dashboard').then((r) => r.data),
}
