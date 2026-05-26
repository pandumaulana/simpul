interface Props {
  page: number
  total: number
  perPage: number
  onChange: (page: number) => void
}

export function Pagination({ page, total, perPage, onChange }: Props) {
  const totalPages = Math.ceil(total / perPage)
  if (totalPages <= 1) return null

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 16px',
        borderTop: '1px solid var(--sidebar-border)',
        fontSize: 13,
        color: 'var(--sidebar-text)',
      }}
    >
      <span>
        {(page - 1) * perPage + 1}–{Math.min(page * perPage, total)} dari {total}
      </span>
      <div style={{ display: 'flex', gap: 4 }}>
        <button
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          style={{
            padding: '4px 10px',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 4,
            background: 'transparent',
            cursor: page <= 1 ? 'default' : 'pointer',
            opacity: page <= 1 ? 0.4 : 1,
            color: 'var(--sidebar-text-active)',
          }}
        >
          ←
        </button>
        <span style={{ padding: '4px 8px' }}>
          {page} / {totalPages}
        </span>
        <button
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          style={{
            padding: '4px 10px',
            border: '1px solid var(--sidebar-border)',
            borderRadius: 4,
            background: 'transparent',
            cursor: page >= totalPages ? 'default' : 'pointer',
            opacity: page >= totalPages ? 0.4 : 1,
            color: 'var(--sidebar-text-active)',
          }}
        >
          →
        </button>
      </div>
    </div>
  )
}
