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

function formatDate(d: string | null) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function PagesPage() {
  const qc = useQueryClient()
  const [page, setPage]               = useState(1)
  const [search, setSearch]           = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['pages', page, search, statusFilter],
    queryFn: () => articlesApi.list({ page, q: search || undefined, status: statusFilter || undefined, type: 'halaman' } as any),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => articlesApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pages'] }); setDeleteTarget(null) },
  })

  const STATUS_TABS = [
    { label: 'Semua', value: '' }, { label: 'Draft', value: 'draft' },
    { label: 'Publish', value: 'publish' }, { label: 'Archive', value: 'archive' },
  ]

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Halaman Statis"
        subtitle="Konten tetap seperti Tentang Kami, Kontak, Kebijakan Privasi"
        action={
          <Link to="/pages/new">
            <Button style={{ background: '#e63946', border: 'none', color: '#fff' }}>+ Halaman Baru</Button>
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
              placeholder="Cari halaman..." style={{ width: 200 }} />
          </div>
        </div>

        {/* Table */}
        {isLoading ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat...</div>
        ) : !data || data.data.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Belum ada halaman statis</div>
        ) : (
          <div style={{ border: '1px solid var(--sidebar-border)', borderRadius: 8, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--sidebar-label-bg)' }}>
                  <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: 'var(--sidebar-text)', borderBottom: '1px solid var(--sidebar-border)' }}>Judul</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: 'var(--sidebar-text)', borderBottom: '1px solid var(--sidebar-border)' }}>Slug</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: 'var(--sidebar-text)', borderBottom: '1px solid var(--sidebar-border)' }}>Status</th>
                  <th style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: 'var(--sidebar-text)', borderBottom: '1px solid var(--sidebar-border)' }}>Diperbarui</th>
                  <th style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: 'var(--sidebar-text)', borderBottom: '1px solid var(--sidebar-border)' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((item, i) => (
                  <tr key={item.post_id} style={{ background: i % 2 === 0 ? 'var(--topbar-bg)' : 'transparent', borderBottom: '1px solid var(--sidebar-border)' }}>
                    <td style={{ padding: '10px 14px', color: 'var(--sidebar-text-active)', fontWeight: 500 }}>{item.title}</td>
                    <td style={{ padding: '10px 14px', color: 'var(--sidebar-text)', fontFamily: 'monospace', fontSize: 12 }}>{item.slug}</td>
                    <td style={{ padding: '10px 14px' }}><StatusBadge status={item.status} /></td>
                    <td style={{ padding: '10px 14px', color: 'var(--sidebar-text)', fontSize: 12 }}>{formatDate(item.updated_at)}</td>
                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <Link to="/pages/$pageId/edit" params={{ pageId: String(item.post_id) }}>
                          <Button variant="outline" size="sm">Edit</Button>
                        </Link>
                        <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(item)}>Hapus</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && data.total > 20 && (
          <div style={{ marginTop: 16 }}>
            <Pagination page={page} total={data.total} perPage={20} onPageChange={setPage} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Halaman"
        description={`Hapus halaman "${deleteTarget?.title}"?`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.post_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
