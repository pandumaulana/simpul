import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../api/auth'
import { useAuthStore } from '../store/authStore'

export default function Login() {
  const [form, setForm]       = useState({ email: '', password: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const setAuth    = useAuthStore((s) => s.setAuth)
  const navigate   = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await login(form)
      setAuth(res.data.user, res.data.token)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Login gagal.')
    } finally {
      setLoading(false)
    }
  }

  const inp = {
    width: '100%', padding: '11px 14px',
    border: '1px solid var(--c-border-d)', borderRadius: 11,
    font: 'inherit', fontSize: 14,
    background: 'var(--c-bg)', color: 'var(--c-ink)', outline: 'none',
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--c-bg)' }}>
      <div style={{ width: '100%', maxWidth: 400, padding: '0 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 600, color: 'var(--c-primary)' }}>SIMPUL</div>
          <p style={{ color: 'var(--c-muted)', marginTop: 8 }}>Masuk ke akun Anda</p>
        </div>
        <form onSubmit={submit} className="card" style={{ padding: 28 }}>
          {error && (
            <div style={{ color: '#c0392b', background: '#fdf0f0', borderRadius: 10, padding: '10px 14px', marginBottom: 18, fontSize: 14 }}>
              {error}
            </div>
          )}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontWeight: 700, fontSize: 13, marginBottom: 7 }}>Email</label>
            <input type="email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} style={inp} />
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontWeight: 700, fontSize: 13, marginBottom: 7 }}>Password</label>
            <input type="password" required value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} style={inp} />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', fontSize: 15 }}>
            {loading ? 'Masuk...' : 'Masuk'}
          </button>
          <p style={{ textAlign: 'center', marginTop: 18, fontSize: 14, color: 'var(--c-muted)' }}>
            Belum punya akun?{' '}
            <Link to="/register" style={{ color: 'var(--c-accent)', fontWeight: 600 }}>Daftar</Link>
          </p>
        </form>
      </div>
    </div>
  )
}
