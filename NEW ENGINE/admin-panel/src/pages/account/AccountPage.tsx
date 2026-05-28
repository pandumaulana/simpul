import { useState, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { authApi, meApi, type UserProfile } from '@/api'
import { useAuthStore } from '@/stores'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const STORAGE_URL = import.meta.env.VITE_STORAGE_URL ?? '/storage'

function Avatar({ src, name }: { src?: string | null; name: string }) {
  const [errored, setErrored] = useState(false)
  if (src && !errored) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setErrored(true)}
        style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--sidebar-border)' }}
      />
    )
  }
  return (
    <div style={{
      width: 80, height: 80, borderRadius: '50%', background: '#e63946',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 28, fontWeight: 700, color: '#fff',
      border: '2px solid var(--sidebar-border)',
    }}>
      {name.charAt(0).toUpperCase()}
    </div>
  )
}

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{
      background: 'var(--topbar-bg)', border: '1px solid var(--sidebar-border)',
      borderRadius: 8, marginBottom: 20,
    }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--sidebar-border)', fontSize: 14, fontWeight: 600, color: 'var(--sidebar-text-active)' }}>
        {title}
      </div>
      <div style={{ padding: 20 }}>
        {children}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--sidebar-text)', marginBottom: 5 }}>
        {label}
      </label>
      {children}
    </div>
  )
}

