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
  const cat = item.category_slug ?? item.category_name?.toLowerCase().replace(/\s+/g, '-') ?? 'gallery'
  return `${siteUrl}/${cat}/${item.slug}`
}

function getThumb(article: Article) {
  if (!article.image) return null
  return article.image.startsWith('http') ? article.image : `${storageUrl}/${article.image}`
}

function photoCount(content: string | null): number {
  try { return content ? JSON.parse(content).length : 0 } catch { return 0 }
}

export function GalleryPage() {
  const qc = useQueryClient()
  const [page, setPage]         = useState(1)
  const [search, setSearch]     = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['gallery', page, search, statusFilter],
    queryFn: () => articlesApi.list({ page, q: search || undefined, status: statusFilter || undefined, type: 'gallery' }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => articlesApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['gallery'] }); setDeleteTarget(null) },
  })

  const STATUS_TABS = [
    { label: 'Semua', value: '' }, { label: 'Draft', value: 'draft' },
    { label: 'Pending', value: 'pending' }, { label: 'Publish', value: 'publish' },
    { label: 'Archive', value: 'archive' },
  ]

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Galeri Foto"
        subtitle="Kumpulan galeri foto"
        action={
          <Link to="/gallery/new">
            <Button style={{ background: '#e63946', border: 'none', color: '#fff' }}>+ Galeri Baru</Button>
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
              placeholder="Cari galeri..." style={{ width: 200 }} />
          </div>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat...</div>
        ) : !data || data.data.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Belum ada galeri</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
            {data.data.map((item) => {
              const thumb = getThumb(item)
              const count = photoCount(item.content)
              return (
                <div key={item.post_id} style={{ background: 'var(--topbar-bg)', border: '1px solid var(--sidebar-border)', borderRadius: 8, overflow: 'hidden' }}>
                  <div style={{ position: 'relative', aspectRatio: '4/3', background: 'var(--sidebar-label-bg)' }}>
                    {thumb ? (
                      <img src={thumb} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>🖼</div>
                    )}
                    <span style={{ position: 'absolute', bottom: 6, right: 6, background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 10 }}>
                      {count} foto
                    </span>
                  </div>
                  <div style={{ padding: '10px 12px' }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--sidebar-text-active)', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <StatusBadge status={item.status} />
                      <div style={{ display: 'flex', gap: 4 }}>
                        {item.status === 'publish' && (
                          <a href={postUrl(item)} target="_blank" rel="noopener noreferrer">
                            <Button variant="outline" size="sm">Lihat</Button>
                          </a>
                        )}
                        <Link to="/gallery/$galleryId/edit" params={{ galleryId: String(item.post_id) }}>
                          <Button variant="outline" size="sm">Edit</Button>
                        </Link>
                        <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(item)}>Hapus</Button>
                      </div>
                    </div>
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
        title="Hapus Galeri"
        description={`Hapus galeri "${deleteTarget?.title}"?`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.post_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
