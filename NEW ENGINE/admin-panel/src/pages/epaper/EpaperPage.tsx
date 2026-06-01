import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { articlesApi, type Article } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Pagination } from '@/components/shared/Pagination'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const storageUrl = import.meta.env.VITE_STORAGE_URL ?? '/storage'
const siteUrl    = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

function postUrl(item: Article) {
  const cat = item.category_slug ?? item.category_name?.toLowerCase().replace(/\s+/g, '-') ?? 'epaper'
  return `${siteUrl}/${cat}/${item.slug}`
}

function getThumb(article: Article) {
  if (!article.image) return null
  return article.image.startsWith('http') ? article.image : `${storageUrl}/${article.image}`
}

function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function EpaperPage() {
  const qc = useQueryClient()
  const [page, setPage]               = useState(1)
  const [search, setSearch]           = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['epaper', page, search, statusFilter],
    queryFn: () => articlesApi.list({ page, q: search || undefined, status: statusFilter || undefined, type: 'epaper' }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => articlesApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['epaper'] }); setDeleteTarget(null) },
  })

  const STATUS_TABS = [
    { label: 'Semua', value: '' }, { label: 'Draft', value: 'draft' },
    { label: 'Pending', value: 'pending' }, { label: 'Publish', value: 'publish' },
    { label: 'Archive', value: 'archive' },
  ]

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="E-paper"
        subtitle="Koran/majalah digital dalam format PDF"
        action={
          <Link to="/epaper/new">
            <Button style={{ background: '#e63946', border: 'none', color: '#fff' }}>+ E-paper Baru</Button>
          </Link>
        }
      />

      <div style={{ padding: 24 }}>
        {/* Status tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: '1px solid var(--sidebar-border)', paddingBottom: 0 }}>
          {STATUS_TABS.map((tab) => (
            <button key={tab.value} onClick={() => { setStatusFilter(tab.value); setPage(1) }}
              style={{ padding: '6px 14px', background: 'transparent', border: 'none', borderBottom: statusFilter === tab.value ? '2px solid #e63946' : '2px solid transparent', cursor: 'pointer', fontSize: 13, fontWeight: statusFilter === tab.value ? 700 : 400, color: statusFilter === tab.value ? '#e63946' : 'var(--sidebar-text)' }}>
              {tab.label}
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', gap: 8, paddingBottom: 8 }}>
            <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { setSearch(searchInput); setPage(1) } }}
              placeholder="Cari e-paper..." style={{ width: 200 }} />
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat...</div>
        ) : !data || data.data.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Belum ada e-paper</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.data.map((item) => {
              const thumb = getThumb(item)
              return (
                <div key={item.post_id} style={{ display: 'flex', gap: 14, padding: '12px 14px', background: 'var(--topbar-bg)', border: '1px solid var(--sidebar-border)', borderRadius: 8, alignItems: 'center' }}>
                  <div style={{ width: 52, height: 68, flexShrink: 0, background: 'var(--sidebar-label-bg)', borderRadius: 4, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--sidebar-border)' }}>
                    {thumb ? (
                      <img src={thumb} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                    ) : (
                      <span style={{ fontSize: 24 }}>📄</span>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--sidebar-text-active)', marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                    {item.excerpt && (
                      <div style={{ fontSize: 12, color: 'var(--sidebar-text)', marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.excerpt}</div>
                    )}
                    <div style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>
                      {item.content ? (
                        <span style={{ background: '#f0fdf4', color: '#166534', padding: '1px 6px', borderRadius: 4, fontSize: 11 }}>PDF tersedia</span>
                      ) : (
                        <span style={{ background: '#fef9c3', color: '#854d0e', padding: '1px 6px', borderRadius: 4, fontSize: 11 }}>Belum ada PDF</span>
                      )}
                      <span style={{ marginLeft: 8 }}>{formatDate(item.published_at)}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <StatusBadge status={item.status} />
                    {item.status === 'publish' && (
                      <a href={postUrl(item)} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm">Lihat</Button>
                      </a>
                    )}
                    <Link to="/epaper/$epaperId/edit" params={{ epaperId: String(item.post_id) }}>
                      <Button variant="outline" size="sm">Edit</Button>
                    </Link>
                    <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(item)}>Hapus</Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {data && data.total > 20 && (
          <div style={{ marginTop: 16 }}>
            <Pagination page={page} total={data.total} perPage={20} onChange={setPage} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus E-paper"
        description={`Hapus e-paper "${deleteTarget?.title}"?`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.post_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
