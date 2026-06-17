import { useEffect, useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { getPublicInvitation, submitRsvp } from '../api/invitations'
import Icon from '../components/Icon'

const FONTS = [
  { value: 'Cormorant', family: '"Cormorant Garamond", Georgia, serif' },
  { value: 'Playfair',  family: '"Playfair Display", Georgia, serif' },
  { value: 'DM Serif',  family: '"DM Serif Display", Georgia, serif' },
]

function useCountdown(targetIso) {
  const [diff, setDiff] = useState(0)
  useEffect(() => {
    if (!targetIso) return
    const target = new Date(targetIso).getTime()
    const update = () => setDiff(Math.max(0, target - Date.now()))
    update()
    const id = setInterval(update, 1000)
    return () => clearInterval(id)
  }, [targetIso])
  const total = Math.floor(diff / 1000)
  const days    = Math.floor(total / 86400)
  const hours   = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return { days, hours, minutes, seconds }
}

function Countdown({ date }) {
  const { days, hours, minutes, seconds } = useCountdown(date)
  const cells = [
    { num: days,    lbl: 'Hari' },
    { num: hours,   lbl: 'Jam' },
    { num: minutes, lbl: 'Menit' },
    { num: seconds, lbl: 'Detik' },
  ]
  return (
    <div className="cd">
      {cells.map(({ num, lbl }) => (
        <div key={lbl} className="cd-cell">
          <div className="cd-num">{String(num).padStart(2, '0')}</div>
          <div className="cd-lbl">{lbl}</div>
        </div>
      ))}
    </div>
  )
}

function RsvpForm({ slug, guestName }) {
  const [form, setForm] = useState({
    name: guestName || '',
    rsvp_status: 'hadir',
    pax: 1,
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted]   = useState(false)
  const [error, setError]           = useState(null)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await submitRsvp(slug, form)
      setSubmitted(true)
    } catch {
      setError('Gagal mengirim konfirmasi. Silakan coba lagi.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="ev-card" style={{ marginTop: 22 }}>
        <div className="ev-ic" style={{ background: 'var(--c-ok-soft, #e6f9ed)', color: 'var(--c-ok, #22c55e)' }}>
          <Icon name="check" size={22} />
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--c-primary)', marginBottom: 8 }}>
          Terima Kasih!
        </div>
        <div style={{ fontSize: 14, color: 'var(--c-muted)', lineHeight: 1.6 }}>
          Konfirmasi kehadiran Anda telah kami terima.<br />
          Sampai jumpa di hari bahagia kami.
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit}>
      <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--c-ink)', display: 'block', marginTop: 18 }}>
        Nama Lengkap
      </label>
      <input
        className="inv-in"
        type="text"
        placeholder="Nama Anda"
        value={form.name}
        onChange={e => set('name', e.target.value)}
        required
      />
      <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--c-ink)', display: 'block', marginTop: 14 }}>
        Konfirmasi Kehadiran
      </label>
      <div className="inv-seg">
        <button
          type="button"
          className={form.rsvp_status === 'hadir' ? 'on' : ''}
          onClick={() => set('rsvp_status', 'hadir')}
        >
          Hadir
        </button>
        <button
          type="button"
          className={form.rsvp_status === 'tidak_hadir' ? 'on' : ''}
          onClick={() => set('rsvp_status', 'tidak_hadir')}
        >
          Tidak Hadir
        </button>
      </div>
      {form.rsvp_status === 'hadir' && (
        <>
          <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--c-ink)', display: 'block', marginTop: 14 }}>
            Jumlah Tamu
          </label>
          <input
            className="inv-in"
            type="number"
            min={1}
            max={10}
            value={form.pax}
            onChange={e => set('pax', Number(e.target.value))}
          />
        </>
      )}
      <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--c-ink)', display: 'block', marginTop: 14 }}>
        Ucapan &amp; Doa (opsional)
      </label>
      <textarea
        className="inv-in"
        rows={3}
        placeholder="Sampaikan ucapan dan doa terbaik Anda..."
        value={form.message}
        onChange={e => set('message', e.target.value)}
        style={{ resize: 'vertical' }}
      />
      {error && (
        <div style={{ color: 'var(--c-danger, #ef4444)', fontSize: 13, marginTop: 10 }}>{error}</div>
      )}
      <button
        type="submit"
        disabled={submitting}
        style={{
          marginTop: 18, width: '100%', padding: '13px', borderRadius: 12,
          border: 'none', background: 'var(--c-accent)', color: '#fff',
          font: 'inherit', fontWeight: 700, fontSize: 14, cursor: submitting ? 'not-allowed' : 'pointer',
          opacity: submitting ? 0.6 : 1, display: 'flex', alignItems: 'center',
          justifyContent: 'center', gap: 8, transition: 'opacity .15s',
        }}
      >
        <Icon name="send" size={16} />
        {submitting ? 'Mengirim...' : 'Kirim Konfirmasi'}
      </button>
    </form>
  )
}

