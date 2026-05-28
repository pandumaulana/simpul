import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { reportsApi, type ReportParams } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Tab = 'site' | 'author' | 'editor' | 'content' | 'category'

const TABS: { id: Tab; label: string }[] = [
  { id: 'site',     label: 'Per Website' },
  { id: 'author',   label: 'Per Penulis' },
  { id: 'editor',   label: 'Per Editor' },
  { id: 'content',  label: 'Per Konten' },
  { id: 'category', label: 'Per Kategori' },
]

const MEDAL = ['🥇', '🥈', '🥉']

// ── Shared components ──────────────────────────────────────────────────────

function DateRangeFilter({
  start, end, onChange,
}: {
  start: string; end: string
  onChange: (s: string, e: string) => void
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
      <span style={{ fontSize: 13, color: 'var(--sidebar-text)', whiteSpace: 'nowrap' }}>Rentang tanggal:</span>
      <Input type="date" value={start} onChange={(e) => onChange(e.target.value, end)} style={{ width: 150 }} />
      <span style={{ fontSize: 13, color: 'var(--sidebar-text)' }}>–</span>
      <Input type="date" value={end}   onChange={(e) => onChange(start, e.target.value)} style={{ width: 150 }} />
    </div>
  )
}

function ExportBtn({ type, params }: { type: string; params: ReportParams }) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => reportsApi.exportCsv(type, params)}
      style={{ fontSize: 12 }}
    >
      ↓ Export CSV
    </Button>
  )
}

function SectionHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
      <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--sidebar-text-active)' }}>{title}</h3>
      {right}
    </div>
  )
}

// ── Tab 1: Per Website ─────────────────────────────────────────────────────

function TabSite({ params }: { params: ReportParams }) {
  const { data, isLoading } = useQuery({
    queryKey: ['reports-site', params],
    queryFn: () => reportsApi.bySite(params),
  })

  if (isLoading) return <LoadingState />
  if (!data || data.monthly.length === 0) return <EmptyState />

  const max = Math.max(...data.monthly.map((r) => Number(r.total)), 1)

  return (
    <div>
      <SectionHeader
        title={`Total ${data.total} artikel dipublish`}
        right={<ExportBtn type="site" params={params} />}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {data.monthly.map((row) => (
          <div key={row.month} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ width: 60, fontSize: 12, color: 'var(--sidebar-text)', flexShrink: 0 }}>
              {row.month}
            </span>
            <div style={{ flex: 1, background: 'var(--sidebar-label-bg)', borderRadius: 4, overflow: 'hidden', height: 28 }}>
              <div
                style={{
                  width: `${(Number(row.total) / max) * 100}%`,
                  minWidth: 28,
                  height: '100%',
                  background: '#e63946',
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 8,
                  transition: 'width 0.4s ease',
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>{row.total}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Tab 2: Per Penulis ────────────────────────────────────────────────────

function TabAuthor({ params }: { params: ReportParams }) {
  const { data, isLoading } = useQuery({
    queryKey: ['reports-author', params],
    queryFn: () => reportsApi.byAuthor(params),
  })

  if (isLoading) return <LoadingState />
  if (!data || data.authors.length === 0) return <EmptyState />

  const top3    = data.authors.slice(0, 3)
  const theRest = data.authors.slice(3)

  return (
    <div>
      <SectionHeader
        title={`${data.authors.length} penulis · ${data.grand_total} artikel`}
        right={<ExportBtn type="author" params={params} />}
      />

      {/* Podium top 3 */}
      {top3.length > 0 && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, justifyContent: 'center' }}>
          {top3.map((a, i) => (
            <div
              key={a.author_id}
              style={{
                flex: 1,
                maxWidth: 160,
                background: 'var(--sidebar-label-bg)',
                border: '1px solid var(--sidebar-border)',
                borderRadius: 10,
                padding: '16px 12px',
                textAlign: 'center',
                order: i === 0 ? 0 : i === 1 ? -1 : 1,
              }}
            >
              <div style={{ fontSize: i === 0 ? 32 : 24 }}>{MEDAL[i]}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sidebar-text-active)', marginTop: 4, wordBreak: 'break-word' }}>
                {a.name}
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: '#e63946', margin: '4px 0' }}>
                {a.total}
              </div>
              <div style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>artikel</div>
            </div>
          ))}
        </div>
      )}

      {/* Full ranking */}
      <RankingTable rows={data.authors} nameKey="name" />
    </div>
  )
}

