import { useUIStore } from '@/stores'

export function ThemeToggle() {
  const { theme, setTheme } = useUIStore()

  const next = theme === 'dark' ? 'light' : 'dark'
  const icon = theme === 'dark' ? '☀️' : '🌙'

  return (
    <button
      onClick={() => setTheme(next)}
      title={`Switch to ${next} mode`}
      style={{
        width: 36,
        height: 36,
        borderRadius: '50%',
        border: '1px solid var(--sidebar-border)',
        background: 'var(--sidebar-label-bg)',
        cursor: 'pointer',
        fontSize: 16,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon}
    </button>
  )
}
