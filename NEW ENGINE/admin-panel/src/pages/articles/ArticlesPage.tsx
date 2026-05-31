import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { articlesApi, sitesApi, type Article } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Pagination } from '@/components/shared/Pagination'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { useAuthStore } from '@/stores'

const STATUS_TABS = [
  { label: 'Semua', value: '' },
  { label: 'Draft', value: 'draft' },
  { label: 'Pending', value: 'pending' },
  { label: 'Publish', value: 'publish' },
  { label: 'Archive', value: 'archive' },
]

const CAN_PUBLISH_ROLES = ['superadmin', 'admin', 'editor']

function getTransitions(status: string, role: string): string[] {
  const canPublish = CAN_PUBLISH_ROLES.includes(role)
  const map: Record<string, string[]> = {
    draft:   canPublish ? ['publish', 'pending'] : ['pending'],
    pending: canPublish ? ['publish', 'draft'] : ['draft'],
    publish: ['archive'],
    archive: [],
  }
  return map[status] ?? []
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Submit ke Pending',
  publish: 'Publish',
  draft:   'Kembalikan ke Draft',
  archive: 'Archive',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: '2-digit' })
}

export function ArticlesPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const role = user?.role ?? 'viewer'

  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [page, setPage] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null)
  const [cloningId, setCloningId] = useState<number | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [selectedSiteId, setSelectedSiteId] = useState<number | undefined>(undefined)

  const isSuperadmin = role === 'superadmin'
  const siteIds = user?.site_ids ?? []

  const { data: sitesData } = useQuery({
    queryKey: ['sites'],
    queryFn: sitesApi.list,
  })
  const availableSites = sitesData?.filter((s) => siteIds.includes(s.site_id)) ?? []
  const siteMap = Object.fromEntries((sitesData ?? []).map((s) => [s.site_id, s.site_domain]))

  const isLocalDev = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  const apiBase = (import.meta.env.VITE_API_URL as string | undefined) ?? ''
  const getArticleUrl = (slug: string, categorySlug: string | null, siteId: number) => {
    const path = categorySlug ? `${categorySlug}/${slug}` : slug
    if (isLocalDev) return `${apiBase}/${path}`
    const domain = siteMap[siteId]
    return domain ? `//${domain}/${path}` : `/${path}`
  }

  const { data, isLoading } = useQuery({
    queryKey: ['articles', { status: statusFilter, q: search, page, site_id: selectedSiteId }],
    queryFn: () => articlesApi.list({
      status: statusFilter || undefined,
      q: search || undefined,
      page,
      site_id: selectedSiteId,
    }),
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['articles'] })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => articlesApi.delete(id),
    onSuccess: () => { invalidate(); setDeleteTarget(null) },
  })

  const changeStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      articlesApi.changeStatus(id, status),
    onSuccess: invalidate,
  })

  const cloneMutation = useMutation({
    mutationFn: (id: number) => articlesApi.clone(id),
    onSuccess: (cloned) => {
      invalidate()
      setCloningId(null)
      navigate({ to: '/articles/$articleId/edit', params: { articleId: String(cloned.post_id) } })
    },
    onError: () => setCloningId(null),
  })

  const bulkMutation = useMutation({
    mutationFn: ({ action }: { action: 'publish' | 'archive' | 'delete' }) =>
      articlesApi.bulk(Array.from(selected), action),
    onSuccess: () => { invalidate(); setSelected(new Set()) },
  })

  const handleSearch = () => { setSearch(searchInput); setPage(1) }

  const canDelete = ['superadmin', 'admin', 'editor'].includes(role)
  const canPublish = CAN_PUBLISH_ROLES.includes(role)

  const allIds = data?.data.map((a) => a.post_id) ?? []
  const toggleAll = () =>
    setSelected((prev) => prev.size === allIds.length ? new Set() : new Set(allIds))
  const toggleOne = (id: number) =>
    setSelected((prev) => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s })

  const thStyle: React.CSSProperties = {
    padding: '10px 12px', textAlign: 'left', fontSize: 12, fontWeight: 600,
    color: 'var(--sidebar-text)', background: 'var(--sidebar-label-bg)',
    borderBottom: '1px solid var(--sidebar-border)',
  }
  const tdStyle: React.CSSProperties = {
    padding: '10px 12px', fontSize: 13, color: 'var(--sidebar-text-active)',
    borderBottom: '1px solid var(--sidebar-border)', verticalAlign: 'middle',
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Artikel"
        subtitle="Kelola semua artikel"
        action={
          <Link to="/articles/new">
            <Button style={{ background: '#e63946', border: 'none' }}>+ Artikel Baru</Button>
          </Link>
        }
      />

      {/* Filter bar */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 0,
        padding: '0 24px', borderBottom: '1px solid var(--sidebar-border)',
        background: 'var(--topbar-bg)',
      }}>
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setStatusFilter(tab.value); setPage(1); setSelected(new Set()) }}
            style={{
              padding: '10px 14px', border: 'none', background: 'transparent',
              cursor: 'pointer', fontSize: 13,
              color: statusFilter === tab.value ? '#e63946' : 'var(--sidebar-text)',
              borderBottom: statusFilter === tab.value ? '2px solid #e63946' : '2px solid transparent',
              fontWeight: statusFilter === tab.value ? 600 : 400, whiteSpace: 'nowrap',
            }}
          >
            {tab.label}
          </button>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, padding: '6px 0', alignItems: 'center' }}>
          {/* Site selector — superadmin only, hanya muncul jika punya > 1 site */}
          {isSuperadmin && availableSites.length > 1 && (
            <select
              value={selectedSiteId ?? ''}
              onChange={(e) => {
                setSelectedSiteId(e.target.value ? Number(e.target.value) : undefined)
                setPage(1)
                setSelected(new Set())
              }}
              style={{
                height: 32, padding: '0 8px', fontSize: 12,
                border: '1px solid var(--sidebar-border)',
                borderRadius: 6, background: 'var(--topbar-bg)',
                color: selectedSiteId ? '#e63946' : 'var(--sidebar-text)',
                cursor: 'pointer', outline: 'none',
              }}
            >
              <option value="">Semua Site</option>
              {availableSites.map((s) => (
                <option key={s.site_id} value={s.site_id}>{s.site_name} ({s.site_domain})</option>
              ))}
            </select>
          )}
          <Input
            placeholder="Cari artikel..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            style={{ width: 200, height: 32 }}
          />
          <Button variant="outline" size="sm" onClick={handleSearch} style={{ height: 32 }}>
            Cari
          </Button>
        </div>
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div style={{
          display: 'flex', gap: 8, alignItems: 'center',
          padding: '8px 24px', background: 'var(--sidebar-label-bg)',
          borderBottom: '1px solid var(--sidebar-border)',
        }}>
          <span style={{ fontSize: 13, color: 'var(--sidebar-text)', marginRight: 4 }}>
            {selected.size} dipilih
          </span>
          {canPublish && (
            <Button
              size="sm"
              style={{ background: '#16a34a', border: 'none', color: '#fff' }}
              onClick={() => bulkMutation.mutate({ action: 'publish' })}
              disabled={bulkMutation.isPending}
            >
              Publish
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => bulkMutation.mutate({ action: 'archive' })}
            disabled={bulkMutation.isPending}
          >
            Archive
          </Button>
          {canDelete && (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => bulkMutation.mutate({ action: 'delete' })}
              disabled={bulkMutation.isPending}
            >
              Hapus
            </Button>
          )}
        </div>
      )}

      {/* Table */}
      <div style={{ flex: 1, padding: 24, display: 'flex', flexDirection: 'column' }}>
        <div style={{
          background: 'var(--topbar-bg)', border: '1px solid var(--sidebar-border)',
          borderRadius: 8, overflow: 'hidden',
        }}>
          {isLoading ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat…</div>
          ) : !data || data.data.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--sidebar-text)' }}>Tidak ada artikel</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ ...thStyle, width: 36 }}>
                    <input
                      type="checkbox"
                      checked={allIds.length > 0 && selected.size === allIds.length}
                      onChange={toggleAll}
                      style={{ cursor: 'pointer' }}
                    />
                  </th>
                  <th style={thStyle}>Judul</th>
                  <th style={{ ...thStyle, width: 100 }}>Status</th>
                  <th style={{ ...thStyle, width: 120 }}>Penulis</th>
                  <th style={{ ...thStyle, width: 100 }}>Tanggal</th>
                  <th style={{ ...thStyle, width: 80 }}></th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((row) => {
                  const transitions = getTransitions(row.status, role)
                  return (
                    <tr key={row.post_id}>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={selected.has(row.post_id)}
                          onChange={() => toggleOne(row.post_id)}
                          style={{ cursor: 'pointer' }}
                        />
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                          {row.image ? (
                            <img
                              src={`${import.meta.env.VITE_STORAGE_URL ?? '/storage'}/${row.image}`}
                              alt=""
                              style={{ width: 56, height: 40, objectFit: 'cover', borderRadius: 4, flexShrink: 0, background: '#e2e8f0' }}
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                            />
                          ) : (
                            <div style={{ width: 56, height: 40, borderRadius: 4, background: '#e2e8f0', flexShrink: 0 }} />
                          )}
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <Link
                                to="/articles/$articleId/edit"
                                params={{ articleId: String(row.post_id) }}
                                style={{ textDecoration: 'none', color: 'var(--sidebar-text-active)', fontWeight: 500 }}
                              >
                                {row.title}
                              </Link>
                              {row.status === 'publish' && (
                                <a
                                  href={getArticleUrl(row.slug, row.category_slug, row.site_id)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Lihat artikel"
                                  style={{ color: 'var(--sidebar-text)', lineHeight: 1, flexShrink: 0 }}
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                                    <polyline points="15 3 21 3 21 9"/>
                                    <line x1="10" y1="14" x2="21" y2="3"/>
                                  </svg>
                                </a>
                              )}
                            </div>
                            {row.category_name && (
                              <div style={{ fontSize: 11, color: 'var(--sidebar-text)', marginTop: 2 }}>
                                {row.category_name}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td style={tdStyle}><StatusBadge status={row.status} /></td>
                      <td style={{ ...tdStyle, fontSize: 12, color: 'var(--sidebar-text)' }}>{row.author_name}</td>
                      <td style={{ ...tdStyle, fontSize: 12, color: 'var(--sidebar-text)', whiteSpace: 'nowrap' }}>
                        {formatDate(row.created_at)}
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>
                        <DropdownMenu>
                          <DropdownMenuTrigger style={{ fontSize: 18, padding: '0 8px', background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: 4 }}>
                            ⋮
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>
                              <Link
                                to="/articles/$articleId/edit"
                                params={{ articleId: String(row.post_id) }}
                                style={{ textDecoration: 'none', color: 'inherit', display: 'block', width: '100%' }}
                              >
                                Edit
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <a
                                href={getArticleUrl(row.slug, row.category_slug, row.site_id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ textDecoration: 'none', color: 'inherit', display: 'block', width: '100%' }}
                              >
                                Lihat Artikel ↗
                              </a>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => { setCloningId(row.post_id); cloneMutation.mutate(row.post_id) }}
                              disabled={cloningId === row.post_id}
                            >
                              {cloningId === row.post_id ? 'Menyalin...' : 'Duplikat'}
                            </DropdownMenuItem>

                            {transitions.length > 0 && <DropdownMenuSeparator />}
                            {transitions.map((status) => (
                              <DropdownMenuItem
                                key={status}
                                onClick={() => changeStatusMutation.mutate({ id: row.post_id, status })}
                              >
                                {STATUS_LABELS[status] ?? status}
                              </DropdownMenuItem>
                            ))}

                            {canDelete && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => setDeleteTarget(row)} style={{ color: '#dc2626' }}>
                                  Hapus
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          <Pagination page={page} total={data?.total ?? 0} perPage={20} onChange={(p) => setPage(p)} />
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Artikel"
        description={`Hapus artikel "${deleteTarget?.title}"? Tindakan ini tidak dapat dibatalkan.`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.post_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
