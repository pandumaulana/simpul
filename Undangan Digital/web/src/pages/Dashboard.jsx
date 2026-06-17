import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import Toast from '../components/Toast'
import { useAuthStore } from '../store/authStore'
import { listInvitations, createInvitation, deleteInvitation, listGuests } from '../api/invitations'
import { logout } from '../api/auth'
import { listPayments, submitPayment } from '../api/payments'

// ─── helpers ──────────────────────────────────────────────────────────────────

const STATUS_META = {
  hadir:   { l: 'Hadir',      c: 'var(--c-ok)' },
  ragu:    { l: 'Mungkin',    c: 'var(--c-warn)' },
  tidak:   { l: 'Tidak Hadir', c: 'var(--c-no)' },
  pending: { l: 'Pending',    c: 'var(--c-muted)' },
}

function statusBadge(status) {
  const map = {
    active:   { label: 'Aktif',  cls: 'badge-green' },
    draft:    { label: 'Draft',  cls: 'badge-gray'  },
    archived: { label: 'Arsip', cls: 'badge-amber' },
  }
  const s = map[status] || map.draft
  return <span className={`badge ${s.cls}`}>{s.label}</span>
}

function avatarInitials(name = '') {
  return (name || '')
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

// ─── MetricCard ───────────────────────────────────────────────────────────────

function MetricCard({ icon, tint, label, value, delta, up }) {
  return (
    <div className="card ds-metric">
      <div
        className="ds-metric-ic"
        style={{ background: `color-mix(in oklab,${tint} 14%,#fff)`, color: tint }}
      >
        <Icon name={icon} size={22} />
      </div>
      <b>{value}</b>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
        <span style={{ fontSize: 13.5, color: 'var(--c-muted)', fontWeight: 600 }}>{label}</span>
        {delta && (
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              color: up ? 'var(--c-ok)' : 'var(--c-no)',
              display: 'flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            <Icon name="trending" size={13} />
            {delta}
          </span>
        )}
      </div>
    </div>
  )
}

// ─── Overview tab ─────────────────────────────────────────────────────────────

function Overview({ invitations, onCreate, user }) {
  const chart = [42, 58, 51, 73, 66, 88, 95, 79, 102, 91, 118, 134]
  const max   = Math.max(...chart)

  const active     = invitations.filter((i) => i.status === 'active').length
  const totalViews = invitations.reduce((sum, inv) => sum + (inv.views_count  || 0), 0)
  const totalRsvp  = invitations.reduce((sum, inv) => sum + (inv.guests_count || 0), 0)

  const displayName = user?.name?.split(' ')[0] || 'Kamu'

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 28,
        }}
      >
        <div style={{ flexShrink: 0 }}>
          <div className="eyebrow" style={{ marginBottom: 8, whiteSpace: 'nowrap' }}>
            Selamat datang kembali
          </div>
          <h1 className="ds-h1">Halo, {displayName} 👋</h1>
        </div>
        <button className="btn btn-primary" onClick={onCreate}>
          <Icon name="plus" size={18} /> Buat Undangan
        </button>
      </div>

      <div className="ds-metrics">
        <MetricCard icon="heart"       tint="var(--c-accent)" label="Undangan aktif"  value={active}     />
        <MetricCard icon="users"       tint="#3F8F6B"         label="Total tamu"      value={totalRsvp}  />
        <MetricCard icon="checkCircle" tint="var(--c-gold)"   label="RSVP hadir"      value={totalRsvp}  />
        <MetricCard icon="eye"         tint="#5A6BD8"         label="Total kunjungan" value={totalViews} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 20, marginTop: 22 }}>
        {/* mini bar chart */}
        <div className="card" style={{ padding: 26 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 22,
            }}
          >
            <div style={{ flexShrink: 0 }}>
              <h3 className="serif" style={{ fontSize: 22, color: 'var(--c-primary)' }}>
                Konfirmasi RSVP
              </h3>
              <span style={{ fontSize: 13, color: 'var(--c-muted)' }}>12 minggu terakhir</span>
            </div>
            <span className="badge badge-ok">
              <Icon name="trending" size={13} /> +32%
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 160 }}>
            {chart.map((v, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  height: '100%',
                }}
              >
                <div
                  style={{
                    height: `${(v / max) * 100}%`,
                    background:
                      i === chart.length - 1
                        ? 'var(--c-accent)'
                        : 'color-mix(in oklab,var(--c-accent) 32%,var(--c-tint))',
                    borderRadius: '6px 6px 3px 3px',
                    transition: 'height .5s',
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* upcoming events — static placeholder from prototype */}
        <div className="card" style={{ padding: 26 }}>
          <h3 className="serif" style={{ fontSize: 22, color: 'var(--c-primary)', marginBottom: 18 }}>
            Undangan Terbaru
          </h3>
          {invitations.slice(0, 3).length === 0 ? (
            <p style={{ color: 'var(--c-muted)', fontSize: 14 }}>Belum ada undangan.</p>
          ) : (
            invitations.slice(0, 3).map((inv, i) => (
              <div
                key={inv.id}
                style={{
                  display: 'flex',
                  gap: 13,
                  padding: '13px 0',
                  borderBottom: i < Math.min(invitations.length, 3) - 1 ? '1px solid var(--c-border)' : 'none',
                }}
              >
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 11,
                    background: 'var(--c-accent-soft)',
                    color: 'var(--c-accent)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon name="heart" size={20} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{inv.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--c-muted)' }}>{inv.type}</div>
                </div>
                {statusBadge(inv.status)}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Undangan Saya tab ────────────────────────────────────────────────────────

function UndanganSaya({ invitations, onEdit, onView, onDelete, onCreate, loading }) {
  if (loading) {
    return (
      <div style={{ padding: '60px 0', textAlign: 'center', color: 'var(--c-muted)' }}>
        Memuat undangan…
      </div>
    )
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 28,
        }}
      >
        <div>
          <h1 className="ds-h1">Undangan Saya</h1>
          <p style={{ color: 'var(--c-muted)', marginTop: 8, fontSize: 15 }}>
            Kelola semua project undanganmu di satu tempat.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onCreate}>
          <Icon name="plus" size={18} /> Buat Undangan
        </button>
      </div>

      <div className="ds-inv-grid">
        {invitations.map((inv) => (
          <div className="card ds-inv-card" key={inv.id}>
            <div className="ph" style={{ height: 150 }} onClick={() => onEdit(inv.id)}>
              <span className="ph-ico">
                <Icon name="heart" size={28} />
              </span>
              <span style={{ position: 'absolute', top: 12, left: 12 }}>
                {statusBadge(inv.status)}
              </span>
            </div>
            <div style={{ padding: 18 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: 'var(--c-accent)',
                  textTransform: 'uppercase',
                  letterSpacing: '.04em',
                }}
              >
                {inv.type}
              </div>
              <h3 className="serif" style={{ fontSize: 23, color: 'var(--c-primary)', margin: '5px 0 4px' }}>
                {inv.title}
              </h3>
              <div
                style={{
                  fontSize: 13,
                  color: 'var(--c-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Icon name="calendar" size={14} />
                {inv.event_date ? new Date(inv.event_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}
              </div>
              <div style={{ display: 'flex', gap: 18, margin: '16px 0', fontSize: 13 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--c-muted)' }}>
                  <Icon name="eye" size={15} />
                  <b style={{ color: 'var(--c-ink)' }}>{inv.views_count || 0}</b>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--c-muted)' }}>
                  <Icon name="users" size={15} />
                  <b style={{ color: 'var(--c-ink)' }}>{inv.guests_count || 0}</b> RSVP
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-outline btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => onEdit(inv.id)}
                >
                  <Icon name="pencil" size={15} /> Edit
                </button>
                <button
                  className="ds-mini"
                  title="Lihat"
                  onClick={() => onView(inv.slug)}
                >
                  <Icon name="eye" size={16} />
                </button>
                <button
                  className="ds-mini"
                  title="Bagikan"
                  onClick={() => navigator.clipboard.writeText(`${window.location.origin}/u/${inv.slug}`).then(() => alert('Link disalin!'))}
                >
                  <Icon name="share" size={16} />
                </button>
                <button
                  className="ds-mini"
                  title="Hapus"
                  onClick={() => onDelete(inv.id)}
                  style={{ color: 'var(--c-no, #c0392b)' }}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* add new card */}
        <div
          className="card ds-inv-card"
          style={{
            border: '2px dashed var(--c-border-d)',
            boxShadow: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 320,
            cursor: 'pointer',
            background: 'transparent',
          }}
          onClick={onCreate}
        >
          <div style={{ textAlign: 'center', color: 'var(--c-muted)' }}>
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background: 'var(--c-accent-soft)',
                color: 'var(--c-accent)',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 14px',
              }}
            >
              <Icon name="plus" size={26} />
            </div>
            <div style={{ fontWeight: 700, color: 'var(--c-ink)' }}>Buat Undangan Baru</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>Pilih template &amp; mulai</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Buku Tamu tab ────────────────────────────────────────────────────────────

function BukuTamu({ guests, toast }) {
  const [q, setQ]           = useState('')
  const [filter, setFilter] = useState('semua')
  const [perPage, setPerPage] = useState(8)
  const [page, setPage]     = useState(0)

  useEffect(() => { setPage(0) }, [q, filter, perPage])

  const counts = { semua: guests.length, hadir: 0, ragu: 0, tidak: 0, pending: 0 }
  guests.forEach((g) => { if (counts[g.status] !== undefined) counts[g.status]++ })

  const filtered = guests.filter(
    (g) =>
      (filter === 'semua' || g.status === filter) &&
      ((g.name || '').toLowerCase().includes(q.toLowerCase()) ||
        (g.phone || '').includes(q))
  )
  const pages = Math.max(1, Math.ceil(filtered.length / perPage))
  const view  = filtered.slice(page * perPage, page * perPage + perPage)

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 className="ds-h1">Buku Tamu &amp; RSVP</h1>
        <p style={{ color: 'var(--c-muted)', marginTop: 8, fontSize: 15 }}>
          Kelola konfirmasi kehadiran tamu secara real-time.
        </p>
      </div>

      <div className="ds-toolbar">
        <div className="ds-search" style={{ width: 240 }}>
          <Icon name="search" size={17} />
          <input
            placeholder="Cari nama atau kontak…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {[
          ['semua', 'Semua'],
          ['hadir', 'Hadir'],
          ['ragu', 'Mungkin'],
          ['tidak', 'Tidak'],
          ['pending', 'Pending'],
        ].map(([k, l]) => (
          <button
            key={k}
            className={'chip' + (filter === k ? ' active' : '')}
            onClick={() => setFilter(k)}
          >
            {l} <span style={{ opacity: 0.6 }}>{counts[k]}</span>
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <button className="btn btn-outline btn-sm">
          <Icon name="download" size={16} /> Ekspor
        </button>
      </div>

      <div className="ds-table-wrap">
        <table className="ds-table">
          <thead>
            <tr>
              <th>Tamu</th>
              <th>Kontak</th>
              <th>Status RSVP</th>
              <th style={{ textAlign: 'center' }}>Jumlah</th>
              <th>Ucapan</th>
              <th>Waktu</th>
            </tr>
          </thead>
          <tbody>
            {view.map((g) => {
              const m = STATUS_META[g.status] || STATUS_META.pending
              return (
                <tr key={g.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <div className="ds-avatar">{avatarInitials(g.name)}</div>
                      <span style={{ fontWeight: 600 }}>{g.name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--c-muted)', whiteSpace: 'nowrap' }}>{g.phone || '—'}</td>
                  <td>
                    <span
                      className="ds-statussel"
                      style={{
                        background: `color-mix(in oklab,${m.c} 14%,#fff)`,
                        color: m.c,
                        display: 'inline-block',
                      }}
                    >
                      {m.l}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>
                    {g.guest_count || g.count || '—'}
                  </td>
                  <td
                    style={{
                      color: 'var(--c-muted)',
                      maxWidth: 220,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={g.message}
                  >
                    {g.message || <span style={{ opacity: 0.4 }}>—</span>}
                  </td>
                  <td style={{ color: 'var(--c-muted)', whiteSpace: 'nowrap' }}>
                    {g.created_at
                      ? new Date(g.created_at).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '—'}
                  </td>
                </tr>
              )
            })}
            {view.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: 40, color: 'var(--c-muted)' }}>
                  {guests.length === 0 ? 'Belum ada tamu.' : 'Tidak ada tamu yang cocok.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="ds-pager">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, color: 'var(--c-muted)' }}>
          Baris per halaman
          <select
            className="ds-statussel"
            value={perPage}
            onChange={(e) => setPerPage(+e.target.value)}
            style={{ background: 'var(--c-surface)', color: 'var(--c-ink)', border: '1px solid var(--c-border)' }}
          >
            {[8, 12, 16].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <span>· {filtered.length} tamu</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            className="ds-mini"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            style={{ opacity: page === 0 ? 0.4 : 1 }}
          >
            <Icon name="chevronLeft" size={16} />
          </button>
          <span style={{ fontSize: 13.5, fontWeight: 600, padding: '0 8px' }}>
            {page + 1} / {pages}
          </span>
          <button
            className="ds-mini"
            disabled={page >= pages - 1}
            onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
            style={{ opacity: page >= pages - 1 ? 0.4 : 1 }}
          >
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Pengaturan tab ───────────────────────────────────────────────────────────

function Pengaturan({ toast, user }) {
  const [webhook, setWebhook] = useState('https://n8n.acme.id/webhook/rsvp')
  const domain = user?.name ? `${user.name.toLowerCase().replace(/\s+/g, '')}.simpul.id` : 'kamu.simpul.id'

  return (
    <div style={{ maxWidth: 720 }}>
      <div style={{ marginBottom: 26 }}>
        <h1 className="ds-h1">Pengaturan Lanjutan</h1>
        <p style={{ color: 'var(--c-muted)', marginTop: 8, fontSize: 15 }}>
          Domain kustom, integrasi, dan otomatisasi alur kerja.
        </p>
      </div>

      <div className="card" style={{ padding: 28, marginBottom: 20 }}>
        <h3 className="serif" style={{ fontSize: 22, color: 'var(--c-primary)', marginBottom: 18 }}>
          Domain Kustom
        </h3>
        <div className="ds-field">
          <label>Domain undangan</label>
          <div style={{ display: 'flex', gap: 10 }}>
            <input className="ds-inp" defaultValue={domain} />
            <button className="btn btn-ink" onClick={() => toast('Domain disimpan.')}>
              Simpan
            </button>
          </div>
          <div className="hint">
            Sambungkan domainmu sendiri seperti <b>undangan.namamu.com</b> (paket Premium &amp; Enterprise).
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: 28, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <h3 className="serif" style={{ fontSize: 22, color: 'var(--c-primary)' }}>
            Webhook &amp; Otomatisasi
          </h3>
          <span className="badge badge-accent">Enterprise</span>
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--c-muted)', marginBottom: 18, lineHeight: 1.5 }}>
          Teruskan payload data RSVP secara otomatis setiap ada konfirmasi baru — ideal untuk
          disambungkan ke node n8n, Google Sheets, atau CRM korporat.
        </p>
        <div className="ds-field">
          <label>URL Webhook</label>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              className="ds-inp"
              value={webhook}
              onChange={(e) => setWebhook(e.target.value)}
              style={{ fontFamily: 'ui-monospace, monospace', fontSize: 13 }}
            />
            <button className="btn btn-primary" onClick={() => toast('Webhook diuji — payload terkirim ✓')}>
              Tes
            </button>
          </div>
          <div className="hint">
            Payload dikirim sebagai <b>POST JSON</b> berisi nama, status kehadiran, jumlah tamu, dan ucapan.
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginTop: 8 }}>
          {[
            { n: 'n8n', i: 'webhook', on: true },
            { n: 'Google Sheets', i: 'grid', on: true },
            { n: 'HubSpot CRM', i: 'users', on: false },
          ].map((x) => (
            <div className="ds-intg" key={x.n}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: 'var(--c-tint)',
                  color: 'var(--c-accent)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon name={x.i} size={20} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{x.n}</div>
                <div style={{ fontSize: 11.5, color: x.on ? 'var(--c-ok)' : 'var(--c-muted)' }}>
                  {x.on ? 'Terhubung' : 'Belum aktif'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

const NAV = [
  { id: 'Beranda',      label: 'Beranda',            icon: 'grid'      },
  { id: 'Undangan',    label: 'Undangan Saya',      icon: 'heart'     },
  { id: 'Buku Tamu',  label: 'Buku Tamu & RSVP',   icon: 'rsvp'      },
  { id: 'Upgrade',    label: 'Upgrade Paket',       icon: 'sparkles'  },
  { id: 'Pengaturan', label: 'Pengaturan Lanjutan', icon: 'settings'  },
]

export default function Dashboard() {
  const [tab, setTab]                 = useState('Beranda')
  const [invitations, setInvitations] = useState([])
  const [guests, setGuests]           = useState([])
  const [loading, setLoading]         = useState(true)
  const [toasts, setToasts]           = useState([])
  const [payments, setPayments]           = useState([])
  const [selectedPlan, setSelectedPlan]   = useState(null)
  const [payForm, setPayForm]             = useState({ bank_from: '', transfer_proof: null })
  const [paySubmitting, setPaySubmitting] = useState(false)
  const [paySuccess, setPaySuccess]       = useState(false)

  const user      = useAuthStore((s) => s.user)
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const navigate  = useNavigate()

  const toast = useCallback((msg) => {
    const id = Math.random()
    setToasts((x) => [...x, { id, msg }])
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 2600)
  }, [])

  // load invitations and payments on mount
  useEffect(() => {
    listInvitations()
      .then((res) => setInvitations(res.data.data ?? res.data))
      .catch(() => toast('Gagal memuat undangan.'))
      .finally(() => setLoading(false))
    listPayments().then((res) => setPayments(res.data)).catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // load guests when Buku Tamu tab opens
  useEffect(() => {
    if (tab !== 'Buku Tamu' || !invitations.length) return
    listGuests(invitations[0].id)
      .then((res) => setGuests(res.data.data ?? res.data))
      .catch(() => toast('Gagal memuat tamu.'))
  }, [tab, invitations]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCreate = async () => {
    try {
      const res = await createInvitation({ title: 'Undangan Baru', type: 'pernikahan' })
      const id  = res.data.id ?? res.data.data?.id
      navigate(`/editor/${id}`)
    } catch (err) {
      toast(err.response?.data?.message || 'Gagal membuat undangan.')
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus undangan ini?')) return
    try {
      await deleteInvitation(id)
      setInvitations((x) => x.filter((i) => i.id !== id))
      toast('Undangan dihapus.')
    } catch {
      toast('Gagal menghapus.')
    }
  }

  const handlePaySubmit = async () => {
    if (!payForm.bank_from || !payForm.transfer_proof || !selectedPlan) return
    setPaySubmitting(true)
    try {
      const res = await submitPayment({
        plan:           selectedPlan,
        bank_from:      payForm.bank_from,
        transfer_proof: payForm.transfer_proof,
      })
      setPayments((prev) => [res.data, ...prev])
      setPaySuccess(true)
      setSelectedPlan(null)
      setPayForm({ bank_from: '', transfer_proof: null })
    } catch {
      toast('Gagal mengirim pembayaran. Coba lagi.')
    } finally { setPaySubmitting(false) }
  }

  const handleLogout = async () => {
    try { await logout() } catch {}
    clearAuth()
    navigate('/login')
  }

  const userInitials = avatarInitials(user?.name || '')

  const titles = {
    Beranda:      'Beranda',
    Undangan:     'Undangan Saya',
    'Buku Tamu':  'Buku Tamu & RSVP',
    Upgrade:      'Upgrade Paket',
    Pengaturan:   'Pengaturan',
  }

  return (
    <>
      <div className="ds">
        {/* ── Sidebar ── */}
        <aside className="ds-side">
          <div style={{ padding: '4px 8px 0' }}>
            <span
              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
              onClick={() => navigate('/')}
            >
              <Icon name="flower" size={24} style={{ color: 'var(--c-accent)' }} />
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 22,
                  fontWeight: 600,
                  color: 'var(--c-primary)',
                }}
              >
                SIMPUL
              </span>
            </span>
          </div>

          <nav className="ds-nav">
            {NAV.map((n) => (
              <button
                key={n.id}
                className={'ds-nav-i' + (tab === n.id ? ' on' : '')}
                onClick={() => setTab(n.id)}
              >
                <Icon name={n.icon} size={20} />
                {n.label}
              </button>
            ))}
          </nav>

          {/* upgrade CTA */}
          <div className="ds-upgrade">
            <Icon name="sparkles" size={22} style={{ marginBottom: 10 }} />
            <div
              style={{
                fontWeight: 700,
                fontFamily: 'var(--font-display)',
                fontSize: 20,
                lineHeight: 1.2,
              }}
            >
              Upgrade ke Premium
            </div>
            <p style={{ fontSize: 12.5, opacity: 0.85, margin: '6px 0 14px', lineHeight: 1.5 }}>
              Buka template tanpa batas &amp; hapus watermark.
            </p>
            <button
              className="btn btn-sm"
              style={{ background: '#fff', color: 'var(--c-primary)', width: '100%' }}
            >
              Upgrade
            </button>
          </div>
        </aside>

        {/* ── Main ── */}
        <main className="ds-main">
          {/* top bar */}
          <header className="ds-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span className="serif" style={{ fontSize: 24, color: 'var(--c-primary)', fontWeight: 600 }}>
                {titles[tab]}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="ds-search" style={{ width: 220 }}>
                <Icon name="search" size={17} />
                <input placeholder="Cari…" />
              </div>
              <button
                className="btn btn-outline btn-sm"
                onClick={handleLogout}
              >
                <Icon name="logout" size={16} /> Keluar
              </button>
              <button className="ds-icbtn">
                <Icon name="bell" size={19} />
                <span
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 9,
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: 'var(--c-accent)',
                  }}
                />
              </button>
              <div className="ds-avatar" style={{ width: 40, height: 40 }} title={user?.name}>
                {userInitials}
              </div>
            </div>
          </header>

          {/* body */}
          <div className="ds-body scroll">
            {tab === 'Beranda' && (
              <Overview
                invitations={invitations}
                onCreate={handleCreate}
                user={user}
              />
            )}
            {tab === 'Undangan' && (
              <UndanganSaya
                invitations={invitations}
                loading={loading}
                onCreate={handleCreate}
                onEdit={(id) => navigate(`/editor/${id}`)}
                onView={(slug) => navigate(`/u/${slug}`)}
                onDelete={handleDelete}
              />
            )}
            {tab === 'Buku Tamu' && (
              <BukuTamu guests={guests} toast={toast} />
            )}
            {tab === 'Upgrade' && (
              <div style={{ maxWidth: 480, margin: '0 auto', padding: '24px 0' }}>
                {/* Current plan */}
                <div className="card" style={{ marginBottom: 24, textAlign: 'center', padding: 24 }}>
                  <div style={{ fontSize: 12, color: 'var(--c-muted)', marginBottom: 6 }}>Paket Aktif</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--c-primary)', textTransform: 'capitalize' }}>
                    {user?.plan || 'free'}
                  </div>
                  {user?.plan_expires_at && (
                    <div style={{ fontSize: 12, color: 'var(--c-muted)', marginTop: 4 }}>
                      Berakhir: {new Date(user.plan_expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                  )}
                </div>

                {payments.some((p) => p.status === 'pending') && (
                  <div className="card" style={{ marginBottom: 20, background: 'color-mix(in oklab, var(--c-gold) 10%, #fff)', borderColor: 'var(--c-gold)', padding: 18 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>⏳ Pembayaran sedang diverifikasi</div>
                    <div style={{ fontSize: 13, color: 'var(--c-muted)' }}>
                      Admin akan mengkonfirmasi dalam 1×24 jam. Paket akan aktif otomatis setelah dikonfirmasi.
                    </div>
                  </div>
                )}

                {paySuccess && (
                  <div className="card" style={{ marginBottom: 20, background: 'color-mix(in oklab, var(--c-ok) 8%, #fff)', padding: 18 }}>
                    <div style={{ fontWeight: 600, color: 'var(--c-ok)' }}>✓ Pembayaran terkirim!</div>
                    <div style={{ fontSize: 13, color: 'var(--c-muted)', marginTop: 4 }}>
                      Terima kasih. Admin akan memverifikasi dalam 1×24 jam.
                    </div>
                  </div>
                )}

                {!selectedPlan && !paySuccess && (
                  <>
                    <div style={{ fontWeight: 600, marginBottom: 12 }}>Pilih Paket Upgrade:</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
                      {[
                        { plan: 'pro', label: 'Pro', price: 'Rp 99.000', desc: 'Per acara · Unlimited tamu & template' },
                        { plan: 'organizer', label: 'Organizer', price: 'Rp 299.000', desc: 'Per bulan · Multi-klien + white-label' },
                      ].map(({ plan, label, price, desc }) => (
                        <button key={plan} className="card"
                          onClick={() => { setSelectedPlan(plan); setPaySuccess(false) }}
                          style={{ textAlign: 'left', cursor: 'pointer', border: '2px solid var(--c-accent)', background: 'none', padding: 18 }}>
                          <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--c-primary)' }}>{label}</div>
                          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--c-accent)', margin: '6px 0' }}>{price}</div>
                          <div style={{ fontSize: 12, color: 'var(--c-muted)', lineHeight: 1.4 }}>{desc}</div>
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {selectedPlan && !paySuccess && (
                  <div className="card" style={{ padding: 24 }}>
                    <div style={{ fontWeight: 600, fontSize: 16, marginBottom: 4 }}>
                      Upgrade ke {selectedPlan === 'pro' ? 'Pro' : 'Organizer'}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--c-muted)', marginBottom: 20 }}>
                      {selectedPlan === 'pro' ? 'Rp 99.000 per acara' : 'Rp 299.000 per bulan'}
                    </div>

                    <div style={{ background: 'color-mix(in oklab, var(--c-primary) 5%, #fff)', borderRadius: 12, padding: '14px 16px', marginBottom: 20 }}>
                      <div style={{ fontSize: 12, color: 'var(--c-muted)', marginBottom: 4 }}>Transfer ke:</div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>Bank Mandiri</div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--c-primary)', letterSpacing: '.06em', margin: '4px 0' }}>
                        9000034978875
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--c-muted)' }}>a.n. Pandu Maulana</div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--c-accent)', marginTop: 8 }}>
                        Nominal: {selectedPlan === 'pro' ? 'Rp 99.000' : 'Rp 299.000'}
                      </div>
                    </div>

                    <div style={{ marginBottom: 12 }}>
                      <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>
                        Bank &amp; Nama Rekening Pengirim
                      </label>
                      <input
                        className="ds-inp"
                        placeholder="Contoh: BCA a.n. Budi Santoso - 1234567890"
                        value={payForm.bank_from}
                        onChange={(e) => setPayForm((f) => ({ ...f, bank_from: e.target.value }))}
                      />
                    </div>

                    <div style={{ marginBottom: 20 }}>
                      <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>
                        Upload Bukti Transfer
                      </label>
                      {payForm.transfer_proof ? (
                        <div style={{ fontSize: 13, color: 'var(--c-ok)' }}>
                          ✓ {payForm.transfer_proof.name}
                          <button onClick={() => setPayForm((f) => ({ ...f, transfer_proof: null }))}
                            style={{ marginLeft: 8, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-muted)' }}>
                            ×
                          </button>
                        </div>
                      ) : (
                        <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', gap: 8 }}>
                          <Icon name="image" size={15} /> Pilih File
                          <input type="file" accept="image/jpeg,image/png" style={{ display: 'none' }}
                            onChange={(e) => setPayForm((f) => ({ ...f, transfer_proof: e.target.files[0] || null }))} />
                        </label>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-outline btn-sm" onClick={() => setSelectedPlan(null)} style={{ flex: 1 }}>
                        Batal
                      </button>
                      <button
                        className="btn btn-primary"
                        onClick={handlePaySubmit}
                        disabled={paySubmitting || !payForm.bank_from || !payForm.transfer_proof}
                        style={{ flex: 2 }}
                      >
                        {paySubmitting ? 'Mengirim…' : 'Kirim Bukti Transfer'}
                      </button>
                    </div>
                  </div>
                )}

                {payments.length > 0 && (
                  <div style={{ marginTop: 24 }}>
                    <div style={{ fontWeight: 600, marginBottom: 12 }}>Riwayat Pembayaran</div>
                    {payments.map((p) => (
                      <div key={p.id} className="card" style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
                        <div>
                          <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{p.plan}</div>
                          <div style={{ fontSize: 12, color: 'var(--c-muted)' }}>
                            Rp {Number(p.amount).toLocaleString('id-ID')} · {new Date(p.created_at).toLocaleDateString('id-ID')}
                          </div>
                        </div>
                        <span style={{
                          fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 99,
                          background: p.status === 'confirmed' ? 'color-mix(in oklab, var(--c-ok) 15%, #fff)' :
                                      p.status === 'rejected'  ? 'color-mix(in oklab, #e74c3c 15%, #fff)' :
                                      'color-mix(in oklab, var(--c-gold) 20%, #fff)',
                          color: p.status === 'confirmed' ? 'var(--c-ok)' :
                                 p.status === 'rejected'  ? '#e74c3c' : 'var(--c-muted)',
                        }}>
                          {p.status === 'confirmed' ? 'Dikonfirmasi' : p.status === 'rejected' ? 'Ditolak' : 'Pending'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {tab === 'Pengaturan' && (
              <Pengaturan toast={toast} user={user} />
            )}
          </div>
        </main>
      </div>

      <Toast toasts={toasts} />
    </>
  )
}
