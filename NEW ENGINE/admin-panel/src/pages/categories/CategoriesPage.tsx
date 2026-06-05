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
  const [editOrder, setEditOrder] = useState(0)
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
    mutationFn: ({ id, name, sort_order }: { id: number; name: string; sort_order: number }) =>
      categoriesApi.update(id, { name, slug: slugify(name), sort_order }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] })
      setEditTarget(null)
    },
  })

  const toggleMenuMutation = useMutation({
    mutationFn: ({ id, val }: { id: number; val: number }) =>
      categoriesApi.update(id, { show_in_menu: val }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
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
    setEditOrder(cat.sort_order ?? 0)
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
                  {['Urutan', 'Nama', 'Slug', 'Menu Utama', 'Aksi'].map((h) => (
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
                {categories.map((cat) => {
                  const inMenu = Number(cat.show_in_menu) !== 0
                  return (
                    <tr key={cat.category_id} style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
                      <td style={{ padding: '10px 16px', width: 72 }}>
                        <input
                          type="number"
                          defaultValue={cat.sort_order ?? 0}
                          min={0}
                          onBlur={(e) => {
                            const val = parseInt(e.target.value) || 0
                            if (val !== (cat.sort_order ?? 0))
                              categoriesApi.update(cat.category_id, { sort_order: val })
                                .then(() => qc.invalidateQueries({ queryKey: ['categories'] }))
                          }}
                          style={{
                            width: 52, padding: '3px 6px', fontSize: 13, textAlign: 'center',
                            border: '1px solid var(--sidebar-border)', borderRadius: 6,
                            background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)',
                          }}
                        />
                      </td>
                      <td style={{ padding: '10px 16px', color: 'var(--sidebar-text-active)', fontWeight: 500 }}>
                        {cat.name}
                      </td>
                      <td style={{ padding: '10px 16px', color: 'var(--sidebar-text)', fontFamily: 'monospace', fontSize: 12 }}>
                        {cat.slug}
                      </td>
                      <td style={{ padding: '10px 16px' }}>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={inMenu}
                          onClick={() => toggleMenuMutation.mutate({ id: cat.category_id, val: inMenu ? 0 : 1 })}
                          style={{
                            position: 'relative',
                            display: 'inline-flex',
                            width: 44,
                            height: 24,
                            borderRadius: 12,
                            border: 'none',
                            cursor: 'pointer',
                            background: inMenu ? '#22c55e' : 'var(--sidebar-border)',
                            transition: 'background 0.2s',
                            flexShrink: 0,
                          }}
                        >
                          <span style={{
                            position: 'absolute',
                            top: 3,
                            left: inMenu ? 23 : 3,
                            width: 18,
                            height: 18,
                            borderRadius: '50%',
                            background: '#fff',
                            transition: 'left 0.2s',
                            boxShadow: '0 1px 3px rgba(0,0,0,.2)',
                          }} />
                        </button>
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
                  )
                })}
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
          <div style={{ paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <Label htmlFor="edit-name">Nama</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                style={{ marginTop: 4 }}
                onKeyDown={(e) =>
                  e.key === 'Enter' && editTarget &&
                  updateMutation.mutate({ id: editTarget.category_id, name: editName, sort_order: editOrder })
                }
              />
            </div>
            <div>
              <Label htmlFor="edit-order">Urutan Menu</Label>
              <Input
                id="edit-order"
                type="number"
                min={0}
                value={editOrder}
                onChange={(e) => setEditOrder(parseInt(e.target.value) || 0)}
                style={{ marginTop: 4, width: 100 }}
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
                updateMutation.mutate({ id: editTarget.category_id, name: editName, sort_order: editOrder })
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
