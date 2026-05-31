import { useState, useEffect, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adsApi, sitesApi, POSITIONS } from '@/api'
import { useAuthStore } from '@/stores/authStore'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const storageUrl = import.meta.env.VITE_STORAGE_URL ?? '/storage'

interface Props {
  adsId?: number
}

export function AdsFormPage({ adsId }: Props) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const isEdit = !!adsId
  const fileInputRef = useRef<HTMLInputElement>(null)
  const user = useAuthStore((s) => s.user)
  const isSuperadmin = user?.role === 'superadmin'

  const { data: sites = [] } = useQuery({
    queryKey: ['sites'],
    queryFn: sitesApi.list,
    enabled: isSuperadmin,
  })

  const [siteId, setSiteId]         = useState<number>(0)
  const [title, setTitle]           = useState('')
  const [position, setPosition]     = useState('header_banner')
  const [type, setType]             = useState<'image' | 'script'>('image')
  const [imageFile, setImageFile]   = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageUrl, setImageUrl]     = useState('')
  const [link, setLink]             = useState('')
  const [script, setScript]         = useState('')
  const [startDate, setStartDate]   = useState('')
  const [endDate, setEndDate]       = useState('')
  const [status, setStatus]         = useState<'active' | 'inactive'>('active')
  const [errors, setErrors]         = useState<Record<string, string>>({})

  const { data: existing } = useQuery({
    queryKey: ['ad', adsId],
    queryFn: () => adsApi.get(adsId!),
    enabled: isEdit,
  })

  useEffect(() => {
    if (isSuperadmin && sites.length > 0 && !isEdit && siteId === 0) {
      setSiteId(sites[0].site_id)
    }
  }, [sites, isSuperadmin, isEdit, siteId])

  useEffect(() => {
    if (existing) {
      setSiteId(existing.site_id)
      setTitle(existing.title)
      setPosition(existing.position)
      setType(existing.type)
      setLink(existing.link ?? '')
      setScript(existing.script ?? '')
      setStartDate(existing.start_date ?? '')
      setEndDate(existing.end_date ?? '')
      setStatus(existing.status)
      if (existing.image) {
        const url = existing.image.startsWith('http')
          ? existing.image
          : `${storageUrl}/${existing.image}`
        setImagePreview(url)
        if (existing.image.startsWith('http')) {
          setImageUrl(existing.image)
        }
      }
    }
  }, [existing])

  const saveMutation = useMutation({
    mutationFn: (fd: FormData) =>
      isEdit ? adsApi.update(adsId!, fd) : adsApi.create(fd),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ads'] })
      navigate({ to: '/iklan' })
    },
    onError: () => {
      setErrors({ general: 'Gagal menyimpan iklan' })
    },
  })

  const validate = () => {
    const e: Record<string, string> = {}
    if (isSuperadmin && !siteId) e.siteId = 'Pilih situs terlebih dahulu'
    if (!title.trim()) e.title = 'Judul wajib diisi'
    if (type === 'image' && !imageFile && !imageUrl && !imagePreview) {
      e.image = 'Gambar atau URL gambar wajib diisi'
    }
    if (type === 'script' && !script.trim()) {
      e.script = 'Script wajib diisi'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return

    const fd = new FormData()
    if (isSuperadmin && siteId) fd.append('site_id', String(siteId))
    fd.append('title', title.trim())
    fd.append('position', position)
    fd.append('type', type)
    fd.append('link', link.trim())
    fd.append('script', script.trim())
    fd.append('start_date', startDate)
    fd.append('end_date', endDate)
    fd.append('status', status)

    if (imageFile) {
      fd.append('image', imageFile)
    } else if (imageUrl) {
      fd.append('image_url', imageUrl.trim())
    }

    saveMutation.mutate(fd)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setImageUrl('')
    const reader = new FileReader()
    reader.onload = (ev) => setImagePreview(ev.target?.result as string)
    reader.readAsDataURL(file)
  }

  const handleUrlChange = (val: string) => {
    setImageUrl(val)
    setImageFile(null)
    setImagePreview(val || null)
  }

  const removeImage = () => {
    setImageFile(null)
    setImageUrl('')
    setImagePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const fieldStyle: React.CSSProperties = { marginBottom: 16 }
  const labelStyle: React.CSSProperties = {
    display: 'block', marginBottom: 4, fontSize: 13,
    fontWeight: 500, color: 'var(--sidebar-text-active)',
  }
  const errorStyle: React.CSSProperties = { fontSize: 11, color: '#dc2626', marginTop: 4 }
  const selectStyle: React.CSSProperties = {
    width: '100%', padding: '8px 10px', borderRadius: 6,
    border: '1px solid var(--sidebar-border)',
    background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)', fontSize: 13,
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title={isEdit ? 'Edit Iklan' : 'Tambah Iklan Baru'}
        subtitle="Konfigurasi slot iklan"
      />

      <div style={{ padding: 24, maxWidth: 600 }}>
        {errors.general && (
          <div style={{ padding: '10px 14px', background: '#fee2e2', color: '#991b1b', borderRadius: 6, fontSize: 13, marginBottom: 16 }}>
            {errors.general}
          </div>
        )}

        {/* Site selector — superadmin only */}
        {isSuperadmin && (
          <div style={fieldStyle}>
            <label style={labelStyle}>Untuk Situs *</label>
            <select
              value={siteId}
              onChange={(e) => setSiteId(Number(e.target.value))}
              style={selectStyle}
            >
              <option value={0} disabled>-- Pilih situs --</option>
              {sites.map((s) => (
                <option key={s.site_id} value={s.site_id}>
                  {s.site_name} ({s.site_domain})
                </option>
              ))}
            </select>
            {errors.siteId && <p style={errorStyle}>{errors.siteId}</p>}
          </div>
        )}

        {/* Title */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Judul Iklan *</label>
          <Input
            value={title}
            onChange={(e) => { setTitle(e.target.value); setErrors((p) => ({ ...p, title: '' })) }}
            placeholder="Contoh: Banner Header Mei 2026"
          />
          {errors.title && <p style={errorStyle}>{errors.title}</p>}
        </div>

        {/* Position */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Posisi</label>
          <select value={position} onChange={(e) => setPosition(e.target.value)} style={selectStyle}>
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
        </div>

        {/* Type */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Tipe Iklan</label>
          <div style={{ display: 'flex', gap: 16 }}>
            {(['image', 'script'] as const).map((t) => (
              <label key={t} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13, color: 'var(--sidebar-text-active)' }}>
                <input type="radio" checked={type === t} onChange={() => setType(t)} />
                {t === 'image' ? 'Gambar + Link' : 'Custom HTML / Script'}
              </label>
            ))}
          </div>
        </div>

        {/* Image section */}
        {type === 'image' && (
          <div style={fieldStyle}>
            <label style={labelStyle}>Gambar *</label>

            {/* Preview */}
            {imagePreview && (
              <div style={{ marginBottom: 8, position: 'relative', display: 'inline-block' }}>
                <img
                  src={imagePreview}
                  style={{ maxWidth: '100%', maxHeight: 160, borderRadius: 6, display: 'block' }}
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                />
                <button
                  onClick={removeImage}
                  style={{
                    position: 'absolute', top: -8, right: -8, width: 22, height: 22,
                    borderRadius: '50%', background: '#e63946', border: 'none',
                    color: '#fff', fontSize: 12, cursor: 'pointer', lineHeight: '22px', textAlign: 'center',
                  }}
                >
                  ×
                </button>
              </div>
            )}

            {/* Upload button */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                📁 Upload Gambar
              </Button>
              <span style={{ fontSize: 12, color: 'var(--sidebar-text)' }}>
                {imageFile ? imageFile.name : 'JPG, PNG, WebP, GIF · maks 5 MB'}
              </span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              style={{ display: 'none' }}
            />

            {/* Or URL */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <div style={{ flex: 1, height: 1, background: 'var(--sidebar-border)' }} />
              <span style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>atau</span>
              <div style={{ flex: 1, height: 1, background: 'var(--sidebar-border)' }} />
            </div>
            <Input
              value={imageUrl}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="https://example.com/banner.jpg"
            />
            {errors.image && <p style={errorStyle}>{errors.image}</p>}

            {/* Link */}
            <div style={{ marginTop: 12 }}>
              <label style={labelStyle}>URL Tujuan (klik iklan)</label>
              <Input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://advertiser.com/landing-page"
              />
            </div>
          </div>
        )}

        {/* Script section */}
        {type === 'script' && (
          <div style={fieldStyle}>
            <label style={labelStyle}>HTML / Script *</label>
            <textarea
              value={script}
              onChange={(e) => { setScript(e.target.value); setErrors((p) => ({ ...p, script: '' })) }}
              placeholder={'<script async src="https://pagead2.googlesyndication.com/...">\n</script>\n<ins class="adsbygoogle" ...>'}
              rows={8}
              style={{
                width: '100%', padding: '8px 10px', borderRadius: 6,
                border: '1px solid var(--sidebar-border)',
                background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)',
                fontSize: 12, fontFamily: 'monospace', resize: 'vertical',
                boxSizing: 'border-box',
              }}
            />
            {errors.script && <p style={errorStyle}>{errors.script}</p>}
          </div>
        )}

        {/* Schedule */}
        <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
          <div style={{ flex: 1 }}>
            <label style={labelStyle}>Tanggal Mulai</label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div style={{ flex: 1 }}>
            <label style={labelStyle}>Tanggal Berakhir</label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>

        {/* Status */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Status</label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
            <input
              type="checkbox"
              checked={status === 'active'}
              onChange={(e) => setStatus(e.target.checked ? 'active' : 'inactive')}
              style={{ width: 14, height: 14 }}
            />
            <span style={{ color: 'var(--sidebar-text-active)' }}>Iklan aktif (langsung tayang)</span>
          </label>
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <Button
            onClick={handleSubmit}
            disabled={saveMutation.isPending}
            style={{ background: '#e63946', border: 'none', color: '#fff' }}
          >
            {saveMutation.isPending ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Iklan'}
          </Button>
          <Button variant="outline" onClick={() => navigate({ to: '/iklan' })} disabled={saveMutation.isPending}>
            Batal
          </Button>
        </div>
      </div>
    </div>
  )
}
