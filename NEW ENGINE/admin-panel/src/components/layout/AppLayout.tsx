import { Outlet } from '@tanstack/react-router'
import { useUIStore } from '@/stores'
import { IconBar } from './IconBar'
import { LabelPanel } from './LabelPanel'
import { ThemeToggle } from './ThemeToggle'
import { usePendingToast } from '@/hooks/usePendingToast'

export function AppLayout() {
  const { sidebarCollapsed } = useUIStore()
  usePendingToast()

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        overflow: 'hidden',
        background: 'var(--content-bg)',
      }}
    >
      <IconBar />
      {!sidebarCollapsed && <LabelPanel />}
      <main
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            position: 'absolute',
            bottom: 16,
            right: 16,
            zIndex: 50,
          }}
        >
          <ThemeToggle />
        </div>
        <Outlet />
      </main>
    </div>
  )
}
