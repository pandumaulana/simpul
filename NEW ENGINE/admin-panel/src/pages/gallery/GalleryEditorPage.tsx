import { useState, useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { articlesApi, mediaApi, type Media } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const storageUrl = import.meta.env.VITE_STORAGE_URL ?? '/storage'

interface GalleryItem { image: string; caption: string }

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

interface Props { galleryId?: number }

export function GalleryEditorPage({ galleryId }: Props) {
  const navigate  = useNavigate()
  const qc        = useQueryClient()
  const isEdit    = !!galleryId

  const [title, setTitle]   = useState('')
  const [slug, setSlug]     = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [status, setStatus] = useState('draft')
  const [items, setItems]   = useState<GalleryItem[]>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pickerOpen, setPickerOpen] = useState(false)
  const [mediaPage, setMediaPage]   = useState(1)

  const { data: existing } = useQuery({
    queryKey: ['gallery-post', galleryId],
    queryFn:  () => articlesApi.get(galleryId!),
    enabled:  isEdit,
  })

  useEffect(() => {
    if (existing) {
      setTitle(existing.title)
      setSlug(existing.slug)
      setExcerpt(existing.excerpt ?? '')
      setStatus(existing.status)
      try { setItems(JSON.parse(existing.content ?? '[]')) } catch { setItems([]) }
    }
  }, [existing])

  // Auto-slug
  useEffect(() => {
    if (!isEdit && title) {
      setSlug(title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').slice(0, 80))
    }
  }, [title, isEdit])

  const { data: mediaData } = useQuery({
    queryKey: ['media-picker', mediaPage],
    queryFn:  () => mediaApi.list({ page: mediaPage }),
    enabled:  pickerOpen,
  })

  const saveMutation = useMutation({
    mutationFn: (payload: any) =>
      isEdit ? articlesApi.update(galleryId!, payload) : articlesApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gallery'] })
      navigate({ to: '/gallery' })
    },
    onError: () => setErrors({ general: 'Gagal menyimpan' }),
  })

  const handleSave = (saveStatus = status) => {
    if (!title.trim()) { setErrors({ title: 'Judul wajib diisi' }); return }
    saveMutation.mutate({
      title: title.trim(),
      slug:  slug.trim() || undefined,
      excerpt: excerpt.trim() || undefined,
      content: JSON.stringify(items),
      type: 'gallery',
      status: saveStatus,
      image: items[0]?.image ?? null,
    })
  }

  const addFromMedia = (m: Media) => {
    const path = m.filepath
    if (!items.find((i) => i.image === path)) {
      setItems((prev) => [...prev, { image: path, caption: '' }])
    }
  }

  const removeItem = (idx: number) => setItems((prev) => prev.filter((_, i) => i !== idx))

  const moveItem = (idx: number, dir: -1 | 1) => {
    const next = idx + dir
    if (next < 0 || next >= items.length) return
    const arr = [...items]
    ;[arr[idx], arr[next]] = [arr[next], arr[idx]]
    setItems(arr)
  }

  const updateCaption = (idx: number, val: string) =>
    setItems((prev) => prev.map((item, i) => i === idx ? { ...item, caption: val } : item))

  const labelStyle: React.CSSProperties = { display: 'block', marginBottom: 4, fontSize: 13, fontWeight: 500, color: 'var(--sidebar-text-active)' }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title={isEdit ? 'Edit Galeri' : 'Galeri Baru'}
        subtitle="Kumpulan foto dengan caption"
      />

      <div style={{ padding: 24, maxWidth: 760 }}>
        {errors.general && (
          <div style={{ padding: '10px 14px', background: '#fee2e2', color: '#991b1b', borderRadius: 6, fontSize: 13, marginBottom: 16 }}>{errors.general}</div>
        )}

        {/* Title */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Judul Galeri *</label>
          <Input value={title} onChange={(e) => { setTitle(e.target.value); setErrors({}) }} placeholder="Judul galeri..." />
          {errors.title && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>{errors.title}</p>}
        </div>

        {/* Slug */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Slug</label>
          <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="url-galeri" />
        </div>

        {/* Excerpt */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Deskripsi</label>
          <textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={3} placeholder="Deskripsi galeri..."
            style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid var(--sidebar-border)', background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)', fontSize: 13, resize: 'vertical', boxSizing: 'border-box' }} />
        </div>

        {/* Photo items */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <label style={labelStyle}>Foto ({items.length})</label>
            <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>+ Tambah Foto</Button>
          </div>

          {items.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', border: '2px dashed var(--sidebar-border)', borderRadius: 8, color: 'var(--sidebar-text)', fontSize: 13 }}>
              Klik "+ Tambah Foto" untuk memilih dari media library
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {items.map((item, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 10, padding: 10, background: 'var(--topbar-bg)', border: '1px solid var(--sidebar-border)', borderRadius: 8, alignItems: 'flex-start' }}>
                  <img src={item.image.startsWith('http') ? item.image : `${storageUrl}/${item.image}`}
                    style={{ width: 80, height: 56, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                  <div style={{ flex: 1 }}>
                    <Input value={item.caption} onChange={(e) => updateCaption(idx, e.target.value)}
                      placeholder="Caption foto (opsional)" style={{ marginBottom: 6 }} />
                    <div style={{ fontSize: 11, color: 'var(--sidebar-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.image}</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <Button variant="outline" size="sm" onClick={() => moveItem(idx, -1)} disabled={idx === 0} style={{ padding: '2px 8px', fontSize: 12 }}>↑</Button>
                    <Button variant="outline" size="sm" onClick={() => moveItem(idx, 1)} disabled={idx === items.length - 1} style={{ padding: '2px 8px', fontSize: 12 }}>↓</Button>
                    <Button variant="destructive" size="sm" onClick={() => removeItem(idx)} style={{ padding: '2px 8px', fontSize: 12 }}>×</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <Button onClick={() => handleSave('publish')} disabled={saveMutation.isPending} style={{ background: '#e63946', border: 'none', color: '#fff' }}>
            {saveMutation.isPending ? 'Menyimpan...' : 'Publish'}
          </Button>
          <Button variant="outline" onClick={() => handleSave('draft')} disabled={saveMutation.isPending}>Simpan Draft</Button>
          <Button variant="outline" onClick={() => navigate({ to: '/gallery' })} disabled={saveMutation.isPending}>Batal</Button>
        </div>
      </div>

      {/* Media picker dialog */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent style={{ maxWidth: 720, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
          <DialogHeader><DialogTitle>Pilih Foto dari Media Library</DialogTitle></DialogHeader>
          <div style={{ overflowY: 'auto', flex: 1, paddingTop: 8 }}>
            {!mediaData ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat...</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 8 }}>
                {mediaData.data.map((m) => {
                  const already = items.some((i) => i.image === m.filepath)
                  return (
                    <div key={m.media_id} onClick={() => !already && addFromMedia(m)}
                      style={{ cursor: already ? 'default' : 'pointer', position: 'relative', borderRadius: 6, overflow: 'hidden', border: already ? '2px solid #e63946' : '2px solid transparent', aspectRatio: '1', background: 'var(--sidebar-label-bg)', transition: 'border-color 0.15s' }}>
                      <img src={mediaThumb(m)} style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                      {already && (
                        <div style={{ position: 'absolute', inset: 0, background: 'rgba(230,57,70,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ color: '#fff', fontSize: 20, fontWeight: 700 }}>✓</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
            {/* pagination */}
            {mediaData && mediaData.total > 20 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
                <Button variant="outline" size="sm" disabled={mediaPage === 1} onClick={() => setMediaPage((p) => p - 1)}>‹</Button>
                <span style={{ fontSize: 12, padding: '4px 8px', color: 'var(--sidebar-text)' }}>{mediaPage}</span>
                <Button variant="outline" size="sm" disabled={mediaPage * 20 >= mediaData.total} onClick={() => setMediaPage((p) => p + 1)}>›</Button>
              </div>
            )}
          </div>
          <div style={{ paddingTop: 12, borderTop: '1px solid var(--sidebar-border)', display: 'flex', justifyContent: 'flex-end' }}>
            <Button onClick={() => setPickerOpen(false)} style={{ background: '#e63946', border: 'none', color: '#fff' }}>Selesai ({items.length} foto)</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
