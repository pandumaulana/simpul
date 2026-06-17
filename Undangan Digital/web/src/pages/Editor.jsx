import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import PhoneFrame from '../components/PhoneFrame'
import Toast from '../components/Toast'
import { useInviteStore } from '../store/inviteStore'
import { getInvitation, updateInvitation, uploadMedia } from '../api/invitations'
import { listEnvelopes, createEnvelope, deleteEnvelope, uploadQris } from '../api/envelopes'

// ── Theme presets ─────────────────────────────────────────────────────────────
const PALETTES = [
  { name: 'Plum & Rose', colors: ['#3A1F3D', '#B5547A', '#C2A15B', '#F7ECF0'] },
  { name: 'Sage & Clay', colors: ['#2D4A3E', '#A8806A', '#B89A5E', '#EFEAE0'] },
  { name: 'Sapphire',    colors: ['#1E2A4A', '#4F6BED', '#C2A15B', '#E8ECF7'] },
  { name: 'Rosegold',    colors: ['#5A2A39', '#C98598', '#CBA36B', '#F6E9EC'] },
]

const FONTS = [
  { label: 'Cormorant',  value: 'Cormorant',  family: '"Cormorant Garamond", Georgia, serif' },
  { label: 'Playfair',   value: 'Playfair',   family: '"Playfair Display", Georgia, serif' },
  { label: 'DM Serif',   value: 'DM Serif',   family: '"DM Serif Display", Georgia, serif' },
]

// Default INV_BLOCKS if not present in invitation.blocks
const DEFAULT_BLOCKS = [
  { id: 'cover',    label: 'Sampul',     icon: 'image' },
  { id: 'couple',   label: 'Mempelai',   icon: 'heart' },
  { id: 'akad',     label: 'Akad',       icon: 'ring' },
  { id: 'resepsi',  label: 'Resepsi',    icon: 'calendar' },
  { id: 'gallery',  label: 'Galeri',     icon: 'grid' },
  { id: 'rsvp',     label: 'RSVP',       icon: 'rsvp' },
  { id: 'gift',     label: 'Hadiah',     icon: 'gift' },
]

const TABS = [
  { id: 'konten',  label: 'Konten',  icon: 'type' },
  { id: 'desain',  label: 'Desain',  icon: 'palette' },
  { id: 'blok',    label: 'Blok',    icon: 'layers' },
  { id: 'galeri',  label: 'Galeri',  icon: 'image' },
  { id: 'amplop',  label: 'Amplop',  icon: 'gift' },
  { id: 'pengaturan', label: 'Pengaturan', icon: 'settings' },
]

// ── Field helper ──────────────────────────────────────────────────────────────
function Field({ label, value, onChange, type = 'text', area }) {
  return (
    <div className="ed-fld">
      <label>{label}</label>
      {area
        ? <textarea className="ed-inp" rows={3} value={value || ''} onChange={(e) => onChange(e.target.value)} />
        : <input className="ed-inp" type={type} value={value || ''} onChange={(e) => onChange(e.target.value)} />}
    </div>
  )
}

// ── Block list with drag-and-drop ─────────────────────────────────────────────
function BlockList({ blocks, setBlocks, toast }) {
  const [dragId, setDragId] = useState(null)
  const [overId, setOverId] = useState(null)
  const meta = Object.fromEntries(DEFAULT_BLOCKS.map((b) => [b.id, b]))

  const blockIds = blocks?.length
    ? blocks
    : DEFAULT_BLOCKS.map((b) => b.id)

  const drop = (targetId) => {
    if (!dragId || dragId === targetId) { setDragId(null); setOverId(null); return }
    const arr = [...blockIds]
    const from = arr.indexOf(dragId)
    const to   = arr.indexOf(targetId)
    arr.splice(to, 0, arr.splice(from, 1)[0])
    setBlocks(arr)
    setDragId(null); setOverId(null)
    toast('Urutan blok diperbarui')
  }

  return (
    <div>
      <div className="ed-grp">Susun Blok Konten</div>
      <p style={{ fontSize: 12.5, color: 'var(--c-muted)', margin: '-6px 0 16px', lineHeight: 1.5 }}>
        Tarik gagang <Icon name="grip" size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> untuk mengubah urutan blok pada undangan.
      </p>
      {blockIds.map((id) => {
        const b = meta[id]
        if (!b) return null
        return (
          <div
            key={id}
            className={'ed-block' + (dragId === id ? ' dragging' : '') + (overId === id ? ' over' : '')}
            draggable
            onDragStart={() => setDragId(id)}
            onDragEnd={() => { setDragId(null); setOverId(null) }}
            onDragOver={(e) => { e.preventDefault(); if (overId !== id) setOverId(id) }}
            onDrop={() => drop(id)}
          >
            <span className="ed-grip"><Icon name="grip" size={18} /></span>
            <div className="ed-block-ic"><Icon name={b.icon} size={17} /></div>
            <span style={{ fontWeight: 600, fontSize: 13.5, flex: 1 }}>{b.label}</span>
            <Icon name="eye" size={16} style={{ color: 'var(--c-muted)' }} />
          </div>
        )
      })}
    </div>
  )
}

