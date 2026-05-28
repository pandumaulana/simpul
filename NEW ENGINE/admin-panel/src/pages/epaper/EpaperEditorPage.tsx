import { useState, useEffect, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { articlesApi, mediaApi, type Media } from '@/api'
import { api } from '@/api/axios'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const storageUrl = import.meta.env.VITE_STORAGE_URL ?? '/storage'

function mediaThumb(m: Media): string {
  try {
    if (m.sizes) {
      const s = JSON.parse(m.sizes)
      if (s.thumb) return `${storageUrl}/${s.thumb}`
      if (s.original) return `${storageUrl}/${s.original}`
    }
  } catch {}
  return `${storageUrl}/${m.filepath}`
}

interface Props { epaperId?: number }

export function EpaperEditorPage({ epaperId }: Props) {
  const navigate    = useNavigate()
  const qc          = useQueryClient()
  const isEdit      = !!epaperId
  const pdfInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle]       = useState('')
  const [slug, setSlug]         = useState('')
  const [excerpt, setExcerpt]   = useState('')
  const [pdfPath, setPdfPath]   = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [status, setStatus]     = useState('draft')
  const [errors, setErrors]     = useState<Record<string, string>>({})
  const [pdfUploading, setPdfUploading] = useState(false)
  const [pickerOpen, setPickerOpen]     = useState(false)
  const [mediaPage, setMediaPage]       = useState(1)

  const { data: existing } = useQuery({
    queryKey: ['epaper-post', epaperId],
    queryFn:  () => articlesApi.get(epaperId!),
    enabled:  isEdit,
  })

  useEffect(() => {
    if (existing) {
      setTitle(existing.title)
      setSlug(existing.slug)
      setExcerpt(existing.excerpt ?? '')
      setPdfPath(existing.content ?? '')
      setCoverImage(existing.image ?? '')
      setStatus(existing.status)
    }
  }, [existing])

  useEffect(() => {
    if (!isEdit && title) {
      setSlug(title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').slice(0, 80))
    }
  }, [title, isEdit])

  const { data: mediaData } = useQuery({
    queryKey: ['media-picker-epaper', mediaPage],
    queryFn:  () => mediaApi.list({ page: mediaPage }),
    enabled:  pickerOpen,
  })

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') { setErrors({ pdf: 'Hanya file PDF yang diizinkan' }); return }
    if (file.size > 30 * 1024 * 1024) { setErrors({ pdf: 'Ukuran file maksimal 30MB' }); return }

    setPdfUploading(true)
    setErrors({})
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await api.post<{ path: string }>('/admin/content/upload-pdf', formData)
      setPdfPath(res.data.path)
    } catch {
      setErrors({ pdf: 'Gagal upload PDF' })
    } finally {
      setPdfUploading(false)
      if (pdfInputRef.current) pdfInputRef.current.value = ''
    }
  }

  const saveMutation = useMutation({
    mutationFn: (payload: any) =>
      isEdit ? articlesApi.update(epaperId!, payload) : articlesApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['epaper'] })
      navigate({ to: '/epaper' })
    },
    onError: () => setErrors({ general: 'Gagal menyimpan' }),
  })

  const handleSave = (saveStatus = status) => {
    if (!title.trim()) { setErrors({ title: 'Judul wajib diisi' }); return }
    saveMutation.mutate({
      title:   title.trim(),
      slug:    slug.trim() || undefined,
      excerpt: excerpt.trim() || undefined,
      content: pdfPath || null,
      type:    'epaper',
      status:  saveStatus,
      image:   coverImage || null,
    })
  }

  const labelStyle: React.CSSProperties = { display: 'block', marginBottom: 4, fontSize: 13, fontWeight: 500, color: 'var(--sidebar-text-active)' }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title={isEdit ? 'Edit E-paper' : 'E-paper Baru'}
        subtitle="Koran atau majalah digital dalam format PDF"
      />

      <div style={{ padding: 24, maxWidth: 760 }}>
        {errors.general && (
          <div style={{ padding: '10px 14px', background: '#fee2e2', color: '#991b1b', borderRadius: 6, fontSize: 13, marginBottom: 16 }}>{errors.general}</div>
        )}

        {/* Title */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Judul E-paper *</label>
          <Input value={title} onChange={(e) => { setTitle(e.target.value); setErrors({}) }} placeholder="Contoh: Hai Indonesia Edisi Mei 2026" />
          {errors.title && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>{errors.title}</p>}
        </div>

        {/* Slug */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Slug</label>
          <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="url-epaper" />
        </div>

        {/* Excerpt */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Deskripsi</label>
          <textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={2} placeholder="Deskripsi singkat edisi ini..."
            style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid var(--sidebar-border)', background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)', fontSize: 13, resize: 'vertical', boxSizing: 'border-box' }} />
        </div>

        {/* PDF Upload */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>File PDF</label>
          {pdfPath ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 6 }}>
              <span style={{ fontSize: 20 }}>📄</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: '#166534', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{pdfPath}</div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setPdfPath('')}>Ganti PDF</Button>
            </div>
          ) : (
            <div>
              <input ref={pdfInputRef} type="file" accept=".pdf,application/pdf" onChange={handlePdfUpload} style={{ display: 'none' }} />
              <Button variant="outline" onClick={() => pdfInputRef.current?.click()} disabled={pdfUploading}>
                {pdfUploading ? 'Mengupload...' : 'Upload PDF (maks. 30MB)'}
              </Button>
              {errors.pdf && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>{errors.pdf}</p>}
            </div>
          )}
        </div>

        {/* Cover image */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Cover Image <span style={{ fontWeight: 400, color: 'var(--sidebar-text)' }}>(opsional)</span></label>
          {coverImage ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src={coverImage.startsWith('http') ? coverImage : `${storageUrl}/${coverImage}`}
                style={{ width: 60, height: 80, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--sidebar-border)' }}
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
              <div>
                <div style={{ fontSize: 11, color: 'var(--sidebar-text)', marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 300, whiteSpace: 'nowrap' }}>{coverImage}</div>
                <Button variant="outline" size="sm" onClick={() => setCoverImage('')}>Hapus Cover</Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>Pilih dari Media Library</Button>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <Button onClick={() => handleSave('publish')} disabled={saveMutation.isPending} style={{ background: '#e63946', border: 'none', color: '#fff' }}>
            {saveMutation.isPending ? 'Menyimpan...' : 'Publish'}
          </Button>
          <Button variant="outline" onClick={() => handleSave('draft')} disabled={saveMutation.isPending}>Simpan Draft</Button>
          <Button variant="outline" onClick={() => navigate({ to: '/epaper' })} disabled={saveMutation.isPending}>Batal</Button>
        </div>
      </div>

      {/* Cover picker dialog */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent style={{ maxWidth: 720, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
          <DialogHeader><DialogTitle>Pilih Cover dari Media Library</DialogTitle></DialogHeader>
          <div style={{ overflowY: 'auto', flex: 1, paddingTop: 8 }}>
            {!mediaData ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat...</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 8 }}>
                {mediaData.data.map((m) => (
                  <div key={m.media_id} onClick={() => { setCoverImage(m.filepath); setPickerOpen(false) }}
                    style={{ cursor: 'pointer', position: 'relative', borderRadius: 6, overflow: 'hidden', border: coverImage === m.filepath ? '2px solid #e63946' : '2px solid transparent', aspectRatio: '1', background: 'var(--sidebar-label-bg)' }}>
                    <img src={mediaThumb(m)} style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                  </div>
                ))}
              </div>
            )}
            {mediaData && mediaData.total > 20 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
                <Button variant="outline" size="sm" disabled={mediaPage === 1} onClick={() => setMediaPage((p) => p - 1)}>‹</Button>
                <span style={{ fontSize: 12, padding: '4px 8px', color: 'var(--sidebar-text)' }}>{mediaPage}</span>
                <Button variant="outline" size="sm" disabled={mediaPage * 20 >= mediaData.total} onClick={() => setMediaPage((p) => p + 1)}>›</Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
