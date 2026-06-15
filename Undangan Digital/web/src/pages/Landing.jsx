import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon'

export default function Landing() {
  const navigate = useNavigate()
  return (
    <div style={{ display: 'grid', placeItems: 'center', height: '100vh', flexDirection: 'column', gap: 16 }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 52, color: 'var(--c-primary)' }}>SIMPUL</div>
      <p style={{ color: 'var(--c-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <Icon name="heart" size={18} style={{ color: 'var(--c-accent)' }} />
        Undangan Digital
      </p>
      <div style={{ display: 'flex', gap: 12 }}>
        <button className="btn btn-outline" onClick={() => navigate('/login')}>Masuk</button>
        <button className="btn btn-primary" onClick={() => navigate('/register')}>Daftar Gratis</button>
      </div>
    </div>
  )
}
