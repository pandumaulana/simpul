import { useState, useEffect, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as tus from 'tus-js-client'
import { articlesApi, mediaApi, bunnyVideoApi, type Media } from '@/api'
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

function extractYoutubeId(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/)
  return yt ? yt[1] : null
}

// If user pastes an <iframe> embed code, extract the src URL
function normalizeEmbedInput(input: string): string {
  const srcMatch = input.match(/src=["']([^"']+)["']/)
  return srcMatch ? srcMatch[1] : input
}

function isBunnyEmbed(url: string): boolean {
  return url.includes('iframe.mediadelivery.net/embed/')
}

type VideoMode = 'upload' | 'embed'

interface Props { videoId?: number }

export function VideoEditorPage({ videoId }: Props) {
  const navigate  = useNavigate()
  const qc        = useQueryClient()
  const isEdit    = !!videoId

  const [mode, setMode]           = useState<VideoMode>('upload')
  const [title, setTitle]         = useState('')
  const [slug, setSlug]           = useState('')
  const [excerpt, setExcerpt]     = useState('')
  const [embedUrl, setEmbedUrl]   = useState('')
  const [thumbnail, setThumbnail] = useState('')
  const [status, setStatus]       = useState('draft')
  const [errors, setErrors]       = useState<Record<string, string>>({})
  const [pickerOpen, setPickerOpen] = useState(false)
  const [mediaPage, setMediaPage]   = useState(1)

  // Upload state
  const [uploadFile, setUploadFile]         = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadState, setUploadState]       = useState<'idle' | 'uploading' | 'done' | 'error'>('idle')
  const [uploadError, setUploadError]       = useState('')
  const uploadRef = useRef<tus.Upload | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
      // Detect mode from saved content
      if (existing.content && isBunnyEmbed(existing.content)) {
        setMode('upload')
        setUploadState('done')
      } else {
        setMode('embed')
      }
    }
  }, [existing])

  useEffect(() => {
    if (!isEdit && title) {
      setSlug(title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').slice(0, 80))
    }
  }, [title, isEdit])

  const { data: mediaData } = useQuery({
    queryKey: ['media-picker-video', mediaPage],
    queryFn:  () => mediaApi.list(mediaPage),
    enabled:  pickerOpen,
  })

  const saveMutation = useMutation({
    mutationFn: (payload: any) =>
      isEdit ? articlesApi.update(videoId!, payload) : articlesApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['videos'] })
      navigate({ to: '/videos' })
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error ?? err?.response?.data?.message ?? null
      setErrors({ general: msg ? `Gagal menyimpan: ${msg}` : 'Gagal menyimpan. Coba lagi atau periksa konsol browser.' })
    },
  })

  const handleSave = (saveStatus = status) => {
    if (!title.trim()) { setErrors({ title: 'Judul wajib diisi' }); return }
    if (mode === 'embed' && !embedUrl.trim()) { setErrors({ embedUrl: 'URL video wajib diisi' }); return }
    if (mode === 'upload' && !embedUrl && uploadState !== 'done') {
      setErrors({ upload: 'Upload video terlebih dahulu' }); return
    }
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

  const startUpload = async () => {
    if (!uploadFile || !title.trim()) {
      if (!title.trim()) setErrors({ title: 'Isi judul dulu sebelum upload' })
      return
    }
    setErrors({})
    setUploadState('uploading')
    setUploadProgress(0)
    setUploadError('')

    try {
      const creds = await bunnyVideoApi.createVideo(title.trim())

      const upload = new tus.Upload(uploadFile, {
        endpoint: creds.tus_endpoint,
        retryDelays: [0, 3000, 5000, 10000, 20000],
        headers: {
          AuthorizationSignature: creds.authorization_signature,
          AuthorizationExpire:    String(creds.authorization_expire),
          VideoId:                creds.guid,
          LibraryId:              String(creds.library_id),
        },
        metadata: {
          filetype: uploadFile.type,
          title:    title.trim(),
        },
        onProgress(bytesUploaded, bytesTotal) {
          setUploadProgress(Math.round((bytesUploaded / bytesTotal) * 100))
        },
        onSuccess() {
          setEmbedUrl(creds.embed_url)
          setUploadState('done')
          setUploadProgress(100)
        },
        onError(err) {
          setUploadState('error')
          setUploadError(err.message ?? 'Upload gagal')
        },
      })

      uploadRef.current = upload
      upload.start()
    } catch (err: any) {
      const code = err?.response?.data?.error
      const friendlyMsg: Record<string, string> = {
        bunny_not_configured: 'Bunny Stream belum dikonfigurasi di server. Isi BUNNY_STREAM_API_KEY dan BUNNY_STREAM_LIBRARY_ID di file .env, lalu restart server.',
        bunny_create_failed:  'Gagal membuat video di Bunny Stream. Periksa API Key Anda.',
        no_guid_returned:     'Respons tidak valid dari Bunny Stream.',
        forbidden:            'Akses ditolak.',
      }
      setUploadState('error')
      setUploadError(friendlyMsg[code] ?? err?.message ?? 'Gagal menghubungi Bunny Stream.')
    }
  }

  const cancelUpload = () => {
    uploadRef.current?.abort()
    setUploadState('idle')
    setUploadProgress(0)
    setUploadFile(null)
    setEmbedUrl('')
  }

  const ytId = mode === 'embed' && embedUrl ? extractYoutubeId(embedUrl) : null
  const ytPreviewThumb = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null

  const labelStyle: React.CSSProperties = {
    display: 'block', marginBottom: 4, fontSize: 13,
    fontWeight: 500, color: 'var(--sidebar-text-active)',
  }
  const tabActive: React.CSSProperties = {
    padding: '7px 16px', borderRadius: 6, border: 'none', cursor: 'pointer',
    fontSize: 13, fontWeight: 700, background: '#e63946', color: '#fff',
  }
  const tabInactive: React.CSSProperties = {
    padding: '7px 16px', borderRadius: 6, border: '1px solid var(--sidebar-border)',
    cursor: 'pointer', fontSize: 13, fontWeight: 400, background: 'transparent',
    color: 'var(--sidebar-text)',
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title={isEdit ? 'Edit Video' : 'Video Baru'}
        subtitle="Upload ke Bunny Stream atau embed dari YouTube / Vimeo"
      />

      <div style={{ padding: 24, maxWidth: 760 }}>
        {errors.general && (
          <div style={{ padding: '10px 14px', background: '#fee2e2', color: '#991b1b', borderRadius: 6, fontSize: 13, marginBottom: 16 }}>
            {errors.general}
          </div>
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

        {/* Mode tabs */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Sumber Video *</label>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <button style={mode === 'upload' ? tabActive : tabInactive} onClick={() => { setMode('upload'); setErrors({}) }}>
              ☁ Upload ke Bunny Stream
            </button>
            <button style={mode === 'embed' ? tabActive : tabInactive} onClick={() => { setMode('embed'); setErrors({}) }}>
              🔗 Embed URL (YouTube / Vimeo)
            </button>
          </div>

          {/* Upload mode */}
          {mode === 'upload' && (
            <div style={{ border: '1px solid var(--sidebar-border)', borderRadius: 8, padding: 20 }}>
              {uploadState === 'done' && embedUrl ? (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <span style={{ fontSize: 20 }}>✅</span>
                    <span style={{ fontSize: 13, color: 'var(--sidebar-text-active)', fontWeight: 600 }}>
                      Video berhasil diupload ke Bunny Stream
                    </span>
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--sidebar-text)', marginBottom: 10, wordBreak: 'break-all' }}>{embedUrl}</p>
                  <Button variant="outline" size="sm" onClick={() => { setUploadState('idle'); setUploadFile(null); setEmbedUrl('') }}>
                    Ganti Video
                  </Button>
                </div>
              ) : uploadState === 'uploading' ? (
                <div>
                  <div style={{ marginBottom: 8, fontSize: 13, color: 'var(--sidebar-text-active)' }}>
                    Mengupload... {uploadProgress}%
                  </div>
                  <div style={{ height: 8, background: 'var(--sidebar-border)', borderRadius: 4, overflow: 'hidden', marginBottom: 12 }}>
                    <div style={{ height: '100%', background: '#e63946', width: `${uploadProgress}%`, transition: 'width .3s' }} />
                  </div>
                  <Button variant="outline" size="sm" onClick={cancelUpload}>Batalkan</Button>
                </div>
              ) : (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/x-msvideo,video/mpeg"
                    style={{ display: 'none' }}
                    onChange={(e) => { setUploadFile(e.target.files?.[0] ?? null); setErrors({}) }}
                  />
                  {uploadFile ? (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ fontSize: 13, color: 'var(--sidebar-text-active)', marginBottom: 4 }}>
                        📹 {uploadFile.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>
                        {(uploadFile.size / 1024 / 1024).toFixed(1)} MB
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        border: '2px dashed var(--sidebar-border)', borderRadius: 8, padding: '32px 16px',
                        textAlign: 'center', cursor: 'pointer', marginBottom: 12,
                        color: 'var(--sidebar-text)', fontSize: 14,
                      }}
                    >
                      <div style={{ fontSize: 32, marginBottom: 8 }}>🎬</div>
                      <div>Klik untuk memilih file video</div>
                      <div style={{ fontSize: 11, marginTop: 4, opacity: 0.7 }}>MP4, WebM, MOV, AVI — maks. 5 GB</div>
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Button size="sm" onClick={startUpload} disabled={!uploadFile}
                      style={{ background: '#e63946', border: 'none', color: '#fff' }}>
                      Upload ke Bunny Stream
                    </Button>
                    {uploadFile && (
                      <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                        Ganti File
                      </Button>
                    )}
                  </div>
                  {uploadState === 'error' && (
                    <p style={{ fontSize: 12, color: '#dc2626', marginTop: 8 }}>{uploadError}</p>
                  )}
                  {errors.upload && (
                    <p style={{ fontSize: 12, color: '#dc2626', marginTop: 8 }}>{errors.upload}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Embed mode */}
          {mode === 'embed' && (
            <div>
              <Input
                value={embedUrl}
                onChange={(e) => {
                  const normalized = normalizeEmbedInput(e.target.value)
                  setEmbedUrl(normalized)
                  setErrors({})
                }}
                onPaste={(e) => {
                  e.preventDefault()
                  const pasted = e.clipboardData.getData('text')
                  setEmbedUrl(normalizeEmbedInput(pasted))
                  setErrors({})
                }}
                placeholder="https://www.youtube.com/watch?v=..."
              />
              {errors.embedUrl && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>{errors.embedUrl}</p>}
              {ytPreviewThumb && (
                <div style={{ marginTop: 10 }}>
                  <img src={ytPreviewThumb} style={{ maxWidth: 320, borderRadius: 6, border: '1px solid var(--sidebar-border)' }} />
                </div>
              )}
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
          <label style={labelStyle}>
            Thumbnail Custom{' '}
            <span style={{ fontWeight: 400, color: 'var(--sidebar-text)' }}>(opsional — dari media library)</span>
          </label>
          {thumbnail ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <img
                src={thumbnail.startsWith('http') ? thumbnail : `${storageUrl}/${thumbnail}`}
                style={{ width: 120, height: 68, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--sidebar-border)' }}
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
              />
              <div>
                <div style={{ fontSize: 11, color: 'var(--sidebar-text)', marginBottom: 6 }}>{thumbnail}</div>
                <Button variant="outline" size="sm" onClick={() => setThumbnail('')}>Hapus Thumbnail</Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>Pilih dari Media Library</Button>
          )}
        </div>

        {/* Status */}
        <div style={{ marginBottom: 20 }}>
          <label style={labelStyle}>Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}
            style={{ padding: '7px 10px', borderRadius: 6, border: '1px solid var(--sidebar-border)', background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)', fontSize: 13 }}>
            <option value="draft">Draft</option>
            <option value="publish">Publish</option>
            <option value="pending">Pending</option>
            <option value="archive">Archive</option>
          </select>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8 }}>
          <Button onClick={() => handleSave('publish')} disabled={saveMutation.isPending}
            style={{ background: '#e63946', border: 'none', color: '#fff' }}>
            {saveMutation.isPending ? 'Menyimpan...' : 'Publish'}
          </Button>
          <Button variant="outline" onClick={() => handleSave('draft')} disabled={saveMutation.isPending}>
            Simpan Draft
          </Button>
          <Button variant="outline" onClick={() => navigate({ to: '/videos' })} disabled={saveMutation.isPending}>
            Batal
          </Button>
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
