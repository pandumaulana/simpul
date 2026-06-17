import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Login    from './pages/Login'
import Register from './pages/Register'

// Lazy-loaded pages (not yet built — will be added in Tasks 10-13)
const Landing        = lazy(() => import('./pages/Landing'))
const Dashboard      = lazy(() => import('./pages/Dashboard'))
const Editor         = lazy(() => import('./pages/Editor'))
const InvitationView = lazy(() => import('./pages/InvitationView'))

const Fallback = () => (
  <div style={{ display: 'grid', placeItems: 'center', height: '100vh', color: 'var(--c-muted)', fontFamily: 'var(--font-sans)' }}>
    Memuat...
  </div>
)

export default function App() {
  const navigate = useNavigate()
  useEffect(() => {
    const handler = () => navigate('/login')
    window.addEventListener('simpul:session-expired', handler)
    return () => window.removeEventListener('simpul:session-expired', handler)
  }, [navigate])

  return (
    <Suspense fallback={<Fallback />}>
      <Routes>
        <Route path="/"        element={<Landing />} />
        <Route path="/login"   element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/u/:slug" element={<InvitationView />} />

        <Route path="/dashboard" element={
          <ProtectedRoute><Dashboard /></ProtectedRoute>
        } />
        <Route path="/editor/:id" element={
          <ProtectedRoute><Editor /></ProtectedRoute>
        } />
        <Route path="/editor/new" element={
          <ProtectedRoute><Editor /></ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
