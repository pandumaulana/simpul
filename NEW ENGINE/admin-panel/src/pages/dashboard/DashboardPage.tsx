import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { dashboardApi } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'

const STATUS_COLORS: Record<string, string> = {
  Draft:   '#3b82f6',
  Pending: '#f59e0b',
  Publish: '#22c55e',
  Archive: '#94a3b8',
}

function StatCard({ label, value, color, sub }: { label: string; value: number; color: string; sub?: string }) {
  return (
    <div
      style={{
        background: 'var(--topbar-bg)',
        border: '1px solid var(--sidebar-border)',
        borderRadius: 8,
        padding: '16px 20px',
        flex: 1,
        minWidth: 0,
        borderLeft: `3px solid ${color}`,
      }}
    >
      <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 13, color: 'var(--sidebar-text)', marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--sidebar-text)', marginTop: 2, opacity: 0.7 }}>{sub}</div>}
    </div>
  )
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        background: 'var(--topbar-bg)',
        border: '1px solid var(--sidebar-border)',
        borderRadius: 8,
        overflow: 'hidden',
      }}
    >
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--sidebar-border)' }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--sidebar-text-active)' }}>{title}</h3>
      </div>
      <div style={{ padding: '16px 8px 8px' }}>{children}</div>
    </div>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

const tooltipStyle = {
  background: 'var(--topbar-bg)',
  border: '1px solid var(--sidebar-border)',
  borderRadius: 6,
  fontSize: 12,
}

