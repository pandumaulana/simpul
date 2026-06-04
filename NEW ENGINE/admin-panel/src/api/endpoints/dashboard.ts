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
  filepath?: string
}

export interface TrendPoint {
  day: string
  count: number
}

export interface StatusDistPoint {
  name: string
  value: number
}

export interface TopCategory {
  category: string
  count: number
}

export interface DashboardData {
  stats: DashboardStats
  recent_articles: RecentArticle[]
  recent_media: RecentMedia[]
  publish_trend: TrendPoint[]
  status_dist: StatusDistPoint[]
  top_categories: TopCategory[]
}

export const dashboardApi = {
  get: () => api.get<DashboardData>('/admin/dashboard').then((r) => r.data),
}
