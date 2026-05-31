import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { adsApi, sitesApi, POSITIONS, type Ad } from '@/api'
import { useAuthStore } from '@/stores/authStore'
import { PageHeader } from '@/components/shared/PageHeader'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'

const storageUrl = import.meta.env.VITE_STORAGE_URL ?? '/storage'

function positionLabel(value: string) {
  return POSITIONS.find((p) => p.value === value)?.label ?? value
}

function StatusToggle({ ad, onToggle }: { ad: Ad; onToggle: () => void }) {
  const isActive = ad.status === 'active'
  return (
    <button
      onClick={onToggle}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '3px 10px',
        borderRadius: 12,
        border: 'none',
        cursor: 'pointer',
        fontSize: 11,
        fontWeight: 600,
        background: isActive ? '#dcfce7' : '#f1f5f9',
        color: isActive ? '#166534' : '#64748b',
        transition: 'background 0.15s',
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: isActive ? '#16a34a' : '#94a3b8',
          display: 'inline-block',
        }}
      />
      {isActive ? 'Aktif' : 'Nonaktif'}
    </button>
  )
}

export function AdsPage() {
  const qc = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const isSuperadmin = user?.role === 'superadmin'

  const [siteFilter, setSiteFilter] = useState('')
  const [posFilter, setPosFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Ad | null>(null)

  const { data: sites = [] } = useQuery({
    queryKey: ['sites'],
    queryFn: sitesApi.list,
    enabled: isSuperadmin,
  })

  const { data: ads = [], isLoading } = useQuery({
    queryKey: ['ads', siteFilter, posFilter, statusFilter],
    queryFn: () =>
      adsApi.list({
        site_id: siteFilter || undefined,
        position: posFilter || undefined,
        status: statusFilter || undefined,
      }),
  })

  const toggleMutation = useMutation({
    mutationFn: (id: number) => adsApi.toggle(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['ads'] }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ads'] })
      setDeleteTarget(null)
    },
  })

  const selectStyle: React.CSSProperties = {
    padding: '0 10px',
    height: 36,
    borderRadius: 6,
    border: '1px solid var(--sidebar-border)',
    background: 'var(--topbar-bg)',
    color: 'var(--sidebar-text-active)',
    fontSize: 13,
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Manajemen Iklan"
        subtitle="Kelola slot iklan per posisi"
        action={
          <Link to="/iklan/new">
            <Button style={{ background: '#e63946', border: 'none', color: '#fff' }}>
              + Tambah Iklan
            </Button>
          </Link>
        }
      />

      <div style={{ padding: 24 }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
          {isSuperadmin && (
            <select value={siteFilter} onChange={(e) => setSiteFilter(e.target.value)} style={selectStyle}>
              <option value="">Semua Situs</option>
              {sites.map((s) => (
                <option key={s.site_id} value={String(s.site_id)}>
                  {s.site_name}
                </option>
              ))}
            </select>
          )}
          <select value={posFilter} onChange={(e) => setPosFilter(e.target.value)} style={selectStyle}>
            <option value="">Semua Posisi</option>
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={selectStyle}>
            <option value="">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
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
          ) : ads.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>
              Belum ada iklan
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--sidebar-label-bg)' }}>
                  {['Preview', 'Judul & Posisi', ...(isSuperadmin ? ['Situs'] : []), 'Tipe', 'Jadwal', 'Statistik', 'Status', 'Aksi'].map((h) => (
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
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ads.map((ad) => (
                  <tr key={ad.ads_id} style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
                    {/* Preview */}
                    <td style={{ padding: '10px 16px', width: 72 }}>
                      {ad.type === 'image' && ad.image ? (
                        <img
                          src={ad.image.startsWith('http') ? ad.image : `${storageUrl}/${ad.image}`}
                          style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 4 }}
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 60,
                            height: 40,
                            borderRadius: 4,
                            background: 'var(--sidebar-label-bg)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 18,
                          }}
                        >
                          {ad.type === 'script' ? '</>' : '—'}
                        </div>
                      )}
                    </td>

                    {/* Title & Position */}
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ fontWeight: 600, color: 'var(--sidebar-text-active)' }}>
                        {ad.title}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--sidebar-text)', marginTop: 2 }}>
                        {positionLabel(ad.position)}
                      </div>
                    </td>

                    {/* Site — superadmin only */}
                    {isSuperadmin && (
                      <td style={{ padding: '10px 16px', fontSize: 12, color: 'var(--sidebar-text)' }}>
                        {ad.site_name ?? `Site #${ad.site_id}`}
                      </td>
                    )}

                    {/* Type */}
                    <td style={{ padding: '10px 16px' }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 12,
                          background: ad.type === 'image' ? '#dbeafe' : '#fef9c3',
                          color: ad.type === 'image' ? '#1d4ed8' : '#854d0e',
                        }}
                      >
                        {ad.type === 'image' ? 'Gambar' : 'Script'}
                      </span>
                    </td>

                    {/* Schedule */}
                    <td style={{ padding: '10px 16px', fontSize: 12, color: 'var(--sidebar-text)' }}>
                      {ad.start_date || ad.end_date ? (
                        <div>
                          {ad.start_date && <div>Mulai: {ad.start_date}</div>}
                          {ad.end_date && <div>Berakhir: {ad.end_date}</div>}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--sidebar-text)' }}>Selalu tayang</span>
                      )}
                    </td>

                    {/* Stats */}
                    <td style={{ padding: '10px 16px', fontSize: 12, color: 'var(--sidebar-text)' }}>
                      <div>👁 {Number(ad.view_count).toLocaleString('id-ID')}</div>
                      <div>👆 {Number(ad.click_count).toLocaleString('id-ID')}</div>
                    </td>

                    {/* Status toggle */}
                    <td style={{ padding: '10px 16px' }}>
                      <StatusToggle
                        ad={ad}
                        onToggle={() => toggleMutation.mutate(ad.ads_id)}
                      />
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link to="/iklan/$adsId/edit" params={{ adsId: String(ad.ads_id) }}>
                          <Button variant="outline" size="sm">Edit</Button>
                        </Link>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget(ad)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Iklan"
        description={`Hapus iklan "${deleteTarget?.title}"?`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.ads_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
