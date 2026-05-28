import { api } from '../axios'

export interface ReportParams {
  start_date?: string
  end_date?: string
}

export interface BySiteData {
  monthly: { month: string; total: number }[]
  total: number
  start: string
  end: string
}

export interface AuthorRow  { author_id: number; name: string; total: number; percent: number }
export interface EditorRow  { editor_id: number; name: string; total: number; percent: number }
export interface CategoryRow { category_id: number; name: string; total: number; percent: number }
export interface ContentRow {
  post_id: number; title: string; slug: string
  view_count: number; published_at: string
  category_name: string; author_name: string
}

export const reportsApi = {
  bySite: (p?: ReportParams) =>
    api.get<BySiteData>('/admin/reports/by-site', { params: p }).then((r) => r.data),

  byAuthor: (p?: ReportParams) =>
    api.get<{ authors: AuthorRow[]; grand_total: number }>('/admin/reports/by-author', { params: p }).then((r) => r.data),

  byEditor: (p?: ReportParams) =>
    api.get<{ editors: EditorRow[]; grand_total: number }>('/admin/reports/by-editor', { params: p }).then((r) => r.data),

  byContent: (p?: ReportParams) =>
    api.get<{ articles: ContentRow[] }>('/admin/reports/by-content', { params: p }).then((r) => r.data),

  byCategory: (p?: ReportParams) =>
    api.get<{ categories: CategoryRow[]; grand_total: number }>('/admin/reports/by-category', { params: p }).then((r) => r.data),

  exportCsv: async (type: string, p?: ReportParams) => {
    const res = await api.get('/admin/reports/export', {
      params: { type, ...p },
      responseType: 'blob',
    })
    const url  = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }))
    const a    = document.createElement('a')
    const cd   = res.headers['content-disposition'] ?? ''
    const name = cd.match(/filename="?([^"]+)"?/)?.[1] ?? `report-${type}.csv`
    a.href = url; a.download = name; a.click()
    URL.revokeObjectURL(url)
  },
}