export default function InvitationView() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const guestName = searchParams.get('to') || ''

  const [invitation, setInvitation] = useState(null)
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState(null)
  const [open, setOpen]             = useState(false)
  const audioRef                    = useRef(null)

  // Fetch invitation
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getPublicInvitation(slug)
      .then(res => { if (!cancelled) setInvitation(res.data) })
      .catch(() => { if (!cancelled) setError(true) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [slug])

  // Apply theme CSS vars
  useEffect(() => {
    if (!invitation?.theme) return
    const { palette = [], headingFont } = invitation.theme
    const root = document.documentElement
    const vars = ['--c-primary', '--c-accent', '--c-gold', '--c-tint']
    vars.forEach((v, i) => { if (palette[i]) root.style.setProperty(v, palette[i]) })
    const fontEntry = FONTS.find(f => f.value === headingFont)
    if (fontEntry) root.style.setProperty('--font-display', fontEntry.family)
    return () => {
      vars.forEach(v => root.style.removeProperty(v))
      root.style.removeProperty('--font-display')
    }
  }, [invitation])

  const handleOpen = () => {
    setOpen(true)
    if (audioRef.current) {
      audioRef.current.play().catch(() => {/* autoplay blocked */})
    }
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
        <div style={{ width: 36, height: 36, borderRadius: '50%', border: '3px solid var(--c-border)', borderTopColor: 'var(--c-accent)', animation: 'spin 0.8s linear infinite' }} />
        <div style={{ fontSize: 14, color: 'var(--c-muted)' }}>Membuka undangan...</div>
      </div>
    )
  }

  if (error || !invitation) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, padding: 40, textAlign: 'center' }}>
        <Icon name="mail" size={48} style={{ color: 'var(--c-muted)' }} />
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, color: 'var(--c-primary)' }}>Undangan tidak ditemukan</div>
        <div style={{ fontSize: 14, color: 'var(--c-muted)', maxWidth: 280, lineHeight: 1.6 }}>
          Tautan undangan ini sudah tidak aktif atau tidak tersedia. Hubungi pengirim untuk mendapatkan tautan yang benar.
        </div>
      </div>
    )
  }

  const { data = {}, theme = {}, blocks = [], music_url, cover_text } = invitation
  const hasBlock = (b) => blocks.includes(b)
  const mapsUrl = `https://www.google.com/maps/search/${encodeURIComponent((data.venue || '') + ' ' + (data.city || ''))}`

  // Petal array
  const petals = Array.from({ length: 9 }, (_, i) => ({
    left: `${10 + i * 10}%`,
    animationDuration: `${4 + (i % 4)}s`,
    animationDelay: `${i * 0.4}s`,
    fontSize: `${12 + (i % 3) * 4}px`,
  }))

  return (
    <div className="inv" style={{ '--d': 1 }}>
      {/* Audio */}
      {music_url && (
        <audio ref={audioRef} src={music_url} loop preload="none" />
      )}

      {/* Cover */}
      <div className={`inv-cover${open ? ' open' : ''}`}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.28em', textTransform: 'uppercase', opacity: 0.7, marginBottom: 16 }}>
          {cover_text || 'Kepada Yth. Bapak/Ibu/Saudara/i'}
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 44, fontWeight: 600, lineHeight: 1.1, marginBottom: 6 }}>
          {data.bride || 'Bride'}
        </div>
        <div style={{ fontSize: 18, opacity: 0.7, marginBottom: 6 }}>&amp;</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 44, fontWeight: 600, lineHeight: 1.1, marginBottom: 20 }}>
          {data.groom || 'Groom'}
        </div>
        <div style={{ width: 40, height: 1, background: 'rgba(255,255,255,0.5)', margin: '0 auto 20px' }} />
        <div style={{ fontSize: 14, opacity: 0.8, marginBottom: 4 }}>{data.dateLabel || ''}</div>
        <div style={{ fontSize: 13, opacity: 0.6, marginBottom: 26 }}>
          {guestName ? `Kepada: ${guestName}` : 'Tamu Undangan'}
        </div>
        <button className="inv-openbtn" onClick={handleOpen}>
          <Icon name="mail" size={16} />
          Buka Undangan
        </button>
      </div>

      {/* Petals (shown after open) */}
      {open && (
        <div className="petals" aria-hidden="true">
          {petals.map((p, i) => (
            <i key={i} style={{ left: p.left, animationDuration: p.animationDuration, animationDelay: p.animationDelay, fontSize: p.fontSize }}>
              ✿
            </i>
          ))}
        </div>
      )}

      {/* Quote / Bismillah */}
      <div className="inv-sec" style={{ textAlign: 'center', paddingTop: 60 }}>
        <div className="inv-eye">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ</div>
        {data.quote && (
          <>
            <div className="inv-rule" />
            <p style={{ fontStyle: 'italic', fontSize: 15, lineHeight: 1.7, color: 'var(--c-muted)', maxWidth: 320, margin: '0 auto' }}>
              "{data.quote}"
            </p>
            {data.quoteSource && (
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--c-accent)', marginTop: 10, letterSpacing: '0.06em' }}>
                {data.quoteSource}
              </div>
            )}
          </>
        )}
      </div>

      {/* Mempelai */}
      {hasBlock('mempelai') && (
        <div className="inv-sec">
          <div className="inv-eye">Mempelai</div>
          <div className="inv-rule" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginTop: 24 }}>
            {/* Bride */}
            <div style={{ textAlign: 'center' }}>
              <div className="inv-h" style={{ fontSize: 30 }}>{data.brideFull || data.bride}</div>
              {data.brideParents && (
                <div style={{ fontSize: 13, color: 'var(--c-muted)', marginTop: 6, lineHeight: 1.5 }}>
                  {data.brideParents}
                </div>
              )}
            </div>
            <div style={{ textAlign: 'center', color: 'var(--c-gold)', fontFamily: 'var(--font-display)', fontSize: 22 }}>&amp;</div>
            {/* Groom */}
            <div style={{ textAlign: 'center' }}>
              <div className="inv-h" style={{ fontSize: 30 }}>{data.groomFull || data.groom}</div>
              {data.groomParents && (
                <div style={{ fontSize: 13, color: 'var(--c-muted)', marginTop: 6, lineHeight: 1.5 }}>
                  {data.groomParents}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tanggal */}
      {hasBlock('tanggal') && (
        <div className="inv-sec" style={{ textAlign: 'center' }}>
          <div className="inv-eye">Hari Pernikahan</div>
          <div className="inv-rule" />
          <div className="inv-h" style={{ fontSize: 22, marginTop: 12 }}>{data.dateLabel}</div>
          {data.date && <Countdown date={data.date} />}
        </div>
      )}

      {/* Acara */}
      {hasBlock('acara') && (
        <div className="inv-sec">
          <div className="inv-eye">Rangkaian Acara</div>
          <div className="inv-rule" />
          {data.akad && (
            <div className="ev-card">
              <div className="ev-ic">
                <Icon name="ring" size={22} />
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--c-primary)', marginBottom: 8 }}>
                Akad Nikah
              </div>
              <div style={{ fontSize: 14, color: 'var(--c-muted)', lineHeight: 1.7 }}>
                <div>{data.akad.time}</div>
                <div>{data.akad.place}</div>
              </div>
            </div>
          )}
          {data.resepsi && (
            <div className="ev-card">
              <div className="ev-ic">
                <Icon name="sparkles" size={22} />
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, color: 'var(--c-primary)', marginBottom: 8 }}>
                Resepsi
              </div>
              <div style={{ fontSize: 14, color: 'var(--c-muted)', lineHeight: 1.7 }}>
                <div>{data.resepsi.time}</div>
                <div>{data.resepsi.place}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Galeri */}
      {hasBlock('galeri') && (
        <div className="inv-sec">
          <div className="inv-eye">Galeri</div>
          <div className="inv-rule" />
          <div className="inv-gal">
            {data.gallery && data.gallery.length > 0 ? (
              data.gallery.map((url, i) => (
                <img key={i} src={url} alt={`Foto ${i + 1}`} />
              ))
            ) : (
              <>
                <div className="inv-gal-ph"><Icon name="image" size={28} /></div>
                <div className="inv-gal-ph"><Icon name="image" size={24} /></div>
                <div className="inv-gal-ph"><Icon name="image" size={24} /></div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Lokasi */}
      {hasBlock('lokasi') && (
        <div className="inv-sec">
          <div className="inv-eye">Lokasi</div>
          <div className="inv-rule" />
          {/* Map placeholder */}
          <div style={{ borderRadius: 18, overflow: 'hidden', background: 'var(--c-border)', height: 180, display: 'grid', placeItems: 'center', color: 'var(--c-muted)', marginBottom: 18 }}>
            <div style={{ textAlign: 'center' }}>
              <Icon name="mapPin" size={36} />
              <div style={{ fontSize: 13, marginTop: 8 }}>Peta Lokasi</div>
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div className="inv-h" style={{ fontSize: 20 }}>{data.venue}</div>
            <div style={{ fontSize: 13, color: 'var(--c-muted)', marginTop: 6 }}>{data.city}</div>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 18,
                padding: '11px 22px', borderRadius: 999, background: 'var(--c-primary)',
                color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: 13,
              }}
            >
              <Icon name="mapPin" size={15} />
              Buka di Maps
            </a>
          </div>
        </div>
      )}

      {/* RSVP */}
      {hasBlock('rsvp') && (
        <div className="inv-sec">
          <div className="inv-eye">RSVP</div>
          <div className="inv-rule" />
          <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--c-muted)', marginBottom: 4 }}>
            Mohon konfirmasi kehadiran Anda
          </div>
          <RsvpForm slug={slug} guestName={guestName} />
        </div>
      )}

      {/* Amplop / Gift */}
      {hasBlock('amplop') && (
        <div className="inv-sec">
          <div className="inv-eye">Tanda Kasih</div>
          <div className="inv-rule" />
          {(!invitation.digital_envelopes || invitation.digital_envelopes.length === 0) ? (
            <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--c-muted)', marginTop: 16 }}>
              Doa dan kehadiran Anda adalah hadiah terbaik untuk kami.
            </p>
          ) : (
            <div className="gift-card">
              <Icon name="gift" size={30} style={{ margin: '0 auto 12px', display: 'block' }} />
              <p style={{ fontSize: 13, opacity: .85, lineHeight: 1.5, margin: '0 0 8px', textAlign: 'center' }}>
                Bila berkenan memberi tanda kasih:
              </p>
              {invitation.digital_envelopes.map((env) => (
                env.qris_image_url ? (
                  <div key={env.id} style={{ marginTop: 14, textAlign: 'center' }}>
                    <div style={{ fontSize: 12, opacity: .8, marginBottom: 8 }}>QRIS</div>
                    <img src={env.qris_image_url} alt="QRIS"
                      style={{ width: '100%', maxWidth: 220, borderRadius: 12, margin: '0 auto', display: 'block' }} />
                  </div>
                ) : (
                  <div key={env.id} className="gift-acct">
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', opacity: 0.7, marginBottom: 4 }}>
                        {env.bank_name}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{env.account_number}</div>
                      <div style={{ fontSize: 12, opacity: 0.7, marginTop: 3 }}>a.n {env.account_name}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText((env.account_number || '').replace(/\s/g, ''))}
                      style={{ background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: 8, padding: '7px 12px', color: '#fff', font: 'inherit', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}
                    >
                      Salin
                    </button>
                  </div>
                )
              ))}
            </div>
          )}
        </div>
      )}

      {/* Closing */}
      <div className="inv-sec" style={{ textAlign: 'center', paddingBottom: 60 }}>
        <div className="inv-rule" />
        <div style={{ fontSize: 13, color: 'var(--c-muted)', marginBottom: 10 }}>Turut berbahagia</div>
        <div className="inv-h" style={{ fontSize: 28 }}>
          {data.bride} &amp; {data.groom}
        </div>
        <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, opacity: 0.4 }}>
          <Icon name="heart" size={13} />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Dibuat dengan SIMPUL
          </span>
        </div>
      </div>
    </div>
  )
}
