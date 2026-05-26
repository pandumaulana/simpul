import type { ReactNode } from 'react'

interface Props {
  title: string
  subtitle?: string
  action?: ReactNode
}

export function PageHeader({ title, subtitle, action }: Props) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '20px 24px 16px',
        borderBottom: '1px solid var(--sidebar-border)',
        background: 'var(--topbar-bg)',
        flexShrink: 0,
      }}
    >
      <div>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: 'var(--sidebar-text-active)' }}>
          {title}
        </h1>
        {subtitle && (
          <p style={{ margin: '2px 0 0', fontSize: 13, color: 'var(--sidebar-text)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}
