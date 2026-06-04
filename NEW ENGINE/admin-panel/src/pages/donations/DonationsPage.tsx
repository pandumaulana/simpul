import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { donationsApi, type Donation } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { Input } from '@/components/ui/input'

const STATUS_LABEL: Record<string, string> = {
  settlement: 'Lunas',
  pending:    'Pending',
  expire:     'Kadaluarsa',
  cancel:     'Dibatalkan',
  deny:       'Ditolak',
}

const STATUS_COLOR: Record<string, string> = {
  settlement: '#15803d',
  pending:    '#d97706',
  expire:     '#94a3b8',
  cancel:     '#94a3b8',
  deny:       '#dc2626',
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: 10,
        background: (STATUS_COLOR[status] ?? '#94a3b8') + '20',
        color: STATUS_COLOR[status] ?? '#94a3b8',
      }}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  )
}

function formatRupiah(amount: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount)
}

export function DonationsPage() {
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['donations', page, status, dateFrom, dateTo],
    queryFn: () =>
      donationsApi.list({
        page,
        per_page: 20,
        status:    status    || undefined,
        date_from: dateFrom  || undefined,
        date_to:   dateTo    || undefined,
      }),
  })

  const donations: Donation[] = data?.data ?? []
  const lastPage = data?.last_page ?? 1
  const total    = data?.total ?? 0

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader title="Donasi" subtitle="Laporan donasi masuk per website" />

      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1) }}
            style={{
              height: 32, padding: '0 10px', borderRadius: 6, fontSize: 13,
              border: '1px solid var(--sidebar-border)',
              background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)',
            }}
          >
            <option value="">Semua Status</option>
            <option value="settlement">Lunas</option>
            <option value="pending">Pending</option>
            <option value="expire">Kadaluarsa</option>
            <option value="cancel">Dibatalkan</option>
            <option value="deny">Ditolak</option>
          </select>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1) }}
            style={{ height: 32, fontSize: 13, width: 150 }}
          />
          <Input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1) }}
            style={{ height: 32, fontSize: 13, width: 150 }}
          />
          <span style={{ fontSize: 13, color: 'var(--sidebar-text)' }}>
            {total} donasi
          </span>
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
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--sidebar-border)', background: 'var(--sidebar-label-bg)' }}>
                {['Tanggal', 'Nama', 'Email', 'Nominal', 'Status', 'Metode', 'Artikel', 'Pesan'].map((h) => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, fontSize: 11, color: 'var(--sidebar-text)', textTransform: 'uppercase', letterSpacing: 0.5, whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8} style={{ padding: '32px 14px', textAlign: 'center', color: 'var(--sidebar-text)' }}>
                    Memuat...
                  </td>
                </tr>
              ) : donations.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '32px 14px', textAlign: 'center', color: 'var(--sidebar-text)' }}>
                    Belum ada donasi
                  </td>
                </tr>
              ) : donations.map((d) => (
                <tr key={d.id} style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
                  <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', color: 'var(--sidebar-text)' }}>
                    {new Date(d.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td style={{ padding: '10px 14px', color: 'var(--sidebar-text-active)' }}>
                    {d.donor_name ?? <span style={{ color: 'var(--sidebar-text)', fontStyle: 'italic' }}>Anonim</span>}
                  </td>
                  <td style={{ padding: '10px 14px', color: 'var(--sidebar-text)' }}>
                    {d.donor_email ?? '—'}
                  </td>
                  <td style={{ padding: '10px 14px', fontWeight: 600, whiteSpace: 'nowrap', color: 'var(--sidebar-text-active)' }}>
                    {formatRupiah(d.amount)}
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    <StatusBadge status={d.status} />
                  </td>
                  <td style={{ padding: '10px 14px', color: 'var(--sidebar-text)', textTransform: 'capitalize' }}>
                    {d.payment_type ? d.payment_type.replace(/_/g, ' ') : '—'}
                  </td>
                  <td style={{ padding: '10px 14px', color: 'var(--sidebar-text)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {d.article_title ?? '—'}
                  </td>
                  <td style={{ padding: '10px 14px', color: 'var(--sidebar-text)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {d.message ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {lastPage > 1 && (
          <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{ padding: '4px 12px', fontSize: 13, borderRadius: 6, border: '1px solid var(--sidebar-border)', background: 'var(--topbar-bg)', cursor: page === 1 ? 'not-allowed' : 'pointer', opacity: page === 1 ? 0.4 : 1 }}
            >
              ←
            </button>
            <span style={{ fontSize: 13, padding: '4px 8px', color: 'var(--sidebar-text)' }}>
              {page} / {lastPage}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
              disabled={page === lastPage}
              style={{ padding: '4px 12px', fontSize: 13, borderRadius: 6, border: '1px solid var(--sidebar-border)', background: 'var(--topbar-bg)', cursor: page === lastPage ? 'not-allowed' : 'pointer', opacity: page === lastPage ? 0.4 : 1 }}
            >
              →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
