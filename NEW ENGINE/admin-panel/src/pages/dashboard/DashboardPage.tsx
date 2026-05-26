import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { dashboardApi } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      style={{
        background: 'var(--topbar-bg)',
        border: '1px solid var(--sidebar-border)',
        borderRadius: 8,
        padding: '16px 20px',
        flex: 1,
        minWidth: 0,
      }}
    >
      <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 13, color: 'var(--sidebar-text)', marginTop: 4 }}>{label}</div>
    </div>
  )
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

export function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.get,
  })

  const stats = data?.stats
  const recentArticles = data?.recent_articles ?? []
  const recentMedia = data?.recent_media ?? []

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader title="Dashboard" subtitle="Ringkasan konten dan aktivitas terbaru" />

      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Stats cards */}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <StatCard label="Total Artikel" value={stats?.total ?? 0} color="var(--sidebar-text-active)" />
          <StatCard label="Draft" value={stats?.draft ?? 0} color="#1e40af" />
          <StatCard label="Pending Review" value={stats?.pending ?? 0} color="#854d0e" />
          <StatCard label="Publish Bulan Ini" value={stats?.published_this_month ?? 0} color="#15803d" />
        </div>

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
            <Link
              to="/articles"
              style={{ fontSize: 12, color: '#e63946', textDecoration: 'none' }}
            >
              Lihat Semua →
            </Link>
          </div>

          {isLoading ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--sidebar-text)' }}>
              Memuat...
            </div>
          ) : recentArticles.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--sidebar-text)' }}>
              Belum ada artikel
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--sidebar-label-bg)' }}>
                  {['Judul', 'Status', 'Penulis', 'Tanggal'].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '8px 16px',
                        textAlign: 'left',
                        fontSize: 11,
                        fontWeight: 600,
                        color: 'var(--sidebar-text)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentArticles.map((article) => (
                  <tr
                    key={article.post_id}
                    style={{ borderBottom: '1px solid var(--sidebar-border)' }}
                  >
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
            <Link
              to="/media"
              style={{ fontSize: 12, color: '#e63946', textDecoration: 'none' }}
            >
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
                let thumbUrl: string | null = null
                try {
                  const sizes = JSON.parse(item.sizes ?? '{}')
                  const storagePath = import.meta.env.VITE_STORAGE_URL ?? '/storage'
                  thumbUrl = sizes.thumb
                    ? `${storagePath}/${sizes.thumb}`
                    : sizes.original
                    ? `${storagePath}/${sizes.original}`
                    : null
                } catch {}

                return (
                  <div
                    key={item.media_id}
                    style={{
                      width: 72,
                      height: 72,
                      borderRadius: 6,
                      border: '1px solid var(--sidebar-border)',
                      overflow: 'hidden',
                      flexShrink: 0,
                      background: 'var(--sidebar-label-bg)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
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
