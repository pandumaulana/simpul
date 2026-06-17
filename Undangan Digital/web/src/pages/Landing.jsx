import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'
import PhoneFrame from '../components/PhoneFrame'
import { useAuthStore } from '../store/authStore'

// ── Logo (inline — no separate component yet) ─────────────────
function Logo({ light = false, size = 26, mono = false }) {
  const ink = light ? '#fff' : 'var(--c-ink)'
  const mark = mono ? ink : 'var(--c-accent)'
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
        <path d="M11 11c-5 0-5 10 0 10 4 0 6-10 10-10 5 0 5 10 0 10-4 0-6-10-10-10Z"
          stroke={mark} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="16" cy="16" r="1.6" fill="var(--c-gold)" />
      </svg>
      <span className="serif" style={{
        fontSize: size * 0.92, fontWeight: 600, letterSpacing: '.06em',
        color: ink, lineHeight: 1,
      }}>SIMPUL</span>
    </span>
  )
}

// ── Data ──────────────────────────────────────────────────────
const TEMPLATES = [
  { name: 'Senandika', cat: 'Pernikahan', h: 280, pop: true },
  { name: 'Khimar', cat: 'Khitanan', h: 210 },
  { name: 'Aksara', cat: 'Pernikahan', h: 240 },
  { name: 'Mannaia', cat: 'Korporat', h: 200 },
  { name: 'Cendana', cat: 'Aqiqah', h: 260 },
  { name: 'Floretta', cat: 'Ulang Tahun', h: 220, pop: true },
  { name: 'Wirakarya', cat: 'Korporat', h: 250 },
  { name: 'Rasaheart', cat: 'Pernikahan', h: 200 },
  { name: 'Baswara', cat: 'Khitanan', h: 230 },
]
const CATS = ['Semua', 'Pernikahan', 'Khitanan', 'Ulang Tahun', 'Aqiqah', 'Korporat']

const PRESS = [
  { src: '/assets/press-eventbogor.png', alt: 'Eventbogor.com', h: 36 },
  { src: '/assets/press-disway.png', alt: 'Disway.id', h: 22 },
  { src: '/assets/press-radarpena.png', alt: 'Radarpena.co.id', h: 24 },
  { src: '/assets/press-hallo.webp', alt: 'Hallo.id', h: 28 },
  { src: '/assets/press-fin.webp', alt: 'Fin.co.id', h: 30 },
]

