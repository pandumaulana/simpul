import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { usersApi, type User } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const ROLE_COLORS: Record<string, { bg: string; color: string }> = {
  superadmin: { bg: '#fee2e2', color: '#991b1b' },
  admin:      { bg: '#fef9c3', color: '#854d0e' },
  editor:     { bg: '#dbeafe', color: '#1d4ed8' },
  author:     { bg: '#dcfce7', color: '#166534' },
  viewer:     { bg: '#f1f5f9', color: '#475569' },
}

function RoleBadge({ role }: { role: string }) {
  const c = ROLE_COLORS[role] ?? ROLE_COLORS.viewer
  return (
    <span
      style={{
        fontSize: 11,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: 12,
        background: c.bg,
        color: c.color,
        textTransform: 'capitalize',
      }}
    >
      {role}
    </span>
  )
}

function InitialAvatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: '#e63946',
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.38,
        fontWeight: 700,
        flexShrink: 0,
      }}
    >
      {initials}
    </div>
  )
}

export function UsersPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)
  const [resetTarget, setResetTarget] = useState<User | null>(null)
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users', search, roleFilter],
    queryFn: () => usersApi.list({ q: search || undefined, role: roleFilter || undefined }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => usersApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      setDeleteTarget(null)
    },
  })

  const resetMutation = useMutation({
    mutationFn: (id: number) => usersApi.resetPassword(id),
    onSuccess: (data) => {
      setGeneratedPassword(data.generated_password)
      setResetTarget(null)
    },
  })

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const formatLastLogin = (dt: string | null) => {
    if (!dt) return '—'
    return new Date(dt).toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
    })
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Manajemen User"
        subtitle="Kelola akun dan hak akses pengguna"
        action={
          <Link to="/users/new">
            <Button style={{ background: '#e63946', border: 'none', color: '#fff' }}>
              + Tambah User
            </Button>
          </Link>
        }
      />

      <div style={{ padding: 24 }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <Input
            placeholder="Cari nama atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ maxWidth: 280 }}
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{
              padding: '0 10px',
              borderRadius: 6,
              border: '1px solid var(--sidebar-border)',
              background: 'var(--topbar-bg)',
              color: 'var(--sidebar-text-active)',
              fontSize: 13,
            }}
          >
            <option value="">Semua Role</option>
            <option value="superadmin">Superadmin</option>
            <option value="admin">Admin</option>
            <option value="editor">Editor</option>
            <option value="author">Author</option>
            <option value="viewer">Viewer</option>
          </select>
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
          ) : users.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--sidebar-text)' }}>
              Tidak ada user ditemukan
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
              <thead>
                <tr style={{ background: 'var(--sidebar-label-bg)' }}>
                  {['Pengguna', 'Role', 'Site', 'Status', 'Login Terakhir', 'Aksi'].map((h) => (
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
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.user_id}
                    style={{ borderBottom: '1px solid var(--sidebar-border)' }}
                  >
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <InitialAvatar name={user.full_name || user.email} />
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--sidebar-text-active)' }}>
                            {user.full_name || '—'}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <RoleBadge role={user.role} />
                    </td>
                    <td style={{ padding: '10px 16px', color: 'var(--sidebar-text)', fontSize: 12 }}>
                      {user.site_names.length > 0 ? user.site_names.join(', ') : '—'}
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: 12,
                          background: user.is_active ? '#dcfce7' : '#f1f5f9',
                          color: user.is_active ? '#166534' : '#64748b',
                        }}
                      >
                        {user.is_active ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 16px', color: 'var(--sidebar-text)', fontSize: 12 }}>
                      {formatLastLogin(user.last_login)}
                    </td>
                    <td style={{ padding: '10px 16px' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link to="/users/$userId/edit" params={{ userId: String(user.user_id) }}>
                          <Button variant="outline" size="sm">Edit</Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setResetTarget(user)}
                          style={{ fontSize: 11 }}
                        >
                          Reset PW
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget(user)}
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

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus User"
        description={`Hapus akun "${deleteTarget?.full_name || deleteTarget?.email}"? Tindakan ini tidak bisa dibatalkan.`}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.user_id)}
        onCancel={() => setDeleteTarget(null)}
        loading={deleteMutation.isPending}
      />

      {/* Reset password confirm */}
      <ConfirmDialog
        open={!!resetTarget}
        title="Reset Password"
        description={`Generate password baru untuk "${resetTarget?.full_name || resetTarget?.email}"? Password lama akan langsung tidak berlaku.`}
        onConfirm={() => resetTarget && resetMutation.mutate(resetTarget.user_id)}
        onCancel={() => setResetTarget(null)}
        loading={resetMutation.isPending}
      />

      {/* Show generated password */}
      <Dialog open={!!generatedPassword} onOpenChange={(v) => !v && setGeneratedPassword(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Password Baru</DialogTitle>
          </DialogHeader>
          <p style={{ fontSize: 13, color: 'var(--sidebar-text)', marginTop: 4 }}>
            Catat password ini dan kirimkan ke pengguna. Password tidak bisa dilihat lagi setelah dialog ini ditutup.
          </p>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 12,
              padding: '10px 14px',
              background: 'var(--sidebar-label-bg)',
              borderRadius: 6,
              border: '1px solid var(--sidebar-border)',
            }}
          >
            <code style={{ flex: 1, fontSize: 16, fontWeight: 700, letterSpacing: 2 }}>
              {generatedPassword}
            </code>
            <Button
              variant="outline"
              size="sm"
              onClick={() => generatedPassword && handleCopy(generatedPassword)}
            >
              {copied ? '✓ Disalin' : 'Salin'}
            </Button>
          </div>
          <div style={{ marginTop: 12, textAlign: 'right' }}>
            <Button
              onClick={() => setGeneratedPassword(null)}
              style={{ background: '#e63946', border: 'none', color: '#fff' }}
            >
              Tutup
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