export function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.get,
  })

  const stats          = data?.stats
  const recentArticles = data?.recent_articles ?? []
  const recentMedia    = data?.recent_media ?? []
  const publishTrend   = data?.publish_trend ?? []
  const statusDist     = data?.status_dist ?? []
  const topCategories  = data?.top_categories ?? []

  const hasChartData = publishTrend.some((p) => p.count > 0)

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader title="Dashboard" subtitle="Ringkasan konten dan aktivitas terbaru" />

      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Stats cards */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <StatCard label="Total Artikel" value={stats?.total ?? 0} color="var(--sidebar-text-active)" />
          <StatCard label="Draft" value={stats?.draft ?? 0} color="#3b82f6" />
          <StatCard label="Pending Review" value={stats?.pending ?? 0} color="#f59e0b" />
          <StatCard label="Publish Bulan Ini" value={stats?.published_this_month ?? 0} color="#22c55e" sub="bulan berjalan" />
        </div>

        {/* Charts row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 16 }}>
          {/* Area chart — publish trend */}
          <ChartCard title="Tren Publish (30 Hari Terakhir)">
            {isLoading ? (
              <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--sidebar-text)', fontSize: 13 }}>
                Memuat...
              </div>
            ) : !hasChartData ? (
              <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--sidebar-text)', fontSize: 13 }}>
                Belum ada data publish
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={publishTrend} margin={{ top: 4, right: 12, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e63946" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#e63946" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--sidebar-border)" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 10, fill: 'var(--sidebar-text)' }}
                    tickLine={false}
                    axisLine={false}
                    interval={4}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: 'var(--sidebar-text)' }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelStyle={{ color: 'var(--sidebar-text-active)', fontWeight: 600 }}
                    formatter={(v: number) => [v, 'Artikel']}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#e63946"
                    strokeWidth={2}
                    fill="url(#trendGrad)"
                    dot={false}
                    activeDot={{ r: 4, fill: '#e63946' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </ChartCard>

          {/* Donut chart — status distribution */}
          <ChartCard title="Distribusi Status">
            {isLoading ? (
              <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--sidebar-text)', fontSize: 13 }}>
                Memuat...
              </div>
            ) : (stats?.total ?? 0) === 0 ? (
              <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--sidebar-text)', fontSize: 13 }}>
                Belum ada artikel
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={statusDist.filter((d) => d.value > 0)}
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusDist.map((entry) => (
                      <Cell key={entry.name} fill={STATUS_COLORS[entry.name] ?? '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(v: number, name: string) => [v, name]}
                  />
                  <Legend
                    iconSize={8}
                    iconType="circle"
                    wrapperStyle={{ fontSize: 11 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>

        {/* Bar chart — top categories */}
        {topCategories.length > 0 && (
          <ChartCard title="Top Kategori (Artikel Publish)">
            <ResponsiveContainer width="100%" height={160}>
              <BarChart
                data={topCategories}
                layout="vertical"
                margin={{ top: 0, right: 24, left: 8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--sidebar-border)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 10, fill: 'var(--sidebar-text)' }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="category"
                  tick={{ fontSize: 11, fill: 'var(--sidebar-text-active)' }}
                  tickLine={false}
                  axisLine={false}
                  width={110}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v: number) => [v, 'Artikel']}
                />
                <Bar dataKey="count" fill="#e63946" radius={[0, 4, 4, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        {/* Recent articles */}
        <div
          style={{
            background: 'var(--topbar-bg)',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 16px',
              borderBottom: '1px solid var(--sidebar-border)',
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--sidebar-text-active)' }}>
              Artikel Terbaru
            </h3>
            <Link to="/articles" style={{ fontSize: 12, color: '#e63946', textDecoration: 'none' }}>
              Lihat Semua →
            </Link>
          </div>

          {isLoading ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat...</div>
          ) : recentArticles.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--sidebar-text)' }}>Belum ada artikel</div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--sidebar-label-bg)' }}>
                  {['Judul', 'Status', 'Penulis', 'Tanggal'].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '8px 16px', textAlign: 'left', fontSize: 11,
                        fontWeight: 600, color: 'var(--sidebar-text)',
                        textTransform: 'uppercase', letterSpacing: '0.5px',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentArticles.map((article) => (
                  <tr key={article.post_id} style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
                    <td style={{ padding: '10px 16px', color: 'var(--sidebar-text-active)' }}>
                      <Link
                        to="/articles/$articleId/edit"
                        params={{ articleId: String(article.post_id) }}
                        style={{ textDecoration: 'none', color: 'inherit' }}
                      >
                        {article.title}
                      </Link>
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <StatusBadge status={article.status} />
                    </td>
                    <td style={{ padding: '10px 16px', color: 'var(--sidebar-text)' }}>
                      {article.author_name}
                    </td>
                    <td style={{ padding: '10px 16px', color: 'var(--sidebar-text)', whiteSpace: 'nowrap' }}>
                      {formatDate(article.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Recent media */}
        <div
          style={{
            background: 'var(--topbar-bg)',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 16px',
              borderBottom: '1px solid var(--sidebar-border)',
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--sidebar-text-active)' }}>
              Media Terbaru
            </h3>
            <Link to="/media" style={{ fontSize: 12, color: '#e63946', textDecoration: 'none' }}>
              Lihat Semua →
            </Link>
          </div>

          <div style={{ padding: 16, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {isLoading ? (
              <span style={{ color: 'var(--sidebar-text)', fontSize: 13 }}>Memuat...</span>
            ) : recentMedia.length === 0 ? (
              <span style={{ color: 'var(--sidebar-text)', fontSize: 13 }}>Belum ada media</span>
            ) : (
              recentMedia.map((item) => {
                const storagePath = import.meta.env.VITE_STORAGE_URL ?? '/storage'
                let thumbUrl: string | null = null
                try {
                  const sizes = JSON.parse(item.sizes ?? '{}')
                  thumbUrl = sizes.thumb
                    ? `${storagePath}/${sizes.thumb}`
                    : sizes.original
                    ? `${storagePath}/${sizes.original}`
                    : item.filepath
                    ? `${storagePath}/${item.filepath}`
                    : null
                } catch {
                  thumbUrl = item.filepath ? `${storagePath}/${item.filepath}` : null
                }
                return (
                  <div
                    key={item.media_id}
                    style={{
                      width: 72, height: 72, borderRadius: 6,
                      border: '1px solid var(--sidebar-border)',
                      overflow: 'hidden', flexShrink: 0,
                      background: 'var(--sidebar-label-bg)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                    title={item.filename}
                  >
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt={item.filename}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span style={{ fontSize: 24 }}>🖼</span>
                    )}
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
