import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { sitesApi, type Site } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'

const storageUrl = (path: string | null | undefined) => {
  if (!path) return null
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  const base = import.meta.env.VITE_STORAGE_URL ?? '/storage'
  return `${base}/${path}`
}

const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  active:      { label: 'Aktif',        color: '#16a34a' },
  maintenance: { label: 'Maintenance',  color: '#d97706' },
  inactive:    { label: 'Nonaktif',     color: '#6b7280' },
}

export function SitesPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [deleteTarget, setDeleteTarget] = useState<Site | null>(null)

  const { data: sites = [], isLoading } = useQuery({
    queryKey: ['sites'],
    queryFn: sitesApi.list,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sitesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sites'] })
      setDeleteTarget(null)
    },
  })

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Manajemen Site"
        subtitle="Kelola semua site dalam jaringan"
        action={
          <Button
            onClick={() => navigate({ to: '/sites/new' })}
            style={{ background: '#e63946', border: 'none', color: '#fff', fontSize: 13 }}
          >
            + Tambah Site
          </Button>
        }
      />

      <div style={{ padding: 24 }}>
        <div
          style={{
            background: 'var(--topbar-bg)',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          {isLoading ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>
              Memuat...
            </div>
          ) : sites.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>
              Belum ada site terdaftar
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--sidebar-border)', background: 'var(--sidebar-label-bg)' }}>
                  {['Logo', 'Nama Site', 'Domain', 'Warna', 'Status', 'Aksi'].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '10px 14px',
                        textAlign: 'left',
                        fontSize: 11,
                        color: 'var(--sidebar-text)',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sites.map((site) => {
                  const status = STATUS_LABEL[site.site_status] ?? STATUS_LABEL.inactive
                  const logoUrl = storageUrl(site.site_logo)
                  return (
                    <tr
                      key={site.site_id}
                      style={{ borderBottom: '1px solid var(--sidebar-border)' }}
                    >
                      <td style={{ padding: '10px 14px' }}>
                        {logoUrl ? (
                          <img
                            src={logoUrl}
                            alt={site.site_name}
                            style={{ height: 32, maxWidth: 80, objectFit: 'contain' }}
                          />
                        ) : (
                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 4,
                              background: site.site_color,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#fff',
                              fontSize: 14,
                              fontWeight: 700,
                            }}
                          >
                            {site.site_name.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <p style={{ margin: 0, fontWeight: 600, color: 'var(--sidebar-text-active)' }}>
                          {site.site_name}
                        </p>
                        {site.site_tagline && (
                          <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--sidebar-text)' }}>
                            {site.site_tagline}
                          </p>
                        )}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <a
                          href={`https://${site.site_domain}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: '#3b82f6', fontSize: 12, fontFamily: 'monospace' }}
                        >
                          {site.site_domain}
                        </a>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div
                            style={{
                              width: 16,
                              height: 16,
                              borderRadius: 3,
                              background: site.site_color,
                              border: '1px solid var(--sidebar-border)',
                            }}
                          />
                          <span style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--sidebar-text)' }}>
                            {site.site_color}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            color: status.color,
                            background: status.color + '18',
                            padding: '2px 8px',
                            borderRadius: 10,
                          }}
                        >
                          {status.label}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={() => navigate({ to: '/sites/$siteId/edit', params: { siteId: String(site.site_id) } })}
                            style={{
                              padding: '4px 10px',
                              fontSize: 12,
                              border: '1px solid var(--sidebar-border)',
                              borderRadius: 4,
                              background: 'transparent',
                              cursor: 'pointer',
                              color: 'var(--sidebar-text-active)',
                            }}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => setDeleteTarget(site)}
                            style={{
                              padding: '4px 10px',
                              fontSize: 12,
                              border: '1px solid #fca5a5',
                              borderRadius: 4,
                              background: 'transparent',
                              cursor: 'pointer',
                              color: '#dc2626',
                            }}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Site"
        description={`Hapus site "${deleteTarget?.site_name}"? Semua konten yang terkait akan ikut terhapus.`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.site_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
