// PhoneFrame.jsx — Mobile phone frame wrapper ported from prototype
export default function PhoneFrame({ children, width = 375 }) {
  return (
    <div style={{
      width,
      borderRadius: 44,
      border: '10px solid #1C1018',
      background: '#1C1018',
      boxShadow: '0 30px 80px rgba(0,0,0,.35), inset 0 0 0 1px rgba(255,255,255,.08)',
      overflow: 'hidden',
      position: 'relative',
    }}>
      <div style={{
        height: 28,
        background: '#1C1018',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <div style={{ width: 80, height: 6, background: '#333', borderRadius: 3 }} />
      </div>
      <div style={{
        borderRadius: '34px 34px 0 0',
        overflow: 'hidden',
        background: 'var(--c-bg)',
        maxHeight: '85vh',
        overflowY: 'auto',
      }}>
        {children}
      </div>
    </div>
  )
}