// ── Main Editor component ─────────────────────────────────────────────────────
export default function Editor() {
  const { id }     = useParams()
  const navigate   = useNavigate()
  const [tab, setTab]             = useState('konten')
  const [device, setDevice]       = useState('mobile')
  const [saving, setSaving]       = useState(false)
  const [toasts, setToasts]       = useState([])
  const [mobileOpen, setMobileOpen] = useState(false)
  const [envelopes, setEnvelopes]   = useState([])
  const [envForm, setEnvForm]       = useState({ bank_name: '', account_name: '', account_number: '' })
  const [envLoading, setEnvLoading] = useState(false)

  const { invitation, patchInvitation, setInvitation, isDirty, markSaved } = useInviteStore()

  // ── Toast helper ────────────────────────────────────────────────────────────
  const toast = useCallback((msg) => {
    const tid = Math.random()
    setToasts((x) => [...x, { id: tid, msg }])
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== tid)), 2600)
  }, [])

  // ── Load invitation from API ────────────────────────────────────────────────
  useEffect(() => {
    if (!id) return
    getInvitation(id)
      .then((res) => setInvitation(res.data))
      .catch(() => { toast('Gagal memuat undangan.'); navigate('/dashboard') })
  }, [id, toast, navigate, setInvitation])

  useEffect(() => {
    if (!invitation?.id) return
    listEnvelopes(invitation.id).then((res) => setEnvelopes(res.data))
  }, [invitation?.id])

  // ── Apply theme CSS vars ────────────────────────────────────────────────────
  useEffect(() => {
    if (!invitation?.theme) return
    const r = document.documentElement.style
    const p = invitation.theme.palette
    if (Array.isArray(p)) {
      r.setProperty('--c-primary', p[0])
      r.setProperty('--c-accent',  p[1])
      r.setProperty('--c-gold',    p[2])
      r.setProperty('--c-tint',    p[3])
    }
    if (invitation.theme.headingFont) {
      const fontObj = FONTS.find((f) => f.value === invitation.theme.headingFont) || FONTS[0]
      r.setProperty('--font-display', fontObj.family)
    }
    return () => {
      r.removeProperty('--c-primary')
      r.removeProperty('--c-accent')
      r.removeProperty('--c-gold')
      r.removeProperty('--c-tint')
      r.removeProperty('--font-display')
    }
  }, [invitation?.theme])

  // ── Save ───────────────────────────────────────────────────────────────────
  const save = useCallback(async () => {
    if (!invitation?.id) return
    setSaving(true)
    try {
      await updateInvitation(invitation.id, {
        title:      invitation.title,
        slug:       invitation.slug,
        data:       invitation.data,
        theme:      invitation.theme,
        blocks:     invitation.blocks,
        cover_text: invitation.cover_text,
        music_url:  invitation.music_url,
      })
      markSaved()
      toast('Tersimpan ✓')
    } catch {
      toast('Gagal menyimpan.')
    } finally {
      setSaving(false)
    }
  }, [invitation, markSaved, toast])

  // ── Auto-save every 30s when dirty ────────────────────────────────────────
  useEffect(() => {
    if (!isDirty || !invitation?.id) return
    const timer = setTimeout(() => save(), 30_000)
    return () => clearTimeout(timer)
  }, [isDirty, invitation, save])

  // ── Publish toggle ─────────────────────────────────────────────────────────
  const publish = async () => {
    if (!invitation?.id) return
    const newStatus = invitation.status === 'active' ? 'draft' : 'active'
    try {
      await updateInvitation(invitation.id, { status: newStatus })
      patchInvitation({ status: newStatus })
      toast(newStatus === 'active' ? 'Dipublikasikan ✓' : 'Dijadikan draft.')
    } catch (err) {
      toast(err?.response?.data?.message || 'Gagal mengubah status.')
    }
  }

  // ── Envelope handlers ──────────────────────────────────────────────────────
  const addEnvelope = async () => {
    if (!envForm.bank_name || !envForm.account_name) return
    setEnvLoading(true)
    try {
      const res = await createEnvelope(invitation.id, envForm)
      setEnvelopes((prev) => [...prev, res.data])
      setEnvForm({ bank_name: '', account_name: '', account_number: '' })
    } catch { toast('Gagal menyimpan rekening.') }
    finally { setEnvLoading(false) }
  }

  const removeEnvelope = async (id) => {
    await deleteEnvelope(id)
    setEnvelopes((prev) => prev.filter((e) => e.id !== id))
  }

  const addQris = async (file) => {
    try {
      const res = await uploadQris(file)
      await createEnvelope(invitation.id, {
        bank_name: 'QRIS', account_name: invitation.title || 'QRIS', qris_image_url: res.data.url,
      })
      const updated = await listEnvelopes(invitation.id)
      setEnvelopes(updated.data)
      toast('QRIS disimpan ✓')
    } catch { toast('Gagal upload QRIS.') }
  }

  // ── Photo upload ───────────────────────────────────────────────────────────
  const handleUpload = async (file) => {
    try {
      const res = await uploadMedia(file)
      return res.data.url
    } catch {
      toast('Gagal upload foto.')
      return null
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  const setData  = (key, val) =>
    patchInvitation({ data:  { ...(invitation?.data  || {}), [key]: val } })
  const setTheme = (key, val) =>
    patchInvitation({ theme: { ...(invitation?.theme || {}), [key]: val } })
  const setBlocks = (arr) =>
    patchInvitation({ blocks: arr })

  // ── Loading state ──────────────────────────────────────────────────────────
  if (!invitation) return (
    <div style={{ display: 'grid', placeItems: 'center', height: '100vh', color: 'var(--c-muted)' }}>
      Memuat editor...
    </div>
  )

  const data  = invitation.data  || {}
  const theme = invitation.theme || {}

  const isPublished = invitation.status === 'active'

  // ── Panel body ─────────────────────────────────────────────────────────────
  const panelBody = (
    <div className="ed-panel-body">

      {/* ── Konten tab ──────────────────────────────────────────────────── */}
      {tab === 'konten' && (
        <div>
          <div className="ed-grp">Mempelai</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Panggilan (P)" value={data.bride}   onChange={(v) => setData('bride', v)} />
            <Field label="Panggilan (L)" value={data.groom}   onChange={(v) => setData('groom', v)} />
          </div>
          <Field label="Nama lengkap mempelai wanita" value={data.brideFull} onChange={(v) => setData('brideFull', v)} />
          <Field label="Nama lengkap mempelai pria"   value={data.groomFull} onChange={(v) => setData('groomFull', v)} />

          <div className="ed-grp">Orang Tua</div>
          <Field label="Nama ayah mempelai wanita" value={data.brideAyah}  onChange={(v) => setData('brideAyah', v)} />
          <Field label="Nama ibu mempelai wanita"  value={data.brideIbu}   onChange={(v) => setData('brideIbu', v)} />
          <Field label="Nama ayah mempelai pria"   value={data.groomAyah}  onChange={(v) => setData('groomAyah', v)} />
          <Field label="Nama ibu mempelai pria"    value={data.groomIbu}   onChange={(v) => setData('groomIbu', v)} />

          <div className="ed-grp">Waktu &amp; Tempat</div>
          <Field label="Label tanggal" value={data.dateLabel} onChange={(v) => setData('dateLabel', v)} />
          <Field
            label="Tanggal &amp; jam (hitung mundur)"
            type="datetime-local"
            value={data.date ? data.date.slice(0, 16) : ''}
            onChange={(v) => setData('date', v + ':00')}
          />

          <div className="ed-grp">Akad Nikah</div>
          <Field label="Waktu Akad"  value={data.akad?.time}  onChange={(v) => setData('akad', { ...(data.akad || {}), time: v })} />
          <Field label="Tempat Akad" value={data.akad?.place} onChange={(v) => setData('akad', { ...(data.akad || {}), place: v })} />

          <div className="ed-grp">Resepsi</div>
          <Field label="Waktu Resepsi"  value={data.resepsi?.time}  onChange={(v) => setData('resepsi', { ...(data.resepsi || {}), time: v })} />
          <Field label="Tempat Resepsi" value={data.resepsi?.place} onChange={(v) => setData('resepsi', { ...(data.resepsi || {}), place: v })} />
          <Field label="Venue"          value={data.venue}           onChange={(v) => setData('venue', v)} />
          <Field label="Kota"           value={data.city}            onChange={(v) => setData('city', v)} />

          <div className="ed-grp">Sambutan</div>
          <Field label="Kutipan pembuka" area value={data.quote} onChange={(v) => setData('quote', v)} />
        </div>
      )}

      {/* ── Desain tab ──────────────────────────────────────────────────── */}
      {tab === 'desain' && (
        <div>
          <div className="ed-grp">Palet Warna</div>
          <div className="ed-themes">
            {PALETTES.map((palette) => {
              const isActive = JSON.stringify(theme.palette) === JSON.stringify(palette.colors)
              return (
                <div
                  key={palette.name}
                  className={'ed-theme' + (isActive ? ' on' : '')}
                  onClick={() => { setTheme('palette', palette.colors); toast('Tema diterapkan') }}
                >
                  <div className="ed-theme-sw">
                    {palette.colors.map((c) => (
                      <i key={c} style={{ background: c }} />
                    ))}
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>{palette.name}</div>
                </div>
              )
            })}
          </div>

          <div className="ed-grp">Font Judul</div>
          {FONTS.map((f) => {
            const isActive = theme.headingFont === f.value
            return (
              <div
                key={f.value}
                className={'ed-block' + (isActive ? ' on' : '')}
                onClick={() => { setTheme('headingFont', f.value); toast('Font diterapkan') }}
                style={{ cursor: 'pointer' }}
              >
                <span style={{ fontFamily: f.family, fontSize: 24, color: 'var(--c-primary)', flex: 1 }}>
                  Salma &amp; Arif
                </span>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: isActive ? 'var(--c-accent)' : 'var(--c-muted)' }}>
                  {f.label}{isActive ? ' ✓' : ''}
                </span>
              </div>
            )
          })}

        </div>
      )}

      {/* ── Blok tab ────────────────────────────────────────────────────── */}
      {tab === 'blok' && (
        <BlockList
          blocks={invitation.blocks}
          setBlocks={setBlocks}
          toast={toast}
        />
      )}

      {/* ── Galeri tab ──────────────────────────────────────────────────── */}
      {tab === 'galeri' && (
        <div>
          <div className="ed-grp">Galeri Foto</div>
          <p style={{ fontSize: 12.5, color: 'var(--c-muted)', margin: '-6px 0 16px', lineHeight: 1.5 }}>
            Klik slot untuk mengunggah foto. Format: JPG, PNG, WebP.
          </p>
          <div className="ed-gal">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className={'ed-slot' + (data.gallery?.[i] ? ' filled' : '')}
                onClick={() => document.getElementById(`gallery-upload-${i}`).click()}
              >
                {data.gallery?.[i]
                  ? <img src={data.gallery[i]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                  : <Icon name="plus" size={22} />}
                <input
                  type="file"
                  id={`gallery-upload-${i}`}
                  hidden
                  accept="image/jpeg,image/png,image/webp"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const url = await handleUpload(file)
                    if (url) {
                      const gallery = [...(data.gallery || Array(6).fill(null))]
                      gallery[i] = url
                      setData('gallery', gallery)
                    }
                    // reset so same file can be re-selected
                    e.target.value = ''
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Amplop tab ──────────────────────────────────────────────────── */}
      {tab === 'amplop' && (
        <div>
          <p style={{ fontSize: 12.5, color: 'var(--c-muted)', marginBottom: 16, lineHeight: 1.5 }}>
            Tambahkan rekening bank atau QRIS yang akan ditampilkan di undangan untuk tamu.
          </p>

          {envelopes.map((env) => (
            <div key={env.id} className="ed-block" style={{ cursor: 'default', marginBottom: 8 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{env.bank_name}</div>
                <div style={{ fontSize: 12, color: 'var(--c-muted)' }}>
                  {env.qris_image_url ? 'QRIS' : `${env.account_name} · ${env.account_number}`}
                </div>
              </div>
              <button
                onClick={() => removeEnvelope(env.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-muted)', padding: 4 }}
              >
                <Icon name="trash" size={15} />
              </button>
            </div>
          ))}

          <div className="ed-fld" style={{ marginTop: 16 }}>
            <label>Nama Bank / E-Wallet</label>
            <input className="ed-inp" placeholder="BCA, Mandiri, OVO, GoPay…"
              value={envForm.bank_name}
              onChange={(e) => setEnvForm((f) => ({ ...f, bank_name: e.target.value }))} />
          </div>
          <div className="ed-fld">
            <label>Nama Pemilik Rekening</label>
            <input className="ed-inp" placeholder="Nama lengkap"
              value={envForm.account_name}
              onChange={(e) => setEnvForm((f) => ({ ...f, account_name: e.target.value }))} />
          </div>
          <div className="ed-fld">
            <label>Nomor Rekening</label>
            <input className="ed-inp" placeholder="1234567890"
              value={envForm.account_number}
              onChange={(e) => setEnvForm((f) => ({ ...f, account_number: e.target.value }))} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}
            onClick={addEnvelope} disabled={envLoading}>
            + Tambah Rekening
          </button>

          <div style={{ borderTop: '1px solid var(--c-border)', margin: '20px 0' }} />
          <label style={{ fontSize: 12.5, fontWeight: 600, display: 'block', marginBottom: 8 }}>
            Upload QRIS (opsional)
          </label>
          <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', gap: 8 }}>
            <Icon name="image" size={15} /> Pilih Gambar QRIS
            <input type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }}
              onChange={(e) => e.target.files[0] && addQris(e.target.files[0])} />
          </label>
        </div>
      )}

      {/* ── Pengaturan tab ──────────────────────────────────────────────── */}
      {tab === 'pengaturan' && (
        <div>
          <div className="ed-grp">Pengaturan Undangan</div>

          <div className="ed-fld">
            <label>Judul Undangan</label>
            <input
              className="ed-inp"
              value={invitation.title || ''}
              onChange={(e) => patchInvitation({ title: e.target.value })}
            />
          </div>

          <div className="ed-fld">
            <label>Slug (URL)</label>
            <input
              className="ed-inp"
              value={invitation.slug || ''}
              onChange={(e) => patchInvitation({ slug: e.target.value })}
            />
            <div className="hint">simpul.id/u/{invitation.slug || '...'}</div>
          </div>

          <div className="ed-fld">
            <label>Teks Sampul</label>
            <textarea
              className="ed-inp"
              rows={3}
              value={invitation.cover_text || ''}
              onChange={(e) => patchInvitation({ cover_text: e.target.value })}
            />
          </div>

          <div className="ed-block" style={{ cursor: 'default', marginTop: 8 }}>
            <div className="ed-block-ic"><Icon name="music" size={17} /></div>
            <span style={{ fontWeight: 600, fontSize: 13.5, flex: 1 }}>Musik Otomatis</span>
            <button
              className="chip"
              onClick={() => setData('music', !data.music)}
              style={data.music ? { background: 'var(--c-accent)', color: '#fff', borderColor: 'var(--c-accent)' } : {}}
            >
              {data.music ? 'Aktif' : 'Mati'}
            </button>
          </div>
        </div>
      )}
    </div>
  )

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="ed">

      {/* Top bar */}
      <header className="ed-top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
          <button className="ds-mini" onClick={() => navigate('/dashboard')} title="Kembali">
            <Icon name="arrowLeft" size={18} />
          </button>
          <input
            className="ed-title-in"
            value={invitation.title || ''}
            onChange={(e) => patchInvitation({ title: e.target.value })}
          />
          {isDirty
            ? <span style={{ fontSize: 12.5, color: 'var(--c-muted)', whiteSpace: 'nowrap' }}>Ada perubahan...</span>
            : <span className="ed-saved"><Icon name="check" size={14} /> Tersimpan</span>}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div className="ed-devtoggle">
            <button
              className={device === 'mobile' ? 'on' : ''}
              onClick={() => setDevice('mobile')}
              title="Mobile"
            >
              <Icon name="smartphone" size={17} />
            </button>
            <button
              className={device === 'desktop' ? 'on' : ''}
              onClick={() => setDevice('desktop')}
              title="Desktop"
            >
              <Icon name="monitor" size={17} />
            </button>
          </div>

          <button
            className="btn btn-outline btn-sm"
            onClick={save}
            disabled={saving}
          >
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>

          <button
            className="btn btn-outline btn-sm"
            onClick={() => window.open(`/u/${invitation.slug}`, '_blank')}
            disabled={!invitation.slug}
          >
            <Icon name="eye" size={16} /> Pratinjau
          </button>

          <button
            className={`btn btn-sm ${isPublished ? 'btn-outline' : 'btn-primary'}`}
            onClick={publish}
          >
            <Icon name={isPublished ? 'x' : 'share'} size={16} />
            {isPublished ? 'Jadikan Draft' : 'Publikasikan'}
          </button>
        </div>
      </header>

      {/* Main split */}
      <div className="ed-main">

        {/* Left panel */}
        <aside className={'ed-panel' + (mobileOpen ? ' open' : '')}>
          <div className="ed-tabs">
            {TABS.map((t) => (
              <button
                key={t.id}
                className={'ed-tab' + (tab === t.id ? ' on' : '')}
                onClick={() => setTab(t.id)}
              >
                <Icon name={t.icon} size={18} />
                {t.label}
              </button>
            ))}
          </div>
          {panelBody}
        </aside>

        {/* Right canvas */}
        <div className="ed-canvas">
          <PhoneFrame width={device === 'mobile' ? 340 : 390}>
            <div style={{ padding: 24, minHeight: 600 }}>
              <div style={{ textAlign: 'center', fontFamily: 'var(--font-display)', marginBottom: 16 }}>
                <div style={{
                  fontSize: 11, letterSpacing: '0.2em',
                  color: 'var(--c-accent)', textTransform: 'uppercase', marginBottom: 8,
                }}>
                  Undangan {invitation.type}
                </div>
                <div style={{ fontSize: 32, fontWeight: 600, color: 'var(--c-primary)' }}>
                  {data.bride || 'Mempelai'} &amp; {data.groom || 'Pasangan'}
                </div>
                {(data.brideFull || data.groomFull) && (
                  <div style={{ fontSize: 13, color: 'var(--c-muted)', marginTop: 6, lineHeight: 1.6 }}>
                    {data.brideFull}{data.brideFull && data.groomFull ? ' & ' : ''}{data.groomFull}
                  </div>
                )}
                <div style={{ fontSize: 14, color: 'var(--c-muted)', marginTop: 8 }}>
                  {data.dateLabel || data.date?.slice(0, 10) || invitation.type}
                </div>
              </div>

              {data.quote && (
                <div style={{
                  fontFamily: 'var(--font-display)', fontStyle: 'italic',
                  fontSize: 15, color: 'var(--c-muted)', textAlign: 'center',
                  margin: '20px 0', lineHeight: 1.6,
                }}>
                  "{data.quote}"
                </div>
              )}

              {(data.akad?.place || data.resepsi?.place) && (
                <div style={{ marginTop: 20 }}>
                  {data.akad?.place && (
                    <div style={{
                      background: 'var(--c-tint)', borderRadius: 10,
                      padding: '12px 16px', marginBottom: 8,
                      fontSize: 13, color: 'var(--c-ink)',
                    }}>
                      <div style={{ fontWeight: 700, color: 'var(--c-accent)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>Akad Nikah</div>
                      <div>{data.akad.time}</div>
                      <div style={{ color: 'var(--c-muted)' }}>{data.akad.place}</div>
                    </div>
                  )}
                  {data.resepsi?.place && (
                    <div style={{
                      background: 'var(--c-tint)', borderRadius: 10,
                      padding: '12px 16px',
                      fontSize: 13, color: 'var(--c-ink)',
                    }}>
                      <div style={{ fontWeight: 700, color: 'var(--c-accent)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>Resepsi</div>
                      <div>{data.resepsi.time}</div>
                      <div style={{ color: 'var(--c-muted)' }}>{data.resepsi.place}</div>
                    </div>
                  )}
                </div>
              )}

              {data.gallery?.some(Boolean) && (
                <div style={{
                  display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
                  gap: 6, marginTop: 20,
                }}>
                  {data.gallery.filter(Boolean).slice(0, 6).map((url) => (
                    <div key={url} style={{
                      aspectRatio: '1', borderRadius: 8, overflow: 'hidden',
                    }}>
                      <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ))}
                </div>
              )}

              <div style={{
                background: 'var(--c-tint)', borderRadius: 12,
                padding: 16, textAlign: 'center',
                fontSize: 13, color: 'var(--c-muted)', marginTop: 20,
              }}>
                Preview lengkap tersedia di tab Undangan
              </div>
            </div>
          </PhoneFrame>
        </div>
      </div>

      {/* Mobile bottom tabs */}
      <nav className="ed-mtabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={(mobileOpen && tab === t.id) ? 'on' : ''}
            onClick={() => {
              if (mobileOpen && tab === t.id) setMobileOpen(false)
              else { setTab(t.id); setMobileOpen(true) }
            }}
          >
            <Icon name={t.icon} size={20} />
            {t.label}
          </button>
        ))}
      </nav>

      <Toast toasts={toasts} />
    </div>
  )
}
