import { useState, useEffect, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { TinyMCEEditor } from '@/components/shared/TinyMCEEditor'
import { articlesApi, categoriesApi, mediaApi, aiApi, tagsApi, sitesApi, type Media } from '@/api'
import type { ArticlePayload } from '@/api'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { TagInput } from '@/components/shared/TagInput'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useAuthStore } from '@/stores'

const storageUrl = import.meta.env.VITE_STORAGE_URL ?? '/storage'

const CAN_PUBLISH_ROLES = ['superadmin', 'admin', 'editor']

function getTransitions(currentStatus: string, role: string) {
  const canPublish = CAN_PUBLISH_ROLES.includes(role)
  const map: Record<string, Array<{ status: string; label: string }>> = {
    draft: canPublish
      ? [
          { status: 'publish', label: 'Publish' },
          { status: 'pending', label: 'Submit ke Pending' },
        ]
      : [{ status: 'pending', label: 'Submit ke Pending' }],
    pending: canPublish
      ? [
          { status: 'publish', label: 'Publish' },
          { status: 'draft', label: 'Kembalikan ke Draft' },
        ]
      : [{ status: 'draft', label: 'Kembalikan ke Draft' }],
    publish: [{ status: 'archive', label: 'Archive' }],
    archive: [],
  }
  return map[currentStatus] ?? []
}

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

interface EditorState {
  title: string
  content: string
  excerpt: string
  categoryId: number | null
  tagIds: number[]
  image: string | null
  imageCaption: string
  imageCredit: string
  isHeadline: boolean
  isFeatured: boolean
  isIndepth: boolean
  metaTitle: string
  metaDesc: string
  metaKeywords: string[]
  scheduledAt: string
  publishedAt: string
  siteId: number | null
}

interface Props {
  articleId?: string
}

