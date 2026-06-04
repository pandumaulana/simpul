import { Link, useRouterState } from '@tanstack/react-router'
import { useAuthStore } from '@/stores'
import { authApi } from '@/api'
import { usePendingCount } from '@/hooks/usePendingCount'

interface NavGroup {
  label: string
  items: Array<{ to: string; icon: string; label: string; soon?: boolean }>
}

const navGroups: NavGroup[] = [
  {
    label: 'KONTEN',
    items: [
      { to: '/articles', icon: '📰', label: 'Artikel' },
      { to: '/media', icon: '🖼', label: 'Media' },
      { to: '/categories', icon: '📁', label: 'Kategori' },
      { to: '/tags', icon: '🏷', label: 'Tag' },
    ],
  },
  {
    label: 'TIPE KONTEN',
    items: [
      { to: '/gallery', icon: '🖼', label: 'Gallery' },
      { to: '/videos', icon: '🎬', label: 'Video' },
      { to: '/epaper', icon: '📄', label: 'E-paper' },
      { to: '/pages', icon: '📝', label: 'Halaman Statis' },
    ],
  },
  {
    label: 'PENGELOLAAN',
    items: [
      { to: '/users', icon: '👥', label: 'User' },
      { to: '/iklan', icon: '📢', label: 'Iklan' },
      { to: '/comments', icon: '💬', label: 'Komentar' },
      { to: '/reports', icon: '📊', label: 'Laporan' },
      { to: '/donations', icon: '💝', label: 'Donasi' },
      { to: '/activity-log', icon: '📋', label: 'Audit Log' },
    ],
  },
  {
    label: 'SITE',
    items: [
      { to: '/sites', icon: '🌐', label: 'Manajemen Site' },
    ],
  },
]

export function LabelPanel() {
  const { clearUser } = useAuthStore()
  const router = useRouterState()
  const currentPath = router.location.pathname
  const pendingCount = usePendingCount()

  const handleLogout = async () => {
    await authApi.logout().catch(() => {})
    clearUser()
    window.location.href = '/login'
  }

  return (
    <div
      style={{
        width: 160,
        background: 'var(--sidebar-label-bg)',
        borderRight: '1px solid var(--sidebar-border)',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        flexShrink: 0,
      }}
    >
      <div style={{ padding: '12px 8px', flex: 1 }}>
        {navGroups.map((group) => (
          <div key={group.label} style={{ marginBottom: 16 }}>
            <div
              style={{
                fontSize: 9,
                color: 'var(--sidebar-text)',
                textTransform: 'uppercase',
                letterSpacing: 1,
                padding: '0 8px',
                marginBottom: 4,
              }}
            >
              {group.label}
            </div>
            {group.items.map((item) => {
              const isActive = currentPath.startsWith(item.to)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 8px',
                    borderRadius: 4,
                    textDecoration: 'none',
                    fontSize: 12,
                    color: isActive ? 'var(--sidebar-text-active)' : 'var(--sidebar-text)',
                    background: isActive ? 'var(--sidebar-active-bg)' : 'transparent',
                    transition: 'background 0.15s',
                  }}
                >
                  <span>{item.icon}</span>
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.to === '/articles' && pendingCount > 0 && (
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 700,
                        background: '#e63946',
                        color: '#fff',
                        padding: '1px 5px',
                        borderRadius: 8,
                        minWidth: 16,
                        textAlign: 'center',
                      }}
                    >
                      {pendingCount > 99 ? '99+' : pendingCount}
                    </span>
                  )}
                  {item.soon && (
                    <span
                      style={{
                        fontSize: 8,
                        background: '#e2e8f0',
                        color: '#94a3b8',
                        padding: '1px 4px',
                        borderRadius: 4,
                      }}
                    >
                      Soon
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        ))}
      </div>

      {/* Account + Logout */}
      <div style={{ padding: '8px', borderTop: '1px solid var(--sidebar-border)' }}>
        <Link
          to="/account"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '5px 8px',
            borderRadius: 4,
            textDecoration: 'none',
            fontSize: 12,
            color: currentPath.startsWith('/account') ? 'var(--sidebar-text-active)' : 'var(--sidebar-text)',
            background: currentPath.startsWith('/account') ? 'var(--sidebar-active-bg)' : 'transparent',
            marginBottom: 2,
          }}
        >
          <span>👤</span>
          <span>Akun Saya</span>
        </Link>
        <button
          onClick={handleLogout}
          style={{
            width: '100%',
            padding: '6px 8px',
            background: 'transparent',
            border: 'none',
            borderRadius: 4,
            color: 'var(--sidebar-text)',
            fontSize: 12,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          🚪 Logout
        </button>
      </div>
    </div>
  )
}