// ── Component ─────────────────────────────────────────────────
export default function Landing() {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const [cat, setCat] = useState('Semua')
  const [loading, setLoading] = useState(false)
  const shown = TEMPLATES.filter((t) => cat === 'Semua' || t.cat === cat)

  const filterTo = (c) => {
    if (c === cat) return
    setLoading(true)
    setCat(c)
    setTimeout(() => setLoading(false), 420)
  }

  const plans = [
    {
      name: 'Freemium', price: 'Rp0', per: '/selamanya',
      desc: 'Coba buat undangan pertamamu.', cta: 'Mulai Gratis',
      feats: ['1 undangan aktif', '12 template dasar', 'RSVP & buku tamu (100 tamu)', 'Subdomain simpul.id/namamu', 'Galeri 8 foto'],
      variant: 'out',
    },
    {
      name: 'Premium', price: 'Rp99rb', per: '/event',
      desc: 'Paling populer untuk momen spesial.', cta: 'Pilih Premium',
      feats: ['Undangan tanpa batas', 'Semua 80+ template premium', 'RSVP & tamu tak terbatas', 'Domain & musik kustom', 'Galeri & video tanpa batas', 'Hapus watermark SIMPUL'],
      variant: 'feat', pop: true,
    },
    {
      name: 'Enterprise', price: 'Custom', per: '',
      desc: 'Untuk EO & organisasi besar.', cta: 'Hubungi Sales',
      feats: ['Semua fitur Premium', 'Multi-akun & kolaborasi tim', 'Integrasi Webhook & API', 'Otomatisasi ke n8n / CRM', 'Manajer akun khusus', 'SLA & dukungan prioritas'],
      variant: 'ink',
    },
  ]

  return (
    <div className="lp">
      {/* NAV */}
      <nav className="lp-nav">
        <div className="container lp-nav-in">
          <span onClick={() => navigate('/')} style={{ cursor: 'pointer' }}><Logo /></span>
          <div className="lp-links">
            <a onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>Beranda</a>
            <a>Tentang Kami</a>
            <div className="lp-drop">
              <a style={{ cursor: 'pointer' }}>Layanan <Icon name="chevronDown" size={15} /></a>
              <div className="lp-drop-menu">
                <div className="lp-drop-item" onClick={() => navigate('/register')}>
                  <div className="lp-drop-ic"><Icon name="heart" size={20} /></div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>Undangan Digital</div>
                    <div style={{ fontSize: 12.5, color: 'var(--c-muted)' }}>Produk inti — buat undangan indah dalam menit.</div>
                  </div>
                </div>
                <div className="lp-drop-item">
                  <div className="lp-drop-ic"><Icon name="webhook" size={20} /></div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>Integrasi &amp; Otomatisasi</div>
                    <div style={{ fontSize: 12.5, color: 'var(--c-muted)' }}>Webhook & API untuk klien Enterprise.</div>
                  </div>
                </div>
              </div>
            </div>
            <a>Harga</a>
            <a>Portofolio</a>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {user ? (
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/dashboard')}>Dashboard</button>
            ) : (
              <>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/login')}>Masuk</button>
                <button className="btn btn-primary btn-sm" onClick={() => navigate('/register')}>Daftar Gratis</button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* HERO */}
      <header className="lp-hero">
        <div className="lp-blob" style={{ width: 420, height: 420, background: 'var(--c-accent)', top: -120, right: -60 }} />
        <div className="lp-blob" style={{ width: 360, height: 360, background: 'var(--c-gold)', bottom: -140, left: -100, opacity: .35 }} />
        <div className="container lp-hero-grid">
          <div>
            <span className="badge badge-accent" style={{ fontSize: 12.5 }}>
              <Icon name="sparkles" size={14} /> Platform Undangan Digital #1 di Indonesia
            </span>
            <h1 className="lp-h1" style={{ marginTop: 18 }}>
              Undangan digital yang <em>mengikat</em> setiap momen.
            </h1>
            <p className="lp-sub">
              Rancang undangan pernikahan, khitanan, hingga acara korporat yang memukau — tanpa coding. Kelola RSVP, buku tamu, dan bagikan dalam hitungan menit.
            </p>
            <div className="lp-cta-row">
              <button className="btn btn-primary btn-lg" onClick={() => navigate(user ? '/dashboard' : '/register')}>
                Mulai Gratis <Icon name="arrowRight" size={18} />
              </button>
              <button className="btn btn-outline btn-lg" onClick={() => navigate('/register')}>
                <Icon name="play" size={16} fill /> Lihat Demo
              </button>
            </div>
            <div className="lp-stats">
              <div className="lp-stat"><b>12.000+</b><span>Pasangan bahagia</span></div>
              <div className="lp-stat"><b>300+</b><span>Event organizer</span></div>
              <div className="lp-stat"><b>4,9/5</b><span>Rating pengguna</span></div>
            </div>
          </div>
          <div className="lp-phones">
            <PhoneFrame width={262}>
              <div style={{
                height: 500,
                background: 'linear-gradient(to bottom, var(--c-tint), var(--c-bg))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-display)',
                fontSize: 28,
                color: 'var(--c-primary)',
              }}>
                Salma &amp; Arif
              </div>
            </PhoneFrame>
            <div className="lp-card-float" style={{ top: 30, left: -6, animationDelay: '0s' }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'color-mix(in oklab,var(--c-ok) 14%,#fff)', color: 'var(--c-ok)', display: 'grid', placeItems: 'center' }}>
                <Icon name="check" size={18} />
              </div>
              <div style={{ whiteSpace: 'nowrap' }}>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>248 RSVP baru</div>
                <div style={{ fontSize: 11.5, color: 'var(--c-muted)' }}>Konfirmasi hari ini</div>
              </div>
            </div>
            <div className="lp-card-float" style={{ bottom: 40, right: -10, animationDelay: '1.4s' }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--c-accent-soft)', color: 'var(--c-accent)', display: 'grid', placeItems: 'center' }}>
                <Icon name="eye" size={18} />
              </div>
              <div style={{ whiteSpace: 'nowrap' }}>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>1.920 Kunjungan</div>
                <div style={{ fontSize: 11.5, color: 'var(--c-muted)' }}>+18% minggu ini</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* PRESS / TRUST */}
      <div className="lp-trust">
        <div className="container">
          <div className="lp-trust-label">Telah diulas oleh</div>
          <div className="lp-press-row">
            {PRESS.map((p) => (
              <span className="lp-press" key={p.alt} title={p.alt}>
                <img src={p.src} alt={p.alt} style={{ height: p.h }} />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* HOW IT WORKS */}
      <section className="lp-sec">
        <div className="container">
          <div className="lp-sec-head">
            <span className="eyebrow">Frictionless Creation</span>
            <h2 className="lp-sec-h">Tiga langkah, undangan siap dibagikan</h2>
            <p className="lp-sec-p">Kami merancang seluruh alur agar tanpa hambatan teknis — bahkan untuk yang pertama kali.</p>
          </div>
          <div className="lp-steps">
            {[
              { n: 1, t: 'Pilih Template', d: 'Telusuri 80+ desain elegan untuk setiap jenis acara, lalu pilih favoritmu.', i: 'grid' },
              { n: 2, t: 'Sesuaikan Langsung', d: 'Edit teks, foto, dan warna di editor langsung — perubahan tampil seketika.', i: 'sliders' },
              { n: 3, t: 'Bagikan & Kelola', d: 'Sebar tautan, pantau RSVP, dan kelola buku tamu dari satu dashboard.', i: 'share' },
            ].map((s) => (
              <div className="card lp-step" key={s.n}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
                  <div className="lp-step-n">{s.n}</div>
                  <div style={{ color: 'var(--c-accent)' }}><Icon name={s.i} size={24} /></div>
                </div>
                <h3 className="serif" style={{ fontSize: 26, color: 'var(--c-primary)', marginBottom: 8 }}>{s.t}</h3>
                <p style={{ fontSize: 14.5, color: 'var(--c-muted)', lineHeight: 1.6, margin: 0 }}>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SHOWCASE */}
      <section className="lp-sec" style={{ background: 'color-mix(in oklab,var(--c-tint) 40%,#fff)', paddingTop: 80, paddingBottom: 80 }}>
        <div className="container">
          <div className="lp-sec-head">
            <span className="eyebrow">Galeri Template</span>
            <h2 className="lp-sec-h">Temukan gaya untuk setiap momen</h2>
          </div>
          <div className="lp-filters">
            {CATS.map((c) => (
              <button key={c} className={'chip' + (cat === c ? ' active' : '')} onClick={() => filterTo(c)}>{c}</button>
            ))}
          </div>
          {loading ? (
            <div className="lp-masonry">
              {[260, 200, 240, 210, 250, 220].map((h, i) => (
                <div key={i} className="lp-tpl skel" style={{ height: h }} />
              ))}
            </div>
          ) : (
            <div className="lp-masonry">
              {shown.map((t, i) => (
                <div
                  className="lp-tpl"
                  key={t.name}
                  style={{ animationDelay: `${i * 50}ms` }}
                  onClick={() => navigate(user ? '/dashboard' : '/register')}
                >
                  <div className="ph" style={{ height: t.h }}>
                    <span className="ph-ico"><Icon name="heart" size={30} /></span>
                  </div>
                  <span className="lp-tpl-tag">{t.cat}</span>
                  {t.pop && (
                    <span className="lp-tpl-tag" style={{ left: 'auto', right: 12, background: 'var(--c-gold)', color: '#fff' }}>
                      ★ Populer
                    </span>
                  )}
                  <div className="lp-tpl-ov">
                    <div className="serif" style={{ color: '#fff', fontSize: 22, fontWeight: 600 }}>{t.name}</div>
                    <button className="btn btn-sm" style={{ background: '#fff', color: 'var(--c-primary)', marginTop: 10, alignSelf: 'flex-start' }}>
                      <Icon name="eye" size={15} /> Preview Live
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* PRICING */}
      <section className="lp-sec">
        <div className="container">
          <div className="lp-sec-head">
            <span className="eyebrow">Harga</span>
            <h2 className="lp-sec-h">Paket untuk setiap kebutuhan</h2>
            <p className="lp-sec-p">Mulai gratis, tingkatkan kapan saja. Tanpa biaya tersembunyi.</p>
          </div>
          <div className="lp-price">
            {plans.map((p) => (
              <div key={p.name} className={'card lp-pc' + (p.variant === 'feat' ? ' feat' : '')}>
                {p.pop && <div className="lp-tag-pop">Paling Populer</div>}
                <div style={{
                  fontWeight: 700, fontSize: 15, letterSpacing: '.04em', textTransform: 'uppercase',
                  opacity: p.variant === 'feat' ? .8 : 1,
                  color: p.variant === 'feat' ? '#fff' : 'var(--c-accent)',
                }}>
                  {p.name}
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 14 }}>
                  <span className="lp-pc-price">{p.price}</span>
                  <span style={{ fontSize: 14, opacity: .6 }}>{p.per}</span>
                </div>
                <p style={{ fontSize: 14, marginTop: 10, opacity: p.variant === 'feat' ? .85 : .65, lineHeight: 1.5 }}>{p.desc}</p>
                <ul className="lp-feat-list">
                  {p.feats.map((f) => (
                    <li key={f}>
                      <span className="lp-feat-ic"><Icon name="checkCircle" size={18} /></span>
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  className={'btn ' + (p.variant === 'feat' ? '' : p.variant === 'ink' ? 'btn-ink' : 'btn-outline')}
                  style={{
                    width: '100%',
                    ...(p.variant === 'feat' ? { background: '#fff', color: 'var(--c-primary)' } : {}),
                  }}
                  onClick={() => navigate(user ? '/dashboard' : '/register')}
                >
                  {p.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA BAND */}
      <section className="lp-band">
        <div className="lp-blob" style={{ width: 360, height: 360, background: 'var(--c-gold)', top: -120, left: '20%', opacity: .25 }} />
        <div className="container" style={{ position: 'relative' }}>
          <Icon name="flower" size={40} style={{ margin: '0 auto 20px', color: 'var(--c-gold)' }} />
          <h2 className="serif" style={{ fontSize: 'clamp(34px,4.5vw,56px)', fontWeight: 600, maxWidth: 680, margin: '0 auto 18px' }}>
            Momen indahmu layak diabadikan dengan indah.
          </h2>
          <p style={{ fontSize: 17, opacity: .85, maxWidth: 480, margin: '0 auto 32px' }}>
            Bergabung dengan ribuan pasangan yang mempercayakan momen mereka pada SIMPUL.
          </p>
          <button
            className="btn btn-lg"
            style={{ background: '#fff', color: 'var(--c-primary)' }}
            onClick={() => navigate(user ? '/dashboard' : '/register')}
          >
            Buat Undangan Gratis <Icon name="arrowRight" size={18} />
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="lp-foot">
        <div className="container">
          <div className="lp-foot-grid">
            <div>
              <Logo light mono />
              <p style={{ fontSize: 14, lineHeight: 1.6, marginTop: 16, maxWidth: 280 }}>
                Platform undangan digital & manajemen acara untuk setiap momen berharga.
              </p>
            </div>
            <div>
              <h5>Produk</h5>
              <a>Undangan Digital</a>
              <a>Template</a>
              <a>Buku Tamu &amp; RSVP</a>
              <a>Integrasi API</a>
            </div>
            <div>
              <h5>Perusahaan</h5>
              <a>Tentang Kami</a>
              <a>Karier</a>
              <a>Blog</a>
              <a>Kontak</a>
            </div>
            <div>
              <h5>Bantuan</h5>
              <a>Pusat Bantuan</a>
              <a>Syarat &amp; Ketentuan</a>
              <a>Kebijakan Privasi</a>
            </div>
          </div>
          <div style={{
            borderTop: '1px solid rgba(255,255,255,.12)', marginTop: 40, paddingTop: 24,
            display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, fontSize: 13,
          }}>
            <span>© 2026 SIMPUL — PT Simpul Momen Digital</span>
            <span>Dibuat dengan ❤ di Bandung</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
