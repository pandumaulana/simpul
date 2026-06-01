import { Link, useRouterState } from '@tanstack/react-router'
import { useUIStore, useAuthStore } from '@/stores'

interface NavItem {
  to: string
  icon: string
  label: string
}

const navItems: NavItem[] = [
  { to: '/dashboard', icon: '⊞', label: 'Dashboard' },
  { to: '/articles', icon: '📰', label: 'Artikel' },
  { to: '/media', icon: '🖼', label: 'Media' },
  { to: '/categories', icon: '📁', label: 'Kategori' },
  { to: '/tags', icon: '🏷', label: 'Tag' },
]

export function IconBar() {
  const { toggleSidebar } = useUIStore()
  const { user } = useAuthStore()
  const router = useRouterState()
  const currentPath = router.location.pathname

  return (
    <div
      style={{
        width: 48,
        background: 'var(--sidebar-icon-bg)',
        borderRight: '1px solid var(--sidebar-border)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: 12,
        paddingBottom: 12,
        gap: 4,
        flexShrink: 0,
      }}
    >
      {/* Logo/toggle */}
      <button
        onClick={toggleSidebar}
        title="PANDU CMS — Toggle sidebar"
        style={{
          width: 32,
          height: 32,
          background: 'transparent',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          marginBottom: 16,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <img src="/logo.webp" alt="PANDU CMS" style={{ width: 28, height: 28, objectFit: 'contain' }} />
      </button>

      {navItems.map((item) => {
        const isActive = currentPath.startsWith(item.to)
        return (
          <Link
            key={item.to}
            to={item.to}
            title={item.label}
            style={{
              width: 32,
              height: 32,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 6,
              textDecoration: 'none',
              fontSize: 16,
              background: isActive ? 'var(--sidebar-active-bg)' : 'transparent',
              transition: 'background 0.15s',
            }}
          >
            {item.icon}
          </Link>
        )
      })}

      {/* Spacer */}
      <div style={{ flex: 1 }} />

      {/* User avatar → account page */}
      <Link
        to="/account"
        title={`${user?.name ?? ''} — Akun Saya`}
        style={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          background: currentPath.startsWith('/account') ? '#c1121f' : 'var(--accent)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 13,
          fontWeight: 700,
          flexShrink: 0,
          textDecoration: 'none',
        }}
      >
        {user?.name?.[0]?.toUpperCase() ?? '?'}
      </Link>
    </div>
  )
}