export function AccountPage() {
  const qc = useQueryClient()
  const { setUser } = useAuthStore()
  const fileRef = useRef<HTMLInputElement>(null)

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ['me'],
    queryFn: () => authApi.me(),
  })

  // Profile form state
  const [fullName, setFullName]     = useState('')
  const [dispName, setDispName]     = useState('')
  const [bio, setBio]               = useState('')
  const [twitter, setTwitter]       = useState('')
  const [instagram, setInstagram]   = useState('')
  const [facebook, setFacebook]     = useState('')
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [profileInit, setProfileInit] = useState(false)

  // Populate fields once data loads
  if (profile && !profileInit) {
    setFullName(profile.full_name ?? profile.name ?? '')
    setDispName(profile.display_name ?? '')
    setBio(profile.bio ?? '')
    setTwitter(profile.social_media?.twitter ?? '')
    setInstagram(profile.social_media?.instagram ?? '')
    setFacebook(profile.social_media?.facebook ?? '')
    setProfileInit(true)
  }

  const updateMut = useMutation({
    mutationFn: () => meApi.update({
      full_name: fullName,
      display_name: dispName,
      bio,
      social_media: { twitter, instagram, facebook },
    }),
    onSuccess: (updated) => {
      qc.setQueryData(['me'], updated)
      setUser({ id: updated.id, email: updated.email, name: updated.name, role: updated.role, site_ids: updated.site_ids })
      setProfileMsg({ type: 'ok', text: 'Profil berhasil disimpan.' })
      setTimeout(() => setProfileMsg(null), 3000)
    },
    onError: () => setProfileMsg({ type: 'err', text: 'Gagal menyimpan profil.' }),
  })

  const photoMut = useMutation({
    mutationFn: (file: File) => meApi.uploadPhoto(file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }),
  })

  // Password form state
  const [curPass, setCurPass]   = useState('')
  const [newPass, setNewPass]   = useState('')
  const [confPass, setConfPass] = useState('')
  const [passMsg, setPassMsg]   = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const passMut = useMutation({
    mutationFn: () => meApi.changePassword({ current_password: curPass, new_password: newPass, confirm_password: confPass }),
    onSuccess: (res) => {
      setPassMsg({ type: 'ok', text: res.message })
      setCurPass(''); setNewPass(''); setConfPass('')
      setTimeout(() => setPassMsg(null), 3000)
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.error ?? 'Gagal mengubah password.'
      setPassMsg({ type: 'err', text: msg })
    },
  })

  const inputStyle: React.CSSProperties = {
    width: '100%', maxWidth: 420, height: 36, fontSize: 13,
  }

  if (isLoading) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <PageHeader title="Akun Saya" subtitle="Kelola profil dan keamanan" />
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--sidebar-text)' }}>Memuat…</div>
      </div>
    )
  }

  const picUrl = profile?.profile_picture
    ? (profile.profile_picture.startsWith('http') ? profile.profile_picture : `${STORAGE_URL}/${profile.profile_picture}`)
    : null

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <PageHeader
        title="Akun Saya"
        subtitle={profile?.email ?? ''}
      />

      <div style={{ padding: 24, maxWidth: 560 }}>

        {/* Profile section */}
        <SectionCard title="Profil">
          {/* Avatar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
            <Avatar src={picUrl} name={fullName || profile?.email || 'U'} />
            <div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fileRef.current?.click()}
                disabled={photoMut.isPending}
              >
                {photoMut.isPending ? 'Mengunggah…' : 'Ganti Foto'}
              </Button>
              <div style={{ fontSize: 11, color: 'var(--sidebar-text)', marginTop: 4 }}>
                JPG, PNG, WebP • maks. 2MB
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) photoMut.mutate(f)
                e.target.value = ''
              }}
            />
          </div>

          <Field label="Nama Lengkap *">
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} style={inputStyle} />
          </Field>
          <Field label="Nama Tampilan">
            <Input value={dispName} onChange={(e) => setDispName(e.target.value)} style={inputStyle} placeholder="Nama yang ditampilkan ke publik" />
          </Field>
          <Field label="Bio">
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              style={{
                width: '100%', maxWidth: 420, padding: '6px 10px', fontSize: 13,
                border: '1px solid var(--sidebar-border)', borderRadius: 6,
                background: 'var(--topbar-bg)', color: 'var(--sidebar-text-active)',
                resize: 'vertical', boxSizing: 'border-box',
              }}
            />
          </Field>

          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--sidebar-text)', marginBottom: 8 }}>Media Sosial</div>
          <Field label="Twitter / X">
            <Input value={twitter} onChange={(e) => setTwitter(e.target.value)} style={inputStyle} placeholder="@username" />
          </Field>
          <Field label="Instagram">
            <Input value={instagram} onChange={(e) => setInstagram(e.target.value)} style={inputStyle} placeholder="@username" />
          </Field>
          <Field label="Facebook">
            <Input value={facebook} onChange={(e) => setFacebook(e.target.value)} style={inputStyle} placeholder="URL atau username" />
          </Field>

          {profileMsg && (
            <div style={{
              padding: '8px 12px', borderRadius: 6, fontSize: 13, marginBottom: 12,
              background: profileMsg.type === 'ok' ? '#dcfce7' : '#fee2e2',
              color: profileMsg.type === 'ok' ? '#166534' : '#991b1b',
            }}>
              {profileMsg.text}
            </div>
          )}

          <Button
            onClick={() => updateMut.mutate()}
            disabled={updateMut.isPending || !fullName.trim()}
            style={{ background: '#e63946', border: 'none', color: '#fff' }}
          >
            {updateMut.isPending ? 'Menyimpan…' : 'Simpan Profil'}
          </Button>
        </SectionCard>

        {/* Change password section */}
        <SectionCard title="Ubah Password">
          <Field label="Password Saat Ini">
            <Input type="password" value={curPass} onChange={(e) => setCurPass(e.target.value)} style={inputStyle} />
          </Field>
          <Field label="Password Baru">
            <Input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} style={inputStyle} placeholder="Minimal 8 karakter" />
          </Field>
          <Field label="Konfirmasi Password Baru">
            <Input type="password" value={confPass} onChange={(e) => setConfPass(e.target.value)} style={inputStyle} />
          </Field>

          {passMsg && (
            <div style={{
              padding: '8px 12px', borderRadius: 6, fontSize: 13, marginBottom: 12,
              background: passMsg.type === 'ok' ? '#dcfce7' : '#fee2e2',
              color: passMsg.type === 'ok' ? '#166534' : '#991b1b',
            }}>
              {passMsg.text}
            </div>
          )}

          <Button
            onClick={() => passMut.mutate()}
            disabled={passMut.isPending || !curPass || newPass.length < 8 || newPass !== confPass}
            style={{ background: '#e63946', border: 'none', color: '#fff' }}
          >
            {passMut.isPending ? 'Menyimpan…' : 'Ubah Password'}
          </Button>
        </SectionCard>

      </div>
    </div>
  )
}
