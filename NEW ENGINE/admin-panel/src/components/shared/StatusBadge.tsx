type Status = 'draft' | 'pending' | 'publish' | 'archive'

const statusConfig: Record<Status, { label: string; bg: string; color: string }> = {
  draft:   { label: 'Draft',   bg: '#dbeafe', color: '#1e40af' },
  pending: { label: 'Pending', bg: '#fef9c3', color: '#854d0e' },
  publish: { label: 'Publish', bg: '#dcfce7', color: '#15803d' },
  archive: { label: 'Archive', bg: '#f1f5f9', color: '#64748b' },
}

interface Props {
  status: string
}

export function StatusBadge({ status }: Props) {
  const cfg = statusConfig[status as Status] ?? { label: status, bg: '#f1f5f9', color: '#64748b' }
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 10px',
        borderRadius: 10,
        fontSize: 11,
        fontWeight: 600,
        background: cfg.bg,
        color: cfg.color,
        whiteSpace: 'nowrap',
      }}
    >
      {cfg.label}
    </span>
  )
}
