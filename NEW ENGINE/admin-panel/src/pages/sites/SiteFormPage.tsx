import { useState, useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { sitesApi, type SitePayload } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface Props {
  siteId?: number
}

const storageUrl = (path: string | null | undefined) => {
  if (!path) return null
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  const base = import.meta.env.VITE_STORAGE_URL ?? '/storage'
  return `${base}/${path}`
}

function Field({ label, id, children }: { label: string; id?: string; children: React.ReactNode }) {
  return (
    <div>
      <Label htmlFor={id} style={{ display: 'block', marginBottom: 4, fontSize: 13 }}>{label}</Label>
      {children}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        background: 'var(--topbar-bg)',
        border: '1px solid var(--sidebar-border)',
        borderRadius: 8,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <h3 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--sidebar-text)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {title}
      </h3>
      {children}
    </div>
  )
}

export function SiteFormPage({ siteId }: Props) {
  const isEdit = siteId !== undefined
  const qc = useQueryClient()
  const navigate = useNavigate()

  const logoRef = useRef<HTMLInputElement>(null)
  const faviconRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState<Partial<SitePayload>>({
    site_name: '',
    site_domain: '',
    site_title: '',
    site_tagline: '',
    site_desc: '',
    site_keyword: '',
    site_logo: null,
    site_favicon: null,
    site_color: '#e63946',
    site_company: '',
    site_address: '',
    site_workshop: '',
    site_email: '',
    site_phone: '',
    site_social: { twitter: '', instagram: '', facebook: '', youtube: '', tiktok: '' },
    site_ga_id: '',
    site_adsense_id: '',
    donation_enabled: false,
    site_status: 'active',
  })
  const [logoUploading, setLogoUploading] = useState(false)
  const [faviconUploading, setFaviconUploading] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const { data: siteData, isLoading: isLoadingSite } = useQuery({
    queryKey: ['site', siteId],
    queryFn: () => sitesApi.get(siteId!),
    enabled: isEdit,
  })

  useEffect(() => {
    if (siteData) {
      setForm({
        site_name:     siteData.site_name,
        site_domain:   siteData.site_domain,
        site_title:    siteData.site_title,
        site_tagline:  siteData.site_tagline ?? '',
        site_desc:     siteData.site_desc ?? '',
        site_keyword:  siteData.site_keyword ?? '',
        site_logo:     siteData.site_logo,
        site_favicon:  siteData.site_favicon,
        site_color:    siteData.site_color,
        site_company:  siteData.site_company ?? '',
        site_address:  siteData.site_address ?? '',
        site_workshop: siteData.site_workshop ?? '',
        site_email:    siteData.site_email ?? '',
        site_phone:    siteData.site_phone ?? '',
        site_social:   siteData.site_social ?? { twitter: '', instagram: '', facebook: '', youtube: '', tiktok: '' },
        site_ga_id:       siteData.site_ga_id ?? '',
        site_adsense_id:  siteData.site_adsense_id ?? '',
        donation_enabled: !!siteData.donation_enabled,
        site_status:      siteData.site_status,
      })
    }
  }, [siteData])

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = { ...form }
      if (isEdit) return sitesApi.update(siteId!, payload)
      return sitesApi.create(payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sites'] })
      navigate({ to: '/sites' })
    },
    onError: () => setSaveError('Gagal menyimpan, coba lagi'),
  })

  const set = (key: keyof SitePayload, value: unknown) =>
    setForm((p) => ({ ...p, [key]: value }))

  const setSocial = (key: string, value: string) =>
    setForm((p) => ({ ...p, site_social: { ...(p.site_social ?? {}), [key]: value } }))

  const uploadImage = async (file: File, field: 'site_logo' | 'site_favicon') => {
    const setUploading = field === 'site_logo' ? setLogoUploading : setFaviconUploading
    setUploading(true)
    try {
      const path = await sitesApi.uploadLogo(file)
      set(field, path)
    } catch {
      setSaveError('Upload gambar gagal')
    } finally {
      setUploading(false)
    }
  }

  if (isEdit && isLoadingSite) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--sidebar-text)' }}>Memuat...</p>
      </div>
    )
  }

  const social = form.site_social ?? {}

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title={isEdit ? 'Edit Site' : 'Tambah Site Baru'}
        subtitle={isEdit ? `${form.site_name} — ${form.site_domain}` : 'Daftarkan site baru ke jaringan'}
      />

      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 760 }}>

        <Section title="Informasi Dasar">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="Nama Site *" id="site_name">
              <Input id="site_name" value={form.site_name ?? ''} onChange={(e) => set('site_name', e.target.value)} placeholder="Hai Indonesia" />
            </Field>
            <Field label="Domain *" id="site_domain">
              <Input id="site_domain" value={form.site_domain ?? ''} onChange={(e) => set('site_domain', e.target.value)} placeholder="haiindonesia.com" />
            </Field>
          </div>
          <Field label="Judul Site (SEO)" id="site_title">
            <Input id="site_title" value={form.site_title ?? ''} onChange={(e) => set('site_title', e.target.value)} placeholder="Hai Indonesia — Portal Berita Terkini" />
          </Field>
          <Field label="Tagline" id="site_tagline">
            <Input id="site_tagline" value={form.site_tagline ?? ''} onChange={(e) => set('site_tagline', e.target.value)} placeholder="Berita terpercaya dari seluruh Indonesia" />
          </Field>
          <Field label="Deskripsi Site (SEO)" id="site_desc">
            <textarea
              id="site_desc"
              value={form.site_desc ?? ''}
              onChange={(e) => set('site_desc', e.target.value)}
              rows={3}
              placeholder="Deskripsi singkat untuk mesin pencari..."
              style={{
                width: '100%',
                borderRadius: 6,
                border: '1px solid var(--sidebar-border)',
                padding: '8px 10px',
                fontSize: 13,
                background: 'var(--topbar-bg)',
                color: 'var(--sidebar-text-active)',
                resize: 'vertical',
                boxSizing: 'border-box',
              }}
            />
          </Field>
          <Field label="Kata Kunci (SEO)" id="site_keyword">
            <Input id="site_keyword" value={form.site_keyword ?? ''} onChange={(e) => set('site_keyword', e.target.value)} placeholder="berita, indonesia, terkini" />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 14, alignItems: 'end' }}>
            <Field label="Status" id="site_status">
              <select
                id="site_status"
                value={form.site_status ?? 'active'}
                onChange={(e) => set('site_status', e.target.value)}
                style={{
                  width: '100%',
                  borderRadius: 6,
                  border: '1px solid var(--sidebar-border)',
                  padding: '8px 10px',
                  fontSize: 13,
                  background: 'var(--topbar-bg)',
                  color: 'var(--sidebar-text-active)',
                }}
              >
                <option value="active">Aktif</option>
                <option value="maintenance">Maintenance</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </Field>
            <Field label="Warna Utama">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="color"
                  value={form.site_color ?? '#000000'}
                  onChange={(e) => set('site_color', e.target.value)}
                  style={{ width: 40, height: 36, border: '1px solid var(--sidebar-border)', borderRadius: 6, cursor: 'pointer', padding: 2 }}
                />
                <Input
                  value={form.site_color ?? ''}
                  onChange={(e) => set('site_color', e.target.value)}
                  placeholder="#e63946"
                  style={{ width: 100 }}
                />
              </div>
            </Field>
          </div>
        </Section>

        <Section title="Logo & Favicon">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            {/* Logo */}
            <div>
              <Label style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>Logo</Label>
              <div
                style={{
                  border: '1px dashed var(--sidebar-border)',
                  borderRadius: 8,
                  padding: 12,
                  textAlign: 'center',
                  marginBottom: 8,
                  background: 'var(--sidebar-label-bg)',
                  minHeight: 80,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {storageUrl(form.site_logo) ? (
                  <img src={storageUrl(form.site_logo)!} alt="logo" style={{ maxHeight: 60, maxWidth: '100%', objectFit: 'contain' }} />
                ) : (
                  <span style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>Belum ada logo</span>
                )}
              </div>
              <input ref={logoRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], 'site_logo')} />
              <Button variant="outline" size="sm" onClick={() => logoRef.current?.click()} disabled={logoUploading} style={{ width: '100%', fontSize: 12 }}>
                {logoUploading ? 'Mengupload...' : '↑ Upload Logo'}
              </Button>
              {form.site_logo && (
                <button onClick={() => set('site_logo', null)} style={{ marginTop: 4, width: '100%', fontSize: 11, color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer' }}>
                  Hapus logo
                </button>
              )}
            </div>

            {/* Favicon */}
            <div>
              <Label style={{ display: 'block', marginBottom: 8, fontSize: 13 }}>Favicon</Label>
              <div
                style={{
                  border: '1px dashed var(--sidebar-border)',
                  borderRadius: 8,
                  padding: 12,
                  textAlign: 'center',
                  marginBottom: 8,
                  background: 'var(--sidebar-label-bg)',
                  minHeight: 80,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {storageUrl(form.site_favicon) ? (
                  <img src={storageUrl(form.site_favicon)!} alt="favicon" style={{ maxHeight: 48, maxWidth: 48, objectFit: 'contain' }} />
                ) : (
                  <span style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>Belum ada favicon</span>
                )}
              </div>
              <input ref={faviconRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0], 'site_favicon')} />
              <Button variant="outline" size="sm" onClick={() => faviconRef.current?.click()} disabled={faviconUploading} style={{ width: '100%', fontSize: 12 }}>
                {faviconUploading ? 'Mengupload...' : '↑ Upload Favicon'}
              </Button>
              {form.site_favicon && (
                <button onClick={() => set('site_favicon', null)} style={{ marginTop: 4, width: '100%', fontSize: 11, color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer' }}>
                  Hapus favicon
                </button>
              )}
            </div>
          </div>
        </Section>

        <Section title="Kontak & Alamat">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <Field label="Nama Perusahaan" id="site_company">
              <Input id="site_company" value={form.site_company ?? ''} onChange={(e) => set('site_company', e.target.value)} placeholder="PT. Media Indonesia" />
            </Field>
            <Field label="Email" id="site_email">
              <Input id="site_email" type="email" value={form.site_email ?? ''} onChange={(e) => set('site_email', e.target.value)} placeholder="redaksi@haiindonesia.com" />
            </Field>
            <Field label="Telepon" id="site_phone">
              <Input id="site_phone" value={form.site_phone ?? ''} onChange={(e) => set('site_phone', e.target.value)} placeholder="+62 21 1234567" />
            </Field>
          </div>
          <Field label="Alamat Kantor" id="site_address">
            <textarea
              id="site_address"
              value={form.site_address ?? ''}
              onChange={(e) => set('site_address', e.target.value)}
              rows={2}
              placeholder="Jl. Sudirman No. 1, Jakarta..."
              style={{
                width: '100%',
                borderRadius: 6,
                border: '1px solid var(--sidebar-border)',
                padding: '8px 10px',
                fontSize: 13,
                background: 'var(--topbar-bg)',
                color: 'var(--sidebar-text-active)',
                resize: 'vertical',
                boxSizing: 'border-box',
              }}
            />
          </Field>
          <Field label="Alamat Workshop/Redaksi" id="site_workshop">
            <textarea
              id="site_workshop"
              value={form.site_workshop ?? ''}
              onChange={(e) => set('site_workshop', e.target.value)}
              rows={2}
              placeholder="Alamat ruang redaksi..."
              style={{
                width: '100%',
                borderRadius: 6,
                border: '1px solid var(--sidebar-border)',
                padding: '8px 10px',
                fontSize: 13,
                background: 'var(--topbar-bg)',
                color: 'var(--sidebar-text-active)',
                resize: 'vertical',
                boxSizing: 'border-box',
              }}
            />
          </Field>
        </Section>

        <Section title="Media Sosial">
          {[
            { key: 'twitter',   label: 'Twitter / X', placeholder: 'https://twitter.com/haiindonesia' },
            { key: 'instagram', label: 'Instagram',   placeholder: 'https://instagram.com/haiindonesia' },
            { key: 'facebook',  label: 'Facebook',    placeholder: 'https://facebook.com/haiindonesia' },
            { key: 'youtube',   label: 'YouTube',     placeholder: 'https://youtube.com/@haiindonesia' },
            { key: 'tiktok',    label: 'TikTok',      placeholder: 'https://tiktok.com/@haiindonesia' },
          ].map(({ key, label, placeholder }) => (
            <Field key={key} label={label} id={`social_${key}`}>
              <Input
                id={`social_${key}`}
                value={(social as Record<string, string>)[key] ?? ''}
                onChange={(e) => setSocial(key, e.target.value)}
                placeholder={placeholder}
              />
            </Field>
          ))}
        </Section>

        <Section title="Analytics & Monetisasi">
          <Field label="Google Analytics ID" id="site_ga_id">
            <Input id="site_ga_id" value={form.site_ga_id ?? ''} onChange={(e) => set('site_ga_id', e.target.value)} placeholder="G-XXXXXXXXXX" />
          </Field>
          <Field label="Google AdSense ID" id="site_adsense_id">
            <Input id="site_adsense_id" value={form.site_adsense_id ?? ''} onChange={(e) => set('site_adsense_id', e.target.value)} placeholder="ca-pub-XXXXXXXXXXXXXXXXX" />
          </Field>
        </Section>

        <Section title="Fitur">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0' }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--sidebar-text-active)' }}>Fitur Donasi "Dukung Kami"</div>
              <div style={{ fontSize: 12, color: 'var(--sidebar-text)', marginTop: 2 }}>
                Tampilkan tombol donasi di halaman artikel website ini
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={!!form.donation_enabled}
              onClick={() => set('donation_enabled', !form.donation_enabled)}
              style={{
                position: 'relative',
                width: 44,
                height: 24,
                borderRadius: 12,
                border: 'none',
                cursor: 'pointer',
                background: form.donation_enabled ? '#22c55e' : 'var(--sidebar-border)',
                transition: 'background 0.2s',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: 3,
                  left: form.donation_enabled ? 23 : 3,
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: '#fff',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
                  transition: 'left 0.2s',
                  display: 'block',
                }}
              />
            </button>
          </div>
        </Section>

        {saveError && (
          <p style={{ color: '#dc2626', fontSize: 13, margin: 0 }}>{saveError}</p>
        )}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Button variant="outline" onClick={() => navigate({ to: '/sites' })}>Batal</Button>
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
            style={{ background: '#e63946', border: 'none', color: '#fff' }}
          >
            {saveMutation.isPending ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Site'}
          </Button>
        </div>
      </div>
    </div>
  )
}
