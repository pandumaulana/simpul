import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api/auth'
import { useAuthStore } from '../store/authStore'

export default function Register() {
  const [form, setForm]       = useState({ name: '', email: '', password: '', password_confirmation: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const setAuth    = useAuthStore((s) => s.setAuth)
  const navigate   = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.password_confirmation) {
      setError('Password tidak cocok.')
      return
    }
    setLoading(true)
    try {
      const res = await register(form)
      setAuth(res.data.user, res.data.token)
      navigate('/dashboard')
    } catch (err) {
      const errs = err.response?.data?.errors
      setError(errs ? Object.values(errs).flat().join(' ') : (err.response?.data?.message || 'Pendaftaran gagal.'))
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

  const field = (key, label, type = 'text') => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ display: 'block', fontWeight: 700, fontSize: 13, marginBottom: 7 }}>{label}</label>
      <input type={type} required value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })} style={inp} />
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--c-bg)', padding: '40px 24px' }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 600, color: 'var(--c-primary)' }}>SIMPUL</div>
          <p style={{ color: 'var(--c-muted)', marginTop: 8 }}>Buat akun gratis</p>
        </div>
        <form onSubmit={submit} className="card" style={{ padding: 28 }}>
          {error && (
            <div style={{ color: '#c0392b', background: '#fdf0f0', borderRadius: 10, padding: '10px 14px', marginBottom: 18, fontSize: 14 }}>
              {error}
            </div>
          )}
          {field('name', 'Nama lengkap')}
          {field('email', 'Email', 'email')}
          {field('password', 'Password', 'password')}
          {field('password_confirmation', 'Ulangi password', 'password')}
          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', fontSize: 15, marginTop: 8 }}>
            {loading ? 'Mendaftar...' : 'Daftar Gratis'}
          </button>
          <p style={{ textAlign: 'center', marginTop: 18, fontSize: 14, color: 'var(--c-muted)' }}>
            Sudah punya akun?{' '}
            <Link to="/login" style={{ color: 'var(--c-accent)', fontWeight: 600 }}>Masuk</Link>
          </p>
        </form>
      </div>
    </div>
  )
}
