import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { tagsApi, type Tag } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function TagsPage() {
  const qc = useQueryClient()
  const [newName, setNewName] = useState('')
  const [search, setSearch] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Tag | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)

  const { data: tags = [], isLoading } = useQuery({
    queryKey: ['tags', search],
    queryFn: () => tagsApi.list(search || undefined),
  })

  const createMutation = useMutation({
    mutationFn: (name: string) => tagsApi.create({ name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tags'] })
      setNewName('')
      setCreateError(null)
    },
    onError: () => setCreateError('Gagal menambah tag'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => tagsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tags'] })
      setDeleteTarget(null)
    },
  })

  const handleCreate = () => {
    const trimmed = newName.trim()
    if (!trimmed) {
      setCreateError('Nama tag tidak boleh kosong')
      return
    }
    setCreateError(null)
    createMutation.mutate(trimmed)
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader title="Tag" subtitle="Kelola tag artikel" />

      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Create + Search row */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <div>
            <Input
              placeholder="Tambah tag baru..."
              value={newName}
              onChange={(e) => { setNewName(e.target.value); setCreateError(null) }}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              style={{ maxWidth: 220 }}
            />
            {createError && (
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#dc2626' }}>{createError}</p>
            )}
          </div>
          <Button
            onClick={handleCreate}
            disabled={createMutation.isPending}
            style={{ background: '#e63946', border: 'none', color: '#fff' }}
          >
            {createMutation.isPending ? 'Menyimpan...' : '+ Tambah'}
          </Button>
          <Input
            placeholder="Cari tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ marginLeft: 'auto', maxWidth: 200 }}
          />
        </div>

        {/* Tag list as chips with delete */}
        <div
          style={{
            background: 'var(--topbar-bg)',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 8,
            padding: 16,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            minHeight: 80,
          }}
        >
          {isLoading ? (
            <span style={{ color: 'var(--sidebar-text)', fontSize: 13 }}>Memuat...</span>
          ) : tags.length === 0 ? (
            <span style={{ color: 'var(--sidebar-text)', fontSize: 13 }}>
              {search ? 'Tag tidak ditemukan' : 'Belum ada tag'}
            </span>
          ) : (
            tags.map((tag) => (
              <div
                key={tag.tag_id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'var(--sidebar-label-bg)',
                  border: '1px solid var(--sidebar-border)',
                  borderRadius: 16,
                  padding: '4px 10px 4px 12px',
                  fontSize: 13,
                  color: 'var(--sidebar-text-active)',
                }}
              >
                <span>{tag.name}</span>
                <button
                  onClick={() => setDeleteTarget(tag)}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--sidebar-text)',
                    fontSize: 14,
                    lineHeight: 1,
                    padding: 0,
                  }}
                  title={`Hapus ${tag.name}`}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus Tag"
        description={`Hapus tag "${deleteTarget?.name}"?`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.tag_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