export function ArticleEditorPage({ articleId }: Props) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const role = user?.role ?? 'viewer'
  const isNew = !articleId

  const [state, setState] = useState<EditorState>({
    title: '',
    content: '',
    excerpt: '',
    categoryId: null,
    tagIds: [],
    image: null,
    imageCaption: '',
    imageCredit: '',
    isHeadline: false,
    isFeatured: false,
    isIndepth: false,
    metaTitle: '',
    metaDesc: '',
    metaKeywords: [],
    scheduledAt: '',
    publishedAt: '',
    siteId: null,
  })
  const [kwInput, setKwInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle')
  const [statusAction, setStatusAction] = useState<{ status: string; label: string } | null>(null)
  const [imageUploading, setImageUploading] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [mediaPage, setMediaPage] = useState(1)
  const [aiLoading, setAiLoading] = useState<'tags' | 'keywords' | 'summarize' | null>(null)
  const [aiAllLoading, setAiAllLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiTagSuggestions, setAiTagSuggestions] = useState<string[]>([])
  const [revDialogOpen, setRevDialogOpen] = useState(false)
  const [restoringRevId, setRestoringRevId] = useState<number | null>(null)
  const autoSaveRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const currentIdRef = useRef<number | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state

  const { data: article } = useQuery({
    queryKey: ['article', articleId],
    queryFn: () => articlesApi.get(Number(articleId)),
    enabled: !!articleId,
  })

  const isSuperadmin = role === 'superadmin'

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  })

  const { data: sites = [] } = useQuery({
    queryKey: ['sites'],
    queryFn: sitesApi.list,
    enabled: isSuperadmin,
  })

  const { data: mediaData } = useQuery({
    queryKey: ['media-picker-article', mediaPage],
    queryFn: () => mediaApi.list(mediaPage),
    enabled: pickerOpen,
  })

  useEffect(() => {
    if (article) {
      setState({
        title: article.title,
        content: article.content,
        excerpt: article.excerpt ?? '',
        categoryId: article.category_id,
        siteId: article.site_id ?? null,
        tagIds: article.tag_ids ?? [],
        image: article.image,
        imageCaption: article.image_caption ?? '',
        imageCredit: article.image_credit ?? '',
        isHeadline: !!article.is_headline,
        isFeatured: !!article.is_featured,
        isIndepth:  !!article.is_indepth,
        metaTitle: article.meta_title ?? '',
        metaDesc: article.meta_desc ?? '',
        metaKeywords: article.meta_keyword
          ? article.meta_keyword.split(',').map((k) => k.trim()).filter(Boolean)
          : [],
        scheduledAt: article.scheduled_at
          ? article.scheduled_at.slice(0, 16)
          : '',
        publishedAt: article.published_at
          ? article.published_at.slice(0, 16)
          : '',
      })
      currentIdRef.current = article.post_id
    }
  }, [article])

  const createMutation = useMutation({
    mutationFn: (payload: ArticlePayload) => articlesApi.create(payload),
    onSuccess: (created) => {
      currentIdRef.current = created.post_id
      qc.invalidateQueries({ queryKey: ['articles'] })
      navigate({
        to: '/articles/$articleId/edit',
        params: { articleId: String(created.post_id) },
        replace: true,
      })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<ArticlePayload> }) =>
      articlesApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['article', articleId] })
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 3000)
    },
    onError: () => setSaveStatus('error'),
  })

  const changeStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      articlesApi.changeStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['article', articleId] })
      qc.invalidateQueries({ queryKey: ['articles'] })
      setStatusAction(null)
    },
  })

  const { data: revisions = [], refetch: refetchRevisions } = useQuery({
    queryKey: ['revisions', articleId],
    queryFn: () => articlesApi.revisions(Number(articleId)),
    enabled: revDialogOpen && !!articleId,
  })

  const restoreMutation = useMutation({
    mutationFn: ({ revId }: { revId: number }) =>
      articlesApi.restoreRevision(Number(articleId), revId),
    onSuccess: (restored) => {
      setState((s) => ({
        ...s,
        title: restored.title,
        content: restored.content,
        excerpt: restored.excerpt ?? '',
      }))
      qc.invalidateQueries({ queryKey: ['article', articleId] })
      refetchRevisions()
      setRestoringRevId(null)
      setRevDialogOpen(false)
    },
    onError: () => setRestoringRevId(null),
  })

  const buildPayload = (s: EditorState, targetStatus?: string): ArticlePayload => ({
    title: s.title,
    content: s.content,
    excerpt: s.excerpt,
    category_id: s.categoryId,
    tag_ids: s.tagIds,
    image: s.image,
    image_caption: s.imageCaption || s.title || null,
    image_credit: s.imageCredit || null,
    is_headline: s.isHeadline ? 1 : 0,
    is_featured: s.isFeatured ? 1 : 0,
    is_indepth:  s.isIndepth  ? 1 : 0,
    meta_title: s.metaTitle || null,
    meta_desc: s.metaDesc || null,
    meta_keyword: s.metaKeywords.length > 0 ? s.metaKeywords.join(', ') : null,
    scheduled_at: s.scheduledAt || null,
    published_at: s.publishedAt || null,
    ...(s.siteId ? { site_id: s.siteId } : {}),
    ...(targetStatus ? { status: targetStatus } : {}),
  })

  const handleSave = async () => {
    if (!state.title.trim()) return
    setSaving(true)
    try {
      if (isNew) {
        await createMutation.mutateAsync(buildPayload(state))
      } else {
        await updateMutation.mutateAsync({ id: Number(articleId), payload: buildPayload(state) })
      }
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    autoSaveRef.current = setInterval(() => {
      const id = currentIdRef.current
      if (!id || !stateRef.current.title.trim()) return
      updateMutation.mutate({ id, payload: buildPayload(stateRef.current) })
    }, 30_000)
    return () => { if (autoSaveRef.current) clearInterval(autoSaveRef.current) }
  }, [])

  const currentStatus = article?.status ?? 'draft'
  const allowedTransitions = getTransitions(currentStatus, role)

  const handleImageUpload = async (file: File) => {
    setImageUploading(true)
    try {
      const uploaded = await mediaApi.upload(file)
      setState(s => ({ ...s, image: uploaded.filepath }))
    } finally {
      setImageUploading(false)
    }
  }

  const runAi = async (action: 'tags' | 'keywords' | 'summarize') => {
    setAiLoading(action)
    setAiError(null)
    try {
      const result = await aiApi.generate({ action, title: state.title, content: state.content })
      if (action === 'summarize') {
        setState((s) => ({ ...s, excerpt: result as string }))
      } else if (action === 'tags') {
        setAiTagSuggestions(result as string[])
      } else {
        const kws = result as string[]
        setState((s) => ({ ...s, metaKeywords: [...new Set([...s.metaKeywords, ...kws])] }))
      }
    } catch {
      setAiError(`Gagal generate ${action === 'tags' ? 'tag' : action === 'keywords' ? 'keyword' : 'ringkasan'} — cek konfigurasi AI di .env`)
    } finally {
      setAiLoading(null)
    }
  }

  const runAll = async () => {
    if (!state.title.trim() && !state.content.trim()) return
    setAiAllLoading(true)
    setAiError(null)
    try {
      const [tagsRes, keywordsRes, summaryRes, metaTitleRes, metaDescRes] = await Promise.allSettled([
        aiApi.generate({ action: 'tags',       title: state.title, content: state.content }),
        aiApi.generate({ action: 'keywords',   title: state.title, content: state.content }),
        aiApi.generate({ action: 'summarize',  title: state.title, content: state.content }),
        aiApi.generate({ action: 'meta_title', title: state.title, content: state.content }),
        aiApi.generate({ action: 'meta_desc',  title: state.title, content: state.content }),
      ])

      // Apply tags
      if (tagsRes.status === 'fulfilled') {
        setAiTagSuggestions(tagsRes.value as string[])
      }

      setState((s) => {
        const next = { ...s }
        if (keywordsRes.status === 'fulfilled') {
          const kws = keywordsRes.value as string[]
          next.metaKeywords = [...new Set([...s.metaKeywords, ...kws])]
        }
        if (summaryRes.status === 'fulfilled' && !s.excerpt) {
          next.excerpt = summaryRes.value as string
        }
        if (metaTitleRes.status === 'fulfilled' && !s.metaTitle) {
          next.metaTitle = metaTitleRes.value as string
        }
        if (metaDescRes.status === 'fulfilled' && !s.metaDesc) {
          next.metaDesc = metaDescRes.value as string
        }
        return next
      })
    } catch {
      setAiError('Gagal menjalankan Auto Generate — cek konfigurasi AI di .env')
    } finally {
      setAiAllLoading(false)
    }
  }

  const sidebarLabel: React.CSSProperties = {
    fontSize: 11, textTransform: 'uppercase' as const,
    letterSpacing: '0.5px', color: 'var(--sidebar-text)',
  }

  const checkboxRow = (label: string, checked: boolean, onChange: (v: boolean) => void, desc: string) => (
    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', padding: '4px 0' }}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        style={{ marginTop: 2, accentColor: '#e63946', flexShrink: 0 }}
      />
      <span>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--sidebar-text-active)', display: 'block' }}>{label}</span>
        <span style={{ fontSize: 10, color: 'var(--sidebar-text)' }}>{desc}</span>
      </span>
    </label>
  )

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 20px',
          borderBottom: '1px solid var(--sidebar-border)',
          background: 'var(--topbar-bg)',
          flexShrink: 0,
        }}
      >
        <button
          onClick={() => navigate({ to: '/articles' })}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sidebar-text)', fontSize: 13 }}
        >
          ← Kembali
        </button>

        <h1 style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--sidebar-text-active)', flex: 1 }}>
          {isNew ? 'Artikel Baru' : 'Edit Artikel'}
        </h1>

        {!isNew && <StatusBadge status={currentStatus} />}

        {saveStatus === 'saved' && (
          <span style={{ fontSize: 12, color: '#15803d' }}>✓ Tersimpan otomatis</span>
        )}
        {saveStatus === 'error' && (
          <span style={{ fontSize: 12, color: '#dc2626' }}>Gagal menyimpan</span>
        )}

        {!isNew && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRevDialogOpen(true)}
            style={{ fontSize: 12 }}
          >
            Riwayat
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={runAll}
          disabled={aiAllLoading || (!state.title.trim() && !state.content.trim())}
          title="Generate tag, keyword, excerpt, SEO title & description sekaligus"
          style={{
            fontSize: 12,
            color: aiAllLoading ? 'var(--sidebar-text)' : '#7c3aed',
            borderColor: '#7c3aed44',
          }}
        >
          {aiAllLoading ? '⏳ Generating...' : '✨ Auto Generate'}
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={handleSave}
          disabled={saving || !state.title.trim()}
        >
          {saving ? 'Menyimpan...' : isNew ? 'Simpan Draft' : 'Simpan'}
        </Button>

        {allowedTransitions.map((t) => (
          <Button
            key={t.status}
            size="sm"
            onClick={() => setStatusAction(t)}
            style={{
              background: t.status === 'publish' ? '#15803d' : t.status === 'draft' ? '#94a3b8' : '#e63946',
              border: 'none',
              color: '#fff',
            }}
          >
            {t.label}
          </Button>
        ))}
      </div>

      {/* Body */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Editor */}
        <div style={{ flex: 1, padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            value={state.title}
            onChange={(e) => setState((s) => ({ ...s, title: e.target.value }))}
            placeholder="Judul artikel..."
            style={{
              width: '100%', fontSize: 22, fontWeight: 700,
              border: 'none', borderBottom: '2px solid var(--sidebar-border)',
              outline: 'none', padding: '8px 0',
              background: 'transparent', color: 'var(--sidebar-text-active)',
            }}
          />

          <TinyMCEEditor
            value={state.content}
            onChange={(content) => setState(s => ({ ...s, content }))}
          />
        </div>

        {/* Metadata sidebar */}
        <div
          style={{
            width: 280, borderLeft: '1px solid var(--sidebar-border)',
            background: 'var(--sidebar-label-bg)', padding: 16,
            overflowY: 'auto', flexShrink: 0,
            display: 'flex', flexDirection: 'column', gap: 16,
          }}
        >
          {/* Website — superadmin only */}
          {isSuperadmin && (
            <div>
              <Label style={sidebarLabel}>Website</Label>
              <Select
                value={state.siteId ? String(state.siteId) : ''}
                onValueChange={(v) => setState((s) => ({ ...s, siteId: v ? Number(v) : null }))}
              >
                <SelectTrigger style={{ marginTop: 4, height: 32, fontSize: 12 }}>
                  <SelectValue placeholder="Pilih website...">
                    {sites.find(s => s.site_id === state.siteId)?.site_name || undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {sites.map((s) => (
                    <SelectItem key={s.site_id} value={String(s.site_id)} label={s.site_name}>
                      {s.site_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Kategori */}
          <div>
            <Label style={sidebarLabel}>Kategori</Label>
            <Select
              value={state.categoryId ? String(state.categoryId) : ''}
              onValueChange={(v) => setState((s) => ({ ...s, categoryId: v ? Number(v) : null }))}
            >
              <SelectTrigger style={{ marginTop: 4, height: 32, fontSize: 12 }}>
                <SelectValue placeholder="Pilih kategori...">
                  {categories.find(c => c.category_id === state.categoryId)?.name || undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.category_id} value={String(cat.category_id)} label={cat.name}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Tag */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <Label style={sidebarLabel}>Tag</Label>
              <button
                onClick={() => runAi('tags')}
                disabled={aiLoading === 'tags' || !state.title}
                title={!state.title ? 'Isi judul dulu' : 'Generate tag otomatis dengan AI'}
                style={{
                  fontSize: 10, padding: '2px 6px', border: '1px solid var(--sidebar-border)',
                  borderRadius: 10, cursor: 'pointer', background: 'transparent',
                  color: aiLoading === 'tags' ? 'var(--sidebar-text)' : '#7c3aed',
                  opacity: !state.title ? 0.4 : 1,
                }}
              >
                {aiLoading === 'tags' ? '...' : '✨ AI'}
              </button>
            </div>
            <TagInput value={state.tagIds} onChange={(ids) => setState((s) => ({ ...s, tagIds: ids }))} />
            {aiTagSuggestions.length > 0 && (
              <div style={{ marginTop: 6 }}>
                <p style={{ margin: '0 0 4px', fontSize: 10, color: 'var(--sidebar-text)' }}>Saran AI (klik untuk tambah):</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {aiTagSuggestions.map((name) => (
                    <button
                      key={name}
                      onClick={async () => {
                        const all = await tagsApi.list(name)
                        const existing = all.find((t) => t.name.toLowerCase() === name.toLowerCase())
                        let tagId: number
                        if (existing) {
                          tagId = existing.tag_id
                        } else {
                          const created = await tagsApi.create({ name })
                          tagId = created.tag_id
                        }
                        setState((s) => ({
                          ...s,
                          tagIds: s.tagIds.includes(tagId) ? s.tagIds : [...s.tagIds, tagId],
                        }))
                        setAiTagSuggestions((prev) => prev.filter((n) => n !== name))
                      }}
                      style={{
                        fontSize: 10, padding: '2px 7px',
                        border: '1px solid #7c3aed44',
                        borderRadius: 10, cursor: 'pointer',
                        background: '#7c3aed11', color: '#7c3aed',
                      }}
                    >
                      + {name}
                    </button>
                  ))}
                  <button
                    onClick={() => setAiTagSuggestions([])}
                    style={{ fontSize: 10, padding: '2px 6px', border: 'none', background: 'none', color: 'var(--sidebar-text)', cursor: 'pointer' }}
                  >
                    ×
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Penempatan artikel */}
          <div style={{ borderTop: '1px solid var(--sidebar-border)', paddingTop: 12 }}>
            <p style={{ margin: '0 0 8px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--sidebar-text)', fontWeight: 600 }}>
              Penempatan
            </p>
            {checkboxRow('Headline', state.isHeadline, (v) => setState(s => ({ ...s, isHeadline: v })), 'Tampil di hero carousel halaman utama')}
            {checkboxRow('Unggulan', state.isFeatured, (v) => setState(s => ({ ...s, isFeatured: v })), 'Tampil di seksi Unggulan')}
            {checkboxRow('Terkini', state.isIndepth,  (v) => setState(s => ({ ...s, isIndepth: v })),  'Tandai sebagai liputan mendalam')}
          </div>

          {/* Gambar Utama */}
          <div style={{ borderTop: '1px solid var(--sidebar-border)', paddingTop: 12 }}>
            <Label style={sidebarLabel}>Gambar Utama</Label>
            <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {state.image ? (
                <div style={{ position: 'relative' }}>
                  <img
                    src={`${storageUrl}/${state.image}`}
                    alt="Featured"
                    style={{ width: '100%', borderRadius: 6, objectFit: 'cover', maxHeight: 150, display: 'block' }}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                  />
                  <button
                    onClick={() => setState((s) => ({ ...s, image: null, imageCaption: '', imageCredit: '' }))}
                    style={{
                      position: 'absolute', top: 4, right: 4,
                      background: 'rgba(0,0,0,0.55)', border: 'none',
                      borderRadius: '50%', width: 22, height: 22,
                      color: '#fff', cursor: 'pointer', fontSize: 14, lineHeight: 1,
                    }}
                  >×</button>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 6 }}>
                  <label
                    style={{
                      flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      gap: 4, height: 36, border: '1px solid var(--sidebar-border)',
                      borderRadius: 6, cursor: imageUploading ? 'wait' : 'pointer',
                      fontSize: 11, color: 'var(--sidebar-text)',
                      background: 'var(--topbar-bg)',
                    }}
                  >
                    {imageUploading ? 'Upload...' : '↑ Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      disabled={imageUploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) handleImageUpload(file)
                      }}
                    />
                  </label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPickerOpen(true)}
                    style={{ flex: 1, fontSize: 11, height: 36 }}
                  >
                    Dari Media
                  </Button>
                </div>
              )}
              {state.image && (
                <>
                  <Input
                    value={state.imageCaption}
                    onChange={(e) => setState(s => ({ ...s, imageCaption: e.target.value }))}
                    placeholder={`Caption (default: judul artikel)`}
                    style={{ height: 28, fontSize: 11 }}
                  />
                  <Input
                    value={state.imageCredit}
                    onChange={(e) => setState(s => ({ ...s, imageCredit: e.target.value }))}
                    placeholder="Credit / fotografer"
                    style={{ height: 28, fontSize: 11 }}
                  />
                </>
              )}
            </div>
          </div>

          {/* Excerpt */}
          <div style={{ borderTop: '1px solid var(--sidebar-border)', paddingTop: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <p style={{ margin: 0, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--sidebar-text)', fontWeight: 600 }}>
                Excerpt
              </p>
              <button
                onClick={() => runAi('summarize')}
                disabled={aiLoading === 'summarize' || (!state.title && !state.content)}
                title="Ringkas artikel otomatis dengan AI"
                style={{
                  fontSize: 10, padding: '2px 6px', border: '1px solid var(--sidebar-border)',
                  borderRadius: 10, cursor: 'pointer', background: 'transparent',
                  color: aiLoading === 'summarize' ? 'var(--sidebar-text)' : '#7c3aed',
                  opacity: (!state.title && !state.content) ? 0.4 : 1,
                }}
              >
                {aiLoading === 'summarize' ? '...' : '✨ Ringkas'}
              </button>
            </div>
            <Textarea
              value={state.excerpt}
              onChange={(e) => setState((s) => ({ ...s, excerpt: e.target.value }))}
              placeholder="Ringkasan singkat artikel untuk preview dan SEO..."
              style={{ fontSize: 12, minHeight: 72, resize: 'vertical' }}
            />
          </div>

          {/* SEO */}
          <div style={{ borderTop: '1px solid var(--sidebar-border)', paddingTop: 12 }}>
            <p style={{ margin: '0 0 8px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--sidebar-text)', fontWeight: 600 }}>
              SEO
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <Label style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>SEO Title</Label>
                <Input
                  value={state.metaTitle}
                  onChange={(e) => setState((s) => ({ ...s, metaTitle: e.target.value }))}
                  placeholder="Judul SEO..."
                  style={{ marginTop: 4, height: 32, fontSize: 12 }}
                />
              </div>
              <div>
                <Label style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>SEO Description</Label>
                <Textarea
                  value={state.metaDesc}
                  onChange={(e) => setState((s) => ({ ...s, metaDesc: e.target.value }))}
                  placeholder="Deskripsi SEO..."
                  style={{ marginTop: 4, fontSize: 12, minHeight: 72, resize: 'vertical' }}
                />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <Label style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>
                    Long Tail Keywords
                    <span style={{ fontWeight: 400, marginLeft: 4, fontSize: 10 }}>(meta)</span>
                  </Label>
                  <button
                    onClick={() => runAi('keywords')}
                    disabled={aiLoading === 'keywords' || !state.title}
                    title={!state.title ? 'Isi judul dulu' : 'Generate keyword SEO dengan AI'}
                    style={{
                      fontSize: 10, padding: '2px 6px', border: '1px solid var(--sidebar-border)',
                      borderRadius: 10, cursor: 'pointer', background: 'transparent',
                      color: aiLoading === 'keywords' ? 'var(--sidebar-text)' : '#7c3aed',
                      opacity: !state.title ? 0.4 : 1,
                    }}
                  >
                    {aiLoading === 'keywords' ? '...' : '✨ AI'}
                  </button>
                </div>
                {state.metaKeywords.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4, marginBottom: 4 }}>
                    {state.metaKeywords.map((kw, i) => (
                      <span
                        key={i}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 3,
                          background: '#e2e8f0', borderRadius: 10,
                          padding: '1px 6px', fontSize: 11,
                          color: 'var(--sidebar-text-active)',
                        }}
                      >
                        {kw}
                        <button
                          onClick={() => setState((s) => ({ ...s, metaKeywords: s.metaKeywords.filter((_, j) => j !== i) }))}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, padding: 0, lineHeight: 1, color: 'var(--sidebar-text)' }}
                        >×</button>
                      </span>
                    ))}
                  </div>
                )}
                <Input
                  value={kwInput}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault()
                      const parts = kwInput.split(',').map((k) => k.trim()).filter(Boolean)
                      if (parts.length) {
                        setState((s) => ({ ...s, metaKeywords: [...new Set([...s.metaKeywords, ...parts])] }))
                        setKwInput('')
                      }
                    }
                    if (e.key === 'Backspace' && !kwInput && state.metaKeywords.length > 0) {
                      setState((s) => ({ ...s, metaKeywords: s.metaKeywords.slice(0, -1) }))
                    }
                  }}
                  onChange={(e) => {
                    const val = e.target.value
                    if (val.endsWith(',')) {
                      const parts = val.slice(0, -1).split(',').map((k) => k.trim()).filter(Boolean)
                      if (parts.length) {
                        setState((s) => ({ ...s, metaKeywords: [...new Set([...s.metaKeywords, ...parts])] }))
                        setKwInput('')
                        return
                      }
                    }
                    setKwInput(val)
                  }}
                  placeholder="Ketik keyword, pisahkan koma..."
                  style={{ marginTop: 4, height: 30, fontSize: 11 }}
                />
              </div>
            </div>
          </div>

          {/* AI error */}
          {aiError && (
            <div style={{ borderTop: '1px solid var(--sidebar-border)', paddingTop: 10 }}>
              <p style={{ margin: 0, fontSize: 11, color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span>⚠ {aiError}</span>
                <button onClick={() => setAiError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: '#dc2626', padding: 0, lineHeight: 1 }}>×</button>
              </p>
            </div>
          )}

          {/* Jadwal Publish */}
          {(currentStatus === 'draft' || currentStatus === 'pending') && (
            <div style={{ borderTop: '1px solid var(--sidebar-border)', paddingTop: 12 }}>
              <p style={{ margin: '0 0 8px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--sidebar-text)', fontWeight: 600 }}>
                Jadwal Publish
              </p>
              <input
                type="datetime-local"
                value={state.scheduledAt}
                min={new Date().toISOString().slice(0, 16)}
                onChange={(e) => setState((s) => ({ ...s, scheduledAt: e.target.value }))}
                style={{
                  width: '100%',
                  height: 32,
                  padding: '0 8px',
                  fontSize: 11,
                  border: '1px solid var(--sidebar-border)',
                  borderRadius: 6,
                  background: 'var(--topbar-bg)',
                  color: 'var(--sidebar-text-active)',
                  boxSizing: 'border-box',
                }}
              />
              {state.scheduledAt && (
                <p style={{ margin: '4px 0 0', fontSize: 10, color: '#d97706' }}>
                  Artikel akan otomatis publish pada waktu ini
                </p>
              )}
              {state.scheduledAt && (
                <button
                  onClick={() => setState((s) => ({ ...s, scheduledAt: '' }))}
                  style={{ marginTop: 4, fontSize: 10, color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  × Hapus jadwal
                </button>
              )}
            </div>
          )}

          {/* Backdate — tanggal terbit manual */}
          <div style={{ borderTop: '1px solid var(--sidebar-border)', paddingTop: 12 }}>
            <p style={{ margin: '0 0 8px', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--sidebar-text)', fontWeight: 600 }}>
              Tanggal Terbit
            </p>
            <input
              type="datetime-local"
              value={state.publishedAt}
              onChange={(e) => setState((s) => ({ ...s, publishedAt: e.target.value }))}
              style={{
                width: '100%',
                height: 32,
                padding: '0 8px',
                fontSize: 11,
                border: '1px solid var(--sidebar-border)',
                borderRadius: 6,
                background: 'var(--topbar-bg)',
                color: 'var(--sidebar-text-active)',
                boxSizing: 'border-box',
              }}
            />
            <p style={{ margin: '4px 0 0', fontSize: 10, color: 'var(--sidebar-text)' }}>
              {state.publishedAt
                ? 'Artikel akan terbit dengan tanggal ini (backdate/future)'
                : 'Kosongkan untuk pakai waktu publish sekarang'}
            </p>
            {state.publishedAt && (
              <button
                onClick={() => setState((s) => ({ ...s, publishedAt: '' }))}
                style={{ marginTop: 4, fontSize: 10, color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                × Hapus tanggal
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Status change confirm */}
      <ConfirmDialog
        open={!!statusAction}
        title={statusAction?.label ?? ''}
        description={`Ubah status artikel ke "${statusAction?.status}"?`}
        confirmLabel={statusAction?.label ?? 'Konfirmasi'}
        onConfirm={async () => {
          if (!statusAction) return
          if (isNew) {
            if (!state.title.trim()) return
            setSaving(true)
            try {
              await createMutation.mutateAsync(buildPayload(state, statusAction.status))
            } finally {
              setSaving(false)
              setStatusAction(null)
            }
          } else {
            changeStatusMutation.mutate({ id: Number(articleId), status: statusAction.status })
          }
        }}
        onCancel={() => setStatusAction(null)}
        loading={changeStatusMutation.isPending || saving}
      />

      {/* Revision history dialog */}
      <Dialog open={revDialogOpen} onOpenChange={setRevDialogOpen}>
        <DialogContent style={{ maxWidth: 600, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
          <DialogHeader>
            <DialogTitle>Riwayat Revisi</DialogTitle>
          </DialogHeader>
          <div style={{ overflowY: 'auto', flex: 1, paddingTop: 8 }}>
            {revisions.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--sidebar-text)', fontSize: 13 }}>
                Belum ada revisi tersimpan
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {revisions.map((rev) => (
                  <div
                    key={rev.revision_id}
                    style={{
                      display: 'flex', alignItems: 'flex-start', gap: 12,
                      padding: '10px 12px', borderRadius: 6,
                      background: 'var(--sidebar-label-bg)',
                      border: '1px solid var(--sidebar-border)',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--sidebar-text-active)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {rev.title || '(tanpa judul)'}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--sidebar-text)' }}>
                        {rev.user_name} &middot; {new Date(rev.created_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                        {rev.note ? ` · ${rev.note}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setRestoringRevId(rev.revision_id)
                        restoreMutation.mutate({ revId: rev.revision_id })
                      }}
                      disabled={restoringRevId === rev.revision_id}
                      style={{
                        flexShrink: 0, fontSize: 11, padding: '4px 10px',
                        border: '1px solid var(--sidebar-border)', borderRadius: 6,
                        background: 'var(--topbar-bg)', cursor: 'pointer',
                        color: 'var(--sidebar-text-active)',
                        opacity: restoringRevId === rev.revision_id ? 0.5 : 1,
                      }}
                    >
                      {restoringRevId === rev.revision_id ? 'Memulihkan...' : 'Pulihkan'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Media picker dialog */}
      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent style={{ maxWidth: 720, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
          <DialogHeader><DialogTitle>Pilih Gambar dari Media Library</DialogTitle></DialogHeader>
          <div style={{ overflowY: 'auto', flex: 1, paddingTop: 8 }}>
            {!mediaData ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat...</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 8 }}>
                {mediaData.data.map((m) => (
                  <div
                    key={m.media_id}
                    onClick={() => {
                      setState(s => ({ ...s, image: m.filepath }))
                      setPickerOpen(false)
                    }}
                    style={{
                      cursor: 'pointer', position: 'relative', borderRadius: 6,
                      overflow: 'hidden', border: state.image === m.filepath ? '2px solid #e63946' : '2px solid transparent',
                      aspectRatio: '1', background: 'var(--sidebar-label-bg)',
                    }}
                  >
                    <img
                      src={mediaThumb(m)}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                    />
                  </div>
                ))}
              </div>
            )}
            {mediaData && mediaData.total > 20 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
                <Button variant="outline" size="sm" disabled={mediaPage === 1} onClick={() => setMediaPage(p => p - 1)}>‹</Button>
                <span style={{ fontSize: 12, padding: '4px 8px', color: 'var(--sidebar-text)' }}>{mediaPage}</span>
                <Button variant="outline" size="sm" disabled={mediaPage * 20 >= (mediaData?.total ?? 0)} onClick={() => setMediaPage(p => p + 1)}>›</Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
