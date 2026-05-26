interface Props {
  title: string
}

export function ComingSoon({ title }: Props) {
  return (
    <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
      <h2>{title}</h2>
      <p>Fitur ini akan tersedia di versi berikutnya.</p>
    </div>
  )
}
