import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { activityLogApi, type ActivityLog } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { Input } from '@/components/ui/input'

const ACTION_COLORS: Record<string, string> = {
  'post.publish':  '#15803d',
  'post.draft':    '#94a3b8',
  'post.pending':  '#d97706',
  'post.archive':  '#6b7280',
  'post.delete':   '#dc2626',
  'user.create':   '#3b82f6',
  'user.delete':   '#dc2626',
  'ads.toggle':    '#7c3aed',
}

function actionColor(action: string): string {
  return ACTION_COLORS[action] ?? '#64748b'
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60_000)
  if (m < 1)  return 'baru saja'
  if (m < 60) return `${m} menit lalu`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} jam lalu`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d} hari lalu`
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

const ACTION_GROUPS = [
  { label: 'Semua', value: '' },
  { label: 'Publish', value: 'post.publish' },
  { label: 'Delete', value: 'post.delete' },
  { label: 'User', value: 'user.' },
  { label: 'Ads', value: 'ads.' },
]

export function ActivityLogPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['activity-log', page, search, actionFilter, dateFrom, dateTo],
    queryFn: () =>
      activityLogApi.list({
        page,
        q: search || undefined,
        action: actionFilter || undefined,
        from: dateFrom || undefined,
        to: dateTo || undefined,
      }),
  })

  const logs: ActivityLog[] = data?.data ?? []
  const total = data?.total ?? 0

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Audit Log"
        subtitle="Riwayat semua aktivitas di sistem"
      />

      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Cari deskripsi, email..."
            style={{ width: 220, height: 32, fontSize: 12 }}
          />
          <div style={{ display: 'flex', gap: 4 }}>
            {ACTION_GROUPS.map((g) => (
              <button
                key={g.value}
                onClick={() => { setActionFilter(g.value); setPage(1) }}
                style={{
                  padding: '4px 10px',
                  fontSize: 11,
                  border: '1px solid var(--sidebar-border)',
                  borderRadius: 14,
                  cursor: 'pointer',
                  background: actionFilter === g.value ? '#e63946' : 'transparent',
                  color: actionFilter === g.value ? '#fff' : 'var(--sidebar-text)',
                  fontWeight: actionFilter === g.value ? 600 : 400,
                }}
              >
                {g.label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1) }}
              style={{
                height: 32, fontSize: 12, padding: '0 8px',
                border: '1px solid var(--sidebar-border)',
                borderRadius: 6, background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)',
              }}
            />
            <span style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>—</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1) }}
              style={{
                height: 32, fontSize: 12, padding: '0 8px',
                border: '1px solid var(--sidebar-border)',
                borderRadius: 6, background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)',
              }}
            />
          </div>
        </div>

        {/* Table */}
        <div
          style={{
            background: 'var(--topbar-bg)',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          {isLoading ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat...</div>
          ) : logs.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Tidak ada log</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--sidebar-border)', background: 'var(--sidebar-label-bg)' }}>
                  {['Waktu', 'Aksi', 'User', 'Deskripsi', 'IP'].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '8px 14px',
                        textAlign: 'left',
                        fontSize: 10,
                        color: 'var(--sidebar-text)',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr
                    key={log.log_id}
                    style={{ borderBottom: '1px solid var(--sidebar-border)' }}
                  >
                    <td style={{ padding: '8px 14px', whiteSpace: 'nowrap', color: 'var(--sidebar-text)', fontSize: 11 }}>
                      <span title={new Date(log.created_at).toLocaleString('id-ID')}>
                        {relativeTime(log.created_at)}
                      </span>
                    </td>
                    <td style={{ padding: '8px 14px', whiteSpace: 'nowrap' }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          color: actionColor(log.action),
                          background: actionColor(log.action) + '18',
                          padding: '2px 7px',
                          borderRadius: 8,
                          fontFamily: 'monospace',
                        }}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td style={{ padding: '8px 14px', fontSize: 11, color: 'var(--sidebar-text)' }}>
                      {log.user_email ?? (log.user_id ? `#${log.user_id}` : '—')}
                    </td>
                    <td style={{ padding: '8px 14px', color: 'var(--sidebar-text-active)', maxWidth: 420 }}>
                      <span
                        style={{
                          display: 'block',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={log.description ?? ''}
                      >
                        {log.description ?? '—'}
                      </span>
                    </td>
                    <td style={{ padding: '8px 14px', fontSize: 10, color: 'var(--sidebar-text)', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                      {log.ip_address ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {total > 50 && (
            <div style={{ padding: '12px 14px' }}>
              <Pagination page={page} total={total} perPage={50} onChange={setPage} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
