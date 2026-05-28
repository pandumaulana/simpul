import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { categoriesApi, type Category } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

function slugify(text: string) {
  return text.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}

export function CategoriesPage() {
  const qc = useQueryClient()
  const [newName, setNewName] = useState('')
  const [editTarget, setEditTarget] = useState<Category | null>(null)
  const [editName, setEditName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [inlineError, setInlineError] = useState<string | null>(null)

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
  })

  const createMutation = useMutation({
    mutationFn: (name: string) =>
      categoriesApi.create({ name, slug: slugify(name) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] })
      setNewName('')
      setInlineError(null)
    },
    onError: (err: { response?: { status: number } }) => {
      if (err.response?.status === 409) {
        setInlineError('Slug sudah digunakan, coba nama lain')
      } else {
        setInlineError('Gagal menyimpan')
      }
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      categoriesApi.update(id, { name, slug: slugify(name) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] })
      setEditTarget(null)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => categoriesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] })
      setDeleteTarget(null)
    },
  })

  const handleCreate = () => {
    const trimmed = newName.trim()
    if (!trimmed) {
      setInlineError('Nama kategori tidak boleh kosong')
      return
    }
    setInlineError(null)
    createMutation.mutate(trimmed)
  }

  const openEdit = (cat: Category) => {
    setEditTarget(cat)
    setEditName(cat.name)
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Kategori"
        subtitle="Kelola kategori artikel"
      />

      <div style={{ padding: 24 }}>
        {/* Inline create */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            marginBottom: 16,
            alignItems: 'flex-start',
          }}
        >
          <div style={{ flex: 1 }}>
            <Input
              placeholder="Nama kategori baru..."
              value={newName}
              onChange={(e) => { setNewName(e.target.value); setInlineError(null) }}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
            />
            {inlineError && (
              <p style={{ margin: '4px 0 0', fontSize: 12, color: '#dc2626' }}>{inlineError}</p>
            )}
          </div>
          <Button
            onClick={handleCreate}
            disabled={createMutation.isPending}
            style={{ background: '#e63946', border: 'none', whiteSpace: 'nowrap', color: '#fff' }}
          >
            {createMutation.isPending ? 'Menyimpan...' : '+ Tambah'}
          </Button>
        </div>

        {/* Table */}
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
          ) : categories.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>
              Belum ada kategori
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--sidebar-label-bg)' }}>
                  {['Nama', 'Slug', 'Aksi'].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '8px 16px',
                        textAlign: 'left',
                        fontSize: 11,
                        fontWeight: 600,
                        color: 'var(--sidebar-text)',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.category_id} style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
                    <td style={{ padding: '10px 16px', color: 'var(--sidebar-text-active)', fontWeight: 500 }}>
                      {cat.name}
                    </td>
                    <td style={{ padding: '10px 16px', color: 'var(--sidebar-text)', fontFamily: 'monospace', fontSize: 12 }}>
                      {cat.slug}
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Button variant="outline" size="sm" onClick={() => openEdit(cat)}>
                          Edit
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget(cat)}
                        >
                          Hapus
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Edit modal */}
      <Dialog open={!!editTarget} onOpenChange={(v) => !v && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Kategori</DialogTitle>
          </DialogHeader>
          <div style={{ paddingTop: 8 }}>
            <Label htmlFor="edit-name">Nama</Label>
            <Input
              id="edit-name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              style={{ marginTop: 4 }}
              onKeyDown={(e) =>
                e.key === 'Enter' &&
                editTarget &&
                updateMutation.mutate({ id: editTarget.category_id, name: editName })
              }
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Batal
            </Button>
            <Button
              onClick={() =>
                editTarget &&
                updateMutation.mutate({ id: editTarget.category_id, name: editName })
              }
              disabled={!editName.trim() || updateMutation.isPending}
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
        title="Hapus Kategori"
        description={`Hapus kategori "${deleteTarget?.name}"? Artikel yang menggunakan kategori ini tidak akan terhapus.`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.category_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />
    </div>
  )
}
