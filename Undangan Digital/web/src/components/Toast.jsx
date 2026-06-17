// Toast.jsx — Toast notification display
import Icon from './Icon'

export default function Toast({ toasts }) {
  if (!toasts.length) return null
  return (
    <div className="toast-wrap">
      {toasts.map((t) => (
        <div key={t.id} className="toast">
          <Icon name="checkCircle" size={16} />
          {t.msg}
        </div>
      ))}
    </div>
  )
}
