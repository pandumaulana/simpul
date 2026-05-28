import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { authApi } from '@/api'
import { useAuthStore } from '@/stores'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function LoginPage() {
  const navigate = useNavigate()
  const search = useSearch({ strict: false }) as { redirect?: string }

  const { setUser } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!email.trim()) { setError('Email wajib diisi'); return }
    if (!password.trim()) { setError('Password wajib diisi'); return }

    setLoading(true)
    try {
      const user = await authApi.login({ email, password })
      setUser(user)
      const redirectTo = search.redirect ?? '/dashboard'
      navigate({ to: redirectTo as '/' })
    } catch (err: unknown) {
      const res = (err as { response?: { status: number; data?: { error?: string; retry_after?: number } } })?.response
      if (res?.status === 429) {
        const wait = res.data?.retry_after
        const mins = wait ? Math.ceil(wait / 60) : 15
        setError(`Terlalu banyak percobaan. Coba lagi dalam ${mins} menit.`)
      } else if (res?.status === 401) {
        setError('Email atau password salah')
      } else {
        setError('Terjadi kesalahan, coba lagi')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--content-bg)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 380,
          padding: '32px 28px',
          background: 'var(--topbar-bg)',
          border: '1px solid var(--sidebar-border)',
          borderRadius: 8,
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
        }}
      >
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 44,
              height: 44,
              background: '#e63946',
              borderRadius: 8,
              color: '#fff',
              fontWeight: 700,
              fontSize: 18,
              marginBottom: 8,
            }}
          >
            A
          </div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: 'var(--sidebar-text-active)' }}>
            ANS Admin
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--sidebar-text)' }}>
            Masuk ke panel manajemen
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <Label htmlFor="email" style={{ fontSize: 13 }}>Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@haiindonesia.com"
              disabled={loading}
              style={{ marginTop: 4 }}
              autoComplete="email"
            />
          </div>

          <div>
            <Label htmlFor="password" style={{ fontSize: 13 }}>Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={loading}
              style={{ marginTop: 4 }}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <p
              style={{
                margin: 0,
                padding: '8px 12px',
                background: '#fee2e2',
                color: '#dc2626',
                borderRadius: 4,
                fontSize: 13,
              }}
            >
              {error}
            </p>
          )}

          <Button type="submit" disabled={loading} style={{ background: '#e63946', border: 'none' }}>
            {loading ? 'Masuk...' : 'Masuk'}
          </Button>
        </form>
      </div>
    </div>
  )
}
