import { useState, useRef, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { mediaApi, type Media } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_SIZE_MB = 10

function getThumbUrl(media: Media): string {
  const base = import.meta.env.VITE_STORAGE_URL ?? '/storage'
  try {
    if (media.sizes) {
      const sizes = JSON.parse(media.sizes)
      if (sizes.thumb) return `${base}/${sizes.thumb}`
      if (sizes.original) return `${base}/${sizes.original}`
    }
  } catch {}
  return `${base}/${media.filepath}`
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function MediaPage() {
  const qc = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [page, setPage] = useState(1)
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [editTarget, setEditTarget] = useState<Media | null>(null)
  const [editAlt, setEditAlt] = useState('')
  const [editCaption, setEditCaption] = useState('')
  const [editCredit, setEditCredit] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Media | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['media', page],
    queryFn: () => mediaApi.list(page),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { alt_text?: string; caption?: string; credit?: string } }) =>
      mediaApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['media'] })
      setEditTarget(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => mediaApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['media'] })
      setDeleteTarget(null)
    },
  })

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const file = files[0]

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setUploadError('Format tidak didukung. Gunakan JPEG, PNG, WEBP, atau GIF.')
      return
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setUploadError(`Ukuran file maksimal ${MAX_SIZE_MB}MB`)
      return
    }

    setUploadError(null)
    setUploading(true)
    try {
      await mediaApi.upload(file)
      qc.invalidateQueries({ queryKey: ['media'] })
      setPage(1)
    } catch {
      setUploadError('Upload gagal, coba lagi')
    } finally {
      setUploading(false)
    }
  }, [qc])

  const openEdit = (media: Media) => {
    setEditTarget(media)
    setEditAlt(media.alt_text ?? '')
    setEditCaption(media.caption ?? '')
    setEditCredit(media.credit ?? '')
  }

  const mediaList = data?.data ?? []
  const total = data?.total ?? 0

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Media"
        subtitle="Kelola gambar dan file media"
      />

      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files) }}
          onClick={() => fileInputRef.current?.click()}
          style={{
            border: `2px dashed ${dragOver ? '#e63946' : 'var(--sidebar-border)'}`,
            borderRadius: 8,
            padding: 24,
            textAlign: 'center',
            cursor: 'pointer',
            background: dragOver ? '#fff1f2' : 'var(--sidebar-label-bg)',
            transition: 'all 0.15s',
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            style={{ display: 'none' }}
            onChange={(e) => handleFiles(e.target.files)}
          />
          <div style={{ fontSize: 28, marginBottom: 8 }}>📁</div>
          {uploading ? (
            <p style={{ margin: 0, color: 'var(--sidebar-text)', fontSize: 14 }}>Mengupload...</p>
          ) : (
            <>
              <p style={{ margin: 0, fontWeight: 600, color: 'var(--sidebar-text-active)', fontSize: 14 }}>
                Drag & drop atau klik untuk upload
              </p>
              <p style={{ margin: '4px 0 0', color: 'var(--sidebar-text)', fontSize: 12 }}>
                JPEG, PNG, WEBP, GIF — maks {MAX_SIZE_MB}MB
              </p>
            </>
          )}
          {uploadError && (
            <p style={{ margin: '8px 0 0', color: '#dc2626', fontSize: 13 }}>{uploadError}</p>
          )}
        </div>

        {/* Grid */}
        <div
          style={{
            background: 'var(--topbar-bg)',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          {isLoading ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>
              Memuat...
            </div>
          ) : mediaList.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>
              Belum ada media
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
                gap: 12,
                padding: 16,
              }}
            >
              {mediaList.map((item) => (
                  <div
                    key={item.media_id}
                    style={{
                      border: '1px solid var(--sidebar-border)',
                      borderRadius: 6,
                      overflow: 'hidden',
                      background: 'var(--sidebar-label-bg)',
                    }}
                  >
                    {/* Thumbnail */}
                    <div
                      style={{
                        width: '100%',
                        paddingTop: '75%',
                        position: 'relative',
                        background: '#e2e8f0',
                      }}
                    >
                      <img
                        src={getThumbUrl(item)}
                        alt={item.alt_text ?? item.filename}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }}
                        onError={(e) => {
                          const t = e.target as HTMLImageElement
                          t.style.display = 'none'
                          t.parentElement!.innerHTML = '<span style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:28px">🖼</span>'
                        }}
                      />
                    </div>

                    {/* Info */}
                    <div style={{ padding: '8px 8px 6px' }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 11,
                          color: 'var(--sidebar-text-active)',
                          fontWeight: 500,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={item.filename}
                      >
                        {item.filename}
                      </p>
                      <p style={{ margin: '2px 0 4px', fontSize: 10, color: 'var(--sidebar-text)' }}>
                        {formatBytes(item.file_size)}
                      </p>
                      {/* Path / URL */}
                      <div
                        style={{
                          display: 'flex', alignItems: 'center', gap: 3,
                          background: 'var(--sidebar-active-bg)',
                          border: '1px solid var(--sidebar-border)',
                          borderRadius: 4, padding: '2px 4px', marginBottom: 5,
                        }}
                      >
                        <span
                          style={{
                            flex: 1, fontSize: 9, color: 'var(--sidebar-text)',
                            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            fontFamily: 'monospace',
                          }}
                          title={item.filepath}
                        >
                          {item.filepath}
                        </span>
                        <button
                          onClick={() => navigator.clipboard.writeText(item.filepath)}
                          title="Salin path"
                          style={{
                            padding: '1px 4px', fontSize: 9, border: '1px solid var(--sidebar-border)',
                            borderRadius: 3, background: 'var(--topbar-bg)', cursor: 'pointer',
                            color: 'var(--sidebar-text)', flexShrink: 0,
                          }}
                        >
                          Copy
                        </button>
                      </div>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          onClick={() => openEdit(item)}
                          style={{
                            flex: 1,
                            padding: '3px 6px',
                            fontSize: 11,
                            border: '1px solid var(--sidebar-border)',
                            borderRadius: 4,
                            background: 'transparent',
                            cursor: 'pointer',
                            color: 'var(--sidebar-text-active)',
                          }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setDeleteTarget(item)}
                          style={{
                            padding: '3px 6px',
                            fontSize: 11,
                            border: '1px solid #fca5a5',
                            borderRadius: 4,
                            background: 'transparent',
                            cursor: 'pointer',
                            color: '#dc2626',
                          }}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
              ))}
            </div>
          )}

          <Pagination page={page} total={total} perPage={24} onChange={setPage} />
        </div>
      </div>

      {/* Edit modal */}
      <Dialog open={!!editTarget} onOpenChange={(v) => !v && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Media</DialogTitle>
          </DialogHeader>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 8 }}>
            <div>
              <Label htmlFor="alt">Alt Text</Label>
              <Input
                id="alt"
                value={editAlt}
                onChange={(e) => setEditAlt(e.target.value)}
                placeholder="Deskripsi gambar untuk aksesibilitas"
                style={{ marginTop: 4 }}
              />
            </div>
            <div>
              <Label htmlFor="caption">Caption</Label>
              <Input
                id="caption"
                value={editCaption}
                onChange={(e) => setEditCaption(e.target.value)}
                placeholder="Keterangan gambar"
                style={{ marginTop: 4 }}
              />
            </div>
            <div>
              <Label htmlFor="credit">Credit</Label>
              <Input
                id="credit"
                value={editCredit}
                onChange={(e) => setEditCredit(e.target.value)}
                placeholder="Sumber / fotografer"
                style={{ marginTop: 4 }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Batal
            </Button>
            <Button
              onClick={() =>
                editTarget &&
                updateMutation.mutate({
                  id: editTarget.media_id,
                  payload: { alt_text: editAlt, caption: editCaption, credit: editCredit },
                })
              }
              disabled={updateMutation.isPending}
              style={{ background: '#e63946', border: 'none' }}
            >
              {updateMutation.isPending ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Media"
        description={`Hapus "${deleteTarget?.filename}"? File tidak dapat dipulihkan.`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.media_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