// ── Tab 3: Per Editor ─────────────────────────────────────────────────────

function TabEditor({ params }: { params: ReportParams }) {
  const { data, isLoading } = useQuery({
    queryKey: ['reports-editor', params],
    queryFn: () => reportsApi.byEditor(params),
  })

  if (isLoading) return <LoadingState />
  if (!data || data.editors.length === 0) return <EmptyState text="Belum ada data editor" />

  return (
    <div>
      <SectionHeader
        title={`${data.editors.length} editor · ${data.grand_total} artikel di-approve`}
        right={<ExportBtn type="editor" params={params} />}
      />
      <RankingTable rows={data.editors} nameKey="name" />
    </div>
  )
}

// ── Tab 4: Per Konten ─────────────────────────────────────────────────────

function TabContent({ params }: { params: ReportParams }) {
  const { data, isLoading } = useQuery({
    queryKey: ['reports-content', params],
    queryFn: () => reportsApi.byContent(params),
  })

  if (isLoading) return <LoadingState />
  if (!data || data.articles.length === 0) return <EmptyState />

  return (
    <div>
      <SectionHeader
        title="Artikel terpopuler berdasarkan views"
        right={<ExportBtn type="content" params={params} />}
      />
      <div style={{ background: 'var(--topbar-bg)', border: '1px solid var(--sidebar-border)', borderRadius: 8, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: 'var(--sidebar-label-bg)' }}>
              {['#', 'Judul', 'Kategori', 'Penulis', 'Views', 'Terbit'].map((h) => (
                <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--sidebar-text)', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.articles.map((art, i) => (
              <tr key={art.post_id} style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
                <td style={{ padding: '8px 12px', color: 'var(--sidebar-text)', fontSize: 12, width: 32 }}>{i + 1}</td>
                <td style={{ padding: '8px 12px', color: 'var(--sidebar-text-active)', fontWeight: 500, maxWidth: 300 }}>
                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{art.title}</div>
                </td>
                <td style={{ padding: '8px 12px', color: 'var(--sidebar-text)', fontSize: 12, whiteSpace: 'nowrap' }}>{art.category_name ?? '—'}</td>
                <td style={{ padding: '8px 12px', color: 'var(--sidebar-text)', fontSize: 12, whiteSpace: 'nowrap' }}>{art.author_name}</td>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: '#e63946', whiteSpace: 'nowrap' }}>
                  {Number(art.view_count).toLocaleString('id-ID')}
                </td>
                <td style={{ padding: '8px 12px', color: 'var(--sidebar-text)', fontSize: 12, whiteSpace: 'nowrap' }}>
                  {art.published_at ? art.published_at.slice(0, 10) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Tab 5: Per Kategori ───────────────────────────────────────────────────

function TabCategory({ params }: { params: ReportParams }) {
  const { data, isLoading } = useQuery({
    queryKey: ['reports-category', params],
    queryFn: () => reportsApi.byCategory(params),
  })

  if (isLoading) return <LoadingState />
  if (!data || data.categories.length === 0) return <EmptyState />

  const max = Math.max(...data.categories.map((r) => Number(r.total)), 1)

  return (
    <div>
      <SectionHeader
        title={`${data.categories.length} kategori · ${data.grand_total} artikel`}
        right={<ExportBtn type="category" params={params} />}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {data.categories.map((cat) => (
          <div key={cat.category_id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ width: 120, fontSize: 12, color: 'var(--sidebar-text)', flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {cat.name ?? 'Tanpa Kategori'}
            </span>
            <div style={{ flex: 1, background: 'var(--sidebar-label-bg)', borderRadius: 4, overflow: 'hidden', height: 26 }}>
              <div
                style={{
                  width: `${(Number(cat.total) / max) * 100}%`,
                  minWidth: 36,
                  height: '100%',
                  background: '#3b82f6',
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  paddingLeft: 8,
                  transition: 'width 0.4s ease',
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>{cat.total}</span>
              </div>
            </div>
            <span style={{ fontSize: 11, color: 'var(--sidebar-text)', width: 36, textAlign: 'right' }}>
              {cat.percent}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Shared sub-components ─────────────────────────────────────────────────

function RankingTable({ rows, nameKey }: { rows: Array<Record<string, any>>; nameKey: string }) {
  const max = Math.max(...rows.map((r) => Number(r.total)), 1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {rows.map((row, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 20, fontSize: 12, color: 'var(--sidebar-text)', textAlign: 'right', flexShrink: 0 }}>
            {i < 3 ? MEDAL[i] : `${i + 1}`}
          </span>
          <span style={{ width: 160, fontSize: 13, color: 'var(--sidebar-text-active)', fontWeight: 500, flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {row[nameKey]}
          </span>
          <div style={{ flex: 1, background: 'var(--sidebar-label-bg)', borderRadius: 4, overflow: 'hidden', height: 24 }}>
            <div
              style={{
                width: `${(Number(row.total) / max) * 100}%`,
                minWidth: 32,
                height: '100%',
                background: i === 0 ? '#e63946' : i === 1 ? '#f97316' : i === 2 ? '#eab308' : '#94a3b8',
                borderRadius: 4,
                display: 'flex',
                alignItems: 'center',
                paddingLeft: 8,
                transition: 'width 0.4s ease',
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>{row.total}</span>
            </div>
          </div>
          <span style={{ fontSize: 12, color: 'var(--sidebar-text)', width: 40, textAlign: 'right' }}>
            {row.percent}%
          </span>
        </div>
      ))}
    </div>
  )
}

function LoadingState() {
  return <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat data...</div>
}

function EmptyState({ text = 'Belum ada data untuk rentang ini' }: { text?: string }) {
  return <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>{text}</div>
}

// ── Main page ─────────────────────────────────────────────────────────────

export function ReportsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('site')
  const [startDate, setStartDate] = useState(() => {
    const d = new Date()
    d.setMonth(d.getMonth() - 5)
    d.setDate(1)
    return d.toISOString().slice(0, 10)
  })
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10))

  const params: ReportParams = { start_date: startDate, end_date: endDate }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader title="Laporan & Statistik" subtitle="Analisis konten, penulis, dan performa" />

      <div style={{ padding: 24 }}>
        <DateRangeFilter
          start={startDate}
          end={endDate}
          onChange={(s, e) => { setStartDate(s); setEndDate(e) }}
        />

        {/* Tab bar */}
        <div
          style={{
            display: 'flex',
            gap: 2,
            borderBottom: '1px solid var(--sidebar-border)',
            marginBottom: 24,
          }}
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '8px 16px',
                background: 'transparent',
                border: 'none',
                borderBottom: activeTab === tab.id ? '2px solid #e63946' : '2px solid transparent',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: activeTab === tab.id ? 700 : 400,
                color: activeTab === tab.id ? '#e63946' : 'var(--sidebar-text)',
                transition: 'color 0.15s',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div>
          {activeTab === 'site'     && <TabSite     params={params} />}
          {activeTab === 'author'   && <TabAuthor   params={params} />}
          {activeTab === 'editor'   && <TabEditor   params={params} />}
          {activeTab === 'content'  && <TabContent  params={params} />}
          {activeTab === 'category' && <TabCategory params={params} />}
        </div>
      </div>
    </div>
  )
}
