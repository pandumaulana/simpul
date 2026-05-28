import { useState, useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { articlesApi, mediaApi, type Media } from '@/api'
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

function extractVideoId(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  return yt ? yt[1] : null
}

interface Props { videoId?: number }

export function VideoEditorPage({ videoId }: Props) {
  const navigate  = useNavigate()
  const qc        = useQueryClient()
  const isEdit    = !!videoId

  const [title, setTitle]     = useState('')
  const [slug, setSlug]       = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [embedUrl, setEmbedUrl] = useState('')
  const [thumbnail, setThumbnail] = useState('')
  const [status, setStatus]   = useState('draft')
  const [errors, setErrors]   = useState<Record<string, string>>({})
  const [pickerOpen, setPickerOpen] = useState(false)
  const [mediaPage, setMediaPage]   = useState(1)

  const { data: existing } = useQuery({
    queryKey: ['video-post', videoId],
    queryFn:  () => articlesApi.get(videoId!),
    enabled:  isEdit,
  })

  useEffect(() => {
    if (existing) {
      setTitle(existing.title)
      setSlug(existing.slug)
      setExcerpt(existing.excerpt ?? '')
      setEmbedUrl(existing.content ?? '')
      setThumbnail(existing.image ?? '')
      setStatus(existing.status)
    }
  }, [existing])

  useEffect(() => {
    if (!isEdit && title) {
      setSlug(title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').slice(0, 80))
    }
  }, [title, isEdit])

  const { data: mediaData } = useQuery({
    queryKey: ['media-picker-video', mediaPage],
    queryFn:  () => mediaApi.list({ page: mediaPage }),
    enabled:  pickerOpen,
  })

  const saveMutation = useMutation({
    mutationFn: (payload: any) =>
      isEdit ? articlesApi.update(videoId!, payload) : articlesApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['videos'] })
      navigate({ to: '/videos' })
    },
    onError: () => setErrors({ general: 'Gagal menyimpan' }),
  })

  const handleSave = (saveStatus = status) => {
    if (!title.trim()) { setErrors({ title: 'Judul wajib diisi' }); return }
    if (!embedUrl.trim()) { setErrors({ embedUrl: 'URL video wajib diisi' }); return }
    saveMutation.mutate({
      title:   title.trim(),
      slug:    slug.trim() || undefined,
      excerpt: excerpt.trim() || undefined,
      content: embedUrl.trim(),
      type:    'video',
      status:  saveStatus,
      image:   thumbnail || null,
    })
  }

  const ytId = embedUrl ? extractVideoId(embedUrl) : null
  const ytPreviewThumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null

  const labelStyle: React.CSSProperties = { display: 'block', marginBottom: 4, fontSize: 13, fontWeight: 500, color: 'var(--sidebar-text-active)' }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title={isEdit ? 'Edit Video' : 'Video Baru'}
        subtitle="Embed video dari YouTube atau platform lain"
      />

      <div style={{ padding: 24, maxWidth: 760 }}>
        {errors.general && (
          <div style={{ padding: '10px 14px', background: '#fee2e2', color: '#991b1b', borderRadius: 6, fontSize: 13, marginBottom: 16 }}>{errors.general}</div>
        )}

        {/* Title */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Judul Video *</label>
          <Input value={title} onChange={(e) => { setTitle(e.target.value); setErrors({}) }} placeholder="Judul video..." />
          {errors.title && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>{errors.title}</p>}
        </div>

        {/* Slug */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Slug</label>
          <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="url-video" />
        </div>

        {/* Embed URL */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>URL Video * <span style={{ fontWeight: 400, color: 'var(--sidebar-text)' }}>(YouTube, Vimeo, dll.)</span></label>
          <Input value={embedUrl} onChange={(e) => { setEmbedUrl(e.target.value); setErrors({}) }} placeholder="https://www.youtube.com/watch?v=..." />
          {errors.embedUrl && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>{errors.embedUrl}</p>}
          {ytPreviewThumb && (
            <div style={{ marginTop: 10 }}>
              <img src={ytPreviewThumb} style={{ maxWidth: 320, borderRadius: 6, border: '1px solid var(--sidebar-border)' }} />
            </div>
          )}
        </div>

        {/* Excerpt */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Deskripsi</label>
          <textarea value={excerpt} onChange={(e) => setExcerpt(e.target.value)} rows={3} placeholder="Deskripsi video..."
            style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid var(--sidebar-border)', background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)', fontSize: 13, resize: 'vertical', boxSizing: 'border-box' }} />
        </div>

        {/* Thumbnail override */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Thumbnail Custom <span style={{ fontWeight: 400, color: 'var(--sidebar-text)' }}>(opsional, dari media library)</span></label>
          {thumbnail ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img src={thumbnail.startsWith('http') ? thumbnail : `${storageUrl}/${thumbnail}`}
                style={{ width: 120, height: 68, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--sidebar-border)' }}
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
              <div>
                <div style={{ fontSize: 11, color: 'var(--sidebar-text)', marginBottom: 6 }}>{thumbnail}</div>
                <Button variant="outline" size="sm" onClick={() => setThumbnail('')}>Hapus Thumbnail</Button>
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
          <Button variant="outline" onClick={() => navigate({ to: '/videos' })} disabled={saveMutation.isPending}>Batal</Button>
        </div>
      </div>

      {/* Thumbnail picker dialog */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent style={{ maxWidth: 720, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
          <DialogHeader><DialogTitle>Pilih Thumbnail dari Media Library</DialogTitle></DialogHeader>
          <div style={{ overflowY: 'auto', flex: 1, paddingTop: 8 }}>
            {!mediaData ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat...</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 8 }}>
                {mediaData.data.map((m) => (
                  <div key={m.media_id} onClick={() => { setThumbnail(m.filepath); setPickerOpen(false) }}
                    style={{ cursor: 'pointer', position: 'relative', borderRadius: 6, overflow: 'hidden', border: thumbnail === m.filepath ? '2px solid #e63946' : '2px solid transparent', aspectRatio: '1', background: 'var(--sidebar-label-bg)' }}>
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
