import { useState, useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { usersApi, type UserPayload } from '@/api'
import { api } from '@/api'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface Site {
  site_id: number
  site_name: string
  site_domain: string
}

const ROLES = [
  { value: 'superadmin', label: 'Superadmin' },
  { value: 'admin',      label: 'Admin' },
  { value: 'editor',     label: 'Editor' },
  { value: 'author',     label: 'Author' },
  { value: 'viewer',     label: 'Viewer' },
]

interface Props {
  userId?: number
}

export function UserFormPage({ userId }: Props) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const isEdit = !!userId

  const [email, setEmail]       = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole]         = useState('author')
  const [siteIds, setSiteIds]   = useState<number[]>([])
  const [isActive, setIsActive] = useState(1)
  const [errors, setErrors]     = useState<Record<string, string>>({})

  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const { data: sites = [] } = useQuery<Site[]>({
    queryKey: ['sites'],
    queryFn: () => api.get<Site[]>('/admin/sites').then((r) => r.data),
  })

  const { data: existingUser } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => usersApi.get(userId!),
    enabled: isEdit,
  })

  useEffect(() => {
    if (existingUser) {
      setEmail(existingUser.email)
      setFullName(existingUser.full_name || '')
      setRole(existingUser.role)
      setSiteIds(existingUser.site_ids.map(Number))
      setIsActive(existingUser.is_active)
    }
  }, [existingUser])

  const createMutation = useMutation({
    mutationFn: (data: UserPayload) => usersApi.create(data),
    onSuccess: (user) => {
      qc.invalidateQueries({ queryKey: ['users'] })
      if (user.generated_password) {
        setGeneratedPassword(user.generated_password)
      }
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      const code = err.response?.data?.error
      if (code === 'email_exists') {
        setErrors({ email: 'Email sudah terdaftar' })
      } else {
        setErrors({ general: 'Gagal menyimpan user' })
      }
    },
  })

  const updateMutation = useMutation({
    mutationFn: (data: Partial<UserPayload>) => usersApi.update(userId!, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['user', userId] })
      navigate({ to: '/users' })
    },
    onError: () => {
      setErrors({ general: 'Gagal menyimpan perubahan' })
    },
  })

  const validate = () => {
    const e: Record<string, string> = {}
    if (!email.trim()) e.email = 'Email wajib diisi'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Format email tidak valid'
    if (!fullName.trim()) e.fullName = 'Nama lengkap wajib diisi'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    const payload: UserPayload = {
      email: email.trim(),
      full_name: fullName.trim(),
      role,
      site_ids: siteIds,
      is_active: isActive,
    }
    if (isEdit) {
      updateMutation.mutate(payload)
    } else {
      createMutation.mutate(payload)
    }
  }

  const toggleSite = (id: number) => {
    setSiteIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    )
  }

  const isPending = createMutation.isPending || updateMutation.isPending

  const fieldStyle = {
    marginBottom: 16,
  }

  const labelStyle: React.CSSProperties = {
    display: 'block',
    marginBottom: 4,
    fontSize: 13,
    fontWeight: 500,
    color: 'var(--sidebar-text-active)',
  }

  const errorStyle: React.CSSProperties = {
    fontSize: 11,
    color: '#dc2626',
    marginTop: 4,
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title={isEdit ? 'Edit User' : 'Tambah User Baru'}
        subtitle={isEdit ? `Edit akun user` : 'Buat akun baru — password akan di-generate otomatis'}
      />

      <div style={{ padding: 24, maxWidth: 560 }}>
        {errors.general && (
          <div
            style={{
              padding: '10px 14px',
              background: '#fee2e2',
              color: '#991b1b',
              borderRadius: 6,
              fontSize: 13,
              marginBottom: 16,
            }}
          >
            {errors.general}
          </div>
        )}

        <div style={fieldStyle}>
          <label style={labelStyle}>Email *</label>
          <Input
            value={email}
            onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: '' })) }}
            placeholder="contoh@email.com"
            disabled={isEdit}
            style={isEdit ? { opacity: 0.6 } : {}}
          />
          {errors.email && <p style={errorStyle}>{errors.email}</p>}
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Nama Lengkap *</label>
          <Input
            value={fullName}
            onChange={(e) => { setFullName(e.target.value); setErrors((p) => ({ ...p, fullName: '' })) }}
            placeholder="Nama lengkap"
          />
          {errors.fullName && <p style={errorStyle}>{errors.fullName}</p>}
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: 6,
              border: '1px solid var(--sidebar-border)',
              background: 'var(--topbar-bg)',
              color: 'var(--sidebar-text-active)',
              fontSize: 13,
            }}
          >
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>

        <div style={fieldStyle}>
          <label style={labelStyle}>Assign ke Site</label>
          <div
            style={{
              border: '1px solid var(--sidebar-border)',
              borderRadius: 6,
              padding: '8px 12px',
              background: 'var(--topbar-bg)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {sites.length === 0 ? (
              <span style={{ fontSize: 12, color: 'var(--sidebar-text)' }}>Memuat sites...</span>
            ) : (
              sites.map((site) => (
                <label
                  key={site.site_id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    cursor: 'pointer',
                    fontSize: 13,
                    color: 'var(--sidebar-text-active)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={siteIds.includes(site.site_id)}
                    onChange={() => toggleSite(site.site_id)}
                    style={{ width: 14, height: 14 }}
                  />
                  <span style={{ fontWeight: 500 }}>{site.site_name}</span>
                  <span style={{ fontSize: 11, color: 'var(--sidebar-text)' }}>
                    {site.site_domain}
                  </span>
                </label>
              ))
            )}
          </div>
        </div>

        {isEdit && (
          <div style={fieldStyle}>
            <label style={labelStyle}>Status</label>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                cursor: 'pointer',
                fontSize: 13,
              }}
            >
              <input
                type="checkbox"
                checked={isActive === 1}
                onChange={(e) => setIsActive(e.target.checked ? 1 : 0)}
                style={{ width: 14, height: 14 }}
              />
              <span style={{ color: 'var(--sidebar-text-active)' }}>Akun aktif</span>
            </label>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <Button
            onClick={handleSubmit}
            disabled={isPending}
            style={{ background: '#e63946', border: 'none', color: '#fff' }}
          >
            {isPending ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat User'}
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate({ to: '/users' })}
            disabled={isPending}
          >
            Batal
          </Button>
        </div>
      </div>

      {/* Generated password modal */}
      <Dialog open={!!generatedPassword} onOpenChange={(v) => { if (!v) { setGeneratedPassword(null); navigate({ to: '/users' }) } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Berhasil Dibuat</DialogTitle>
          </DialogHeader>
          <p style={{ fontSize: 13, color: 'var(--sidebar-text)', marginTop: 4 }}>
            Catat password di bawah dan kirimkan ke pengguna baru. Password tidak bisa dilihat lagi setelah dialog ini ditutup.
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
              onClick={() => {
                if (generatedPassword) {
                  navigator.clipboard.writeText(generatedPassword).then(() => {
                    setCopied(true)
                    setTimeout(() => setCopied(false), 2000)
                  })
                }
              }}
            >
              {copied ? '✓ Disalin' : 'Salin'}
            </Button>
          </div>
          <div style={{ marginTop: 12, textAlign: 'right' }}>
            <Button
              onClick={() => { setGeneratedPassword(null); navigate({ to: '/users' }) }}
              style={{ background: '#e63946', border: 'none', color: '#fff' }}
            >
              Selesai
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
