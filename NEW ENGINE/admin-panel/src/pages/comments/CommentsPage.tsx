import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { commentsApi, type Comment } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const STATUS_TABS = [
  { label: 'Semua', value: '' },
  { label: 'Pending', value: 'pending' },
  { label: 'Disetujui', value: 'approved' },
  { label: 'Spam', value: 'spam' },
  { label: 'Sampah', value: 'trash' },
]

const STATUS_COLOR: Record<string, { bg: string; color: string }> = {
  pending:  { bg: '#fef9c3', color: '#854d0e' },
  approved: { bg: '#dcfce7', color: '#166534' },
  spam:     { bg: '#fee2e2', color: '#991b1b' },
  trash:    { bg: '#f1f5f9', color: '#475569' },
}

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending', approved: 'Disetujui', spam: 'Spam', trash: 'Sampah',
}

function StatusBadge({ status }: { status: string }) {
  const c = STATUS_COLOR[status] ?? STATUS_COLOR.pending
  return (
    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 12,
      background: c.bg, color: c.color }}>
      {STATUS_LABEL[status] ?? status}
    </span>
  )
}

function relTime(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (m < 1) return 'baru saja'
  if (m < 60) return `${m} mnt lalu`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} jam lalu`
  return `${Math.floor(h / 24)} hari lalu`
}

export function CommentsPage() {
  const qc = useQueryClient()
  const [page, setPage]             = useState(1)
  const [statusFilter, setStatus]   = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch]         = useState('')
  const [selected, setSelected]     = useState<Set<number>>(new Set())
  const [deleteTarget, setDeleteTarget] = useState<Comment | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['comments', page, statusFilter, search],
    queryFn: () => commentsApi.list({ page, status: statusFilter || undefined, q: search || undefined }),
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['comments'] })

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) => commentsApi.setStatus(id, status),
    onSuccess: invalidate,
  })

  const deleteMut = useMutation({
    mutationFn: (id: number) => commentsApi.delete(id),
    onSuccess: () => { invalidate(); setDeleteTarget(null) },
  })

  const bulkMut = useMutation({
    mutationFn: ({ action }: { action: 'approve' | 'spam' | 'trash' }) =>
      commentsApi.bulk(Array.from(selected), action),
    onSuccess: () => { invalidate(); setSelected(new Set()) },
  })

  const toggleSelect = (id: number) => {
    setSelected(prev => {
      const s = new Set(prev)
      s.has(id) ? s.delete(id) : s.add(id)
      return s
    })
  }
  const toggleAll = () => {
    if (!data) return
    const allIds = data.data.map(c => c.comment_id)
    setSelected(prev => prev.size === allIds.length ? new Set() : new Set(allIds))
  }

  const rowStyle: React.CSSProperties = { borderBottom: '1px solid var(--sidebar-border)', verticalAlign: 'top' }
  const thStyle: React.CSSProperties = { padding: '10px 12px', textAlign: 'left', fontSize: 12, fontWeight: 600,
    color: 'var(--sidebar-text)', background: 'var(--sidebar-label-bg)', borderBottom: '1px solid var(--sidebar-border)' }
  const tdStyle: React.CSSProperties = { padding: '10px 12px', fontSize: 13, color: 'var(--sidebar-text-active)' }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader title="Komentar" subtitle="Moderasi komentar pembaca" />

      <div style={{ padding: 24 }}>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: '1px solid var(--sidebar-border)' }}>
          {STATUS_TABS.map(tab => (
            <button key={tab.value}
              onClick={() => { setStatus(tab.value); setPage(1); setSelected(new Set()) }}
              style={{ padding: '6px 14px', background: 'transparent', border: 'none',
                borderBottom: statusFilter === tab.value ? '2px solid #e63946' : '2px solid transparent',
                cursor: 'pointer', fontSize: 13,
                fontWeight: statusFilter === tab.value ? 700 : 400,
                color: statusFilter === tab.value ? '#e63946' : 'var(--sidebar-text)' }}>
              {tab.label}
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', gap: 8, paddingBottom: 8 }}>
            <Input value={searchInput} onChange={e => setSearchInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { setSearch(searchInput); setPage(1) } }}
              placeholder="Cari komentar…" style={{ width: 200 }} />
          </div>
        </div>

        {/* Bulk actions */}
        {selected.size > 0 && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 12, padding: '8px 12px',
            background: 'var(--sidebar-label-bg)', borderRadius: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--sidebar-text)' }}>{selected.size} dipilih</span>
            <Button size="sm" style={{ background: '#16a34a', border: 'none', color: '#fff' }}
              onClick={() => bulkMut.mutate({ action: 'approve' })} disabled={bulkMut.isPending}>
              Setujui
            </Button>
            <Button size="sm" variant="outline"
              onClick={() => bulkMut.mutate({ action: 'spam' })} disabled={bulkMut.isPending}>
              Tandai Spam
            </Button>
            <Button size="sm" variant="destructive"
              onClick={() => bulkMut.mutate({ action: 'trash' })} disabled={bulkMut.isPending}>
              Pindah Sampah
            </Button>
          </div>
        )}

        {isLoading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat…</div>
        ) : !data || data.data.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--sidebar-text)' }}>Tidak ada komentar</div>
        ) : (
          <div style={{ border: '1px solid var(--sidebar-border)', borderRadius: 8, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ ...thStyle, width: 36 }}>
                    <input type="checkbox" checked={selected.size === data.data.length}
                      onChange={toggleAll} style={{ cursor: 'pointer' }} />
                  </th>
                  <th style={thStyle}>Komentar</th>
                  <th style={{ ...thStyle, width: 180 }}>Artikel</th>
                  <th style={{ ...thStyle, width: 90 }}>Status</th>
                  <th style={{ ...thStyle, width: 100 }}>Waktu</th>
                  <th style={{ ...thStyle, width: 180, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map(c => (
                  <tr key={c.comment_id} style={rowStyle}>
                    <td style={{ ...tdStyle, textAlign: 'center' }}>
                      <input type="checkbox" checked={selected.has(c.comment_id)}
                        onChange={() => toggleSelect(c.comment_id)} style={{ cursor: 'pointer' }} />
                    </td>
                    <td style={tdStyle}>
                      <div style={{ fontWeight: 600, marginBottom: 3 }}>{c.author_name}
                        {c.author_email && (
                          <span style={{ fontSize: 11, color: 'var(--sidebar-text)', fontWeight: 400, marginLeft: 6 }}>
                            {c.author_email}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--sidebar-text)', lineHeight: 1.5,
                        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {c.parent_id && <span style={{ color: 'var(--sidebar-text)', fontSize: 11, marginRight: 4 }}>↩</span>}
                        {c.content}
                      </div>
                    </td>
                    <td style={{ ...tdStyle, fontSize: 12 }}>
                      {c.post_title ? (
                        <span style={{ color: 'var(--sidebar-text)', lineHeight: 1.4,
                          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {c.post_title}
                        </span>
                      ) : '—'}
                    </td>
                    <td style={tdStyle}><StatusBadge status={c.status} /></td>
                    <td style={{ ...tdStyle, fontSize: 11, color: 'var(--sidebar-text)' }}>{relTime(c.created_at)}</td>
                    <td style={{ ...tdStyle, textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        {c.status !== 'approved' && (
                          <Button size="sm" style={{ background: '#16a34a', border: 'none', color: '#fff', fontSize: 11 }}
                            onClick={() => statusMut.mutate({ id: c.comment_id, status: 'approved' })}
                            disabled={statusMut.isPending}>
                            Setujui
                          </Button>
                        )}
                        {c.status !== 'spam' && (
                          <Button size="sm" variant="outline" style={{ fontSize: 11 }}
                            onClick={() => statusMut.mutate({ id: c.comment_id, status: 'spam' })}
                            disabled={statusMut.isPending}>
                            Spam
                          </Button>
                        )}
                        <Button size="sm" variant="destructive" style={{ fontSize: 11 }}
                          onClick={() => setDeleteTarget(c)}>
                          Hapus
                        </Button>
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
            <Pagination page={page} total={data.total} perPage={20} onChange={setPage} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Komentar"
        description={`Hapus komentar dari "${deleteTarget?.author_name}"?`}
        onConfirm={() => deleteTarget && deleteMut.mutate(deleteTarget.comment_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMut.isPending}
      />
    </div>
  )
}
