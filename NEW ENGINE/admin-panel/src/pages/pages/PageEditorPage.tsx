import { useState, useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Editor as TinyEditor } from '@tinymce/tinymce-react'
import { articlesApi } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface Props { pageId?: number }

export function PageEditorPage({ pageId }: Props) {
  const navigate = useNavigate()
  const qc       = useQueryClient()
  const isEdit   = !!pageId

  const [title, setTitle]     = useState('')
  const [slug, setSlug]       = useState('')
  const [content, setContent] = useState('')
  const [metaTitle, setMetaTitle] = useState('')
  const [metaDesc, setMetaDesc]   = useState('')
  const [status, setStatus]   = useState('draft')
  const [errors, setErrors]   = useState<Record<string, string>>({})

  const { data: existing } = useQuery({
    queryKey: ['page-post', pageId],
    queryFn:  () => articlesApi.get(pageId!),
    enabled:  isEdit,
  })

  useEffect(() => {
    if (existing) {
      setTitle(existing.title)
      setSlug(existing.slug)
      setContent(existing.content ?? '')
      setMetaTitle(existing.meta_title ?? '')
      setMetaDesc(existing.meta_desc ?? '')
      setStatus(existing.status)
    }
  }, [existing])

  useEffect(() => {
    if (!isEdit && title) {
      setSlug(title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').slice(0, 80))
    }
  }, [title, isEdit])

  const saveMutation = useMutation({
    mutationFn: (payload: any) =>
      isEdit ? articlesApi.update(pageId!, payload) : articlesApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pages'] })
      navigate({ to: '/pages' })
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message ?? err?.response?.data?.error ?? 'Gagal menyimpan'
      setErrors({ general: `Gagal menyimpan: ${msg}` })
    },
  })

  const handleSave = (saveStatus = status) => {
    if (!title.trim()) { setErrors({ title: 'Judul wajib diisi' }); return }
    saveMutation.mutate({
      title:      title.trim(),
      slug:       slug.trim() || undefined,
      content:    content,
      meta_title: metaTitle.trim() || null,
      meta_desc:  metaDesc.trim() || null,
      type:       'halaman',
      status:     saveStatus,
    })
  }

  const labelStyle: React.CSSProperties = { display: 'block', marginBottom: 4, fontSize: 13, fontWeight: 500, color: 'var(--sidebar-text-active)' }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title={isEdit ? 'Edit Halaman' : 'Halaman Baru'}
        subtitle="Buat atau edit halaman statis"
      />

      <div style={{ padding: 24, maxWidth: 900 }}>
        {errors.general && (
          <div style={{ padding: '10px 14px', background: '#fee2e2', color: '#991b1b', borderRadius: 6, fontSize: 13, marginBottom: 16 }}>{errors.general}</div>
        )}

        {/* Title */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Judul Halaman *</label>
          <Input value={title} onChange={(e) => { setTitle(e.target.value); setErrors({}) }} placeholder="Contoh: Tentang Kami" style={{ fontSize: 15, fontWeight: 600 }} />
          {errors.title && <p style={{ fontSize: 11, color: '#dc2626', marginTop: 4 }}>{errors.title}</p>}
        </div>

        {/* Slug */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Slug</label>
          <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="tentang-kami" />
        </div>

        {/* Content */}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Konten</label>
          <TinyEditor
            tinymceScriptSrc="/tinymce/tinymce.min.js"
            value={content}
            onEditorChange={(val) => setContent(val)}
            init={{
              height: 480,
              menubar: false,
              plugins: ['lists', 'link', 'image', 'table', 'code', 'fullscreen'],
              toolbar: 'undo redo | formatselect | bold italic underline | alignleft aligncenter alignright | bullist numlist | link image | table | code fullscreen',
              content_style: 'body { font-family: -apple-system, sans-serif; font-size: 14px; line-height: 1.6; }',
              branding: false,
              resize: false,
            }}
          />
        </div>

        {/* SEO section */}
        <div style={{ padding: '16px', background: 'var(--topbar-bg)', border: '1px solid var(--sidebar-border)', borderRadius: 8, marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--sidebar-text)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>SEO (Opsional)</div>
          <div style={{ marginBottom: 10 }}>
            <label style={labelStyle}>Meta Title</label>
            <Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="Judul untuk mesin pencari..." />
          </div>
          <div>
            <label style={labelStyle}>Meta Description</label>
            <textarea value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} rows={2} placeholder="Deskripsi untuk mesin pencari..."
              style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid var(--sidebar-border)', background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)', fontSize: 13, resize: 'vertical', boxSizing: 'border-box' }} />
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8 }}>
          <Button onClick={() => handleSave('publish')} disabled={saveMutation.isPending} style={{ background: '#e63946', border: 'none', color: '#fff' }}>
            {saveMutation.isPending ? 'Menyimpan...' : 'Publish'}
          </Button>
          <Button variant="outline" onClick={() => handleSave('draft')} disabled={saveMutation.isPending}>Simpan Draft</Button>
          <Button variant="outline" onClick={() => navigate({ to: '/pages' })} disabled={saveMutation.isPending}>Batal</Button>
        </div>
      </div>
    </div>
  )
}
