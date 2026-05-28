import { useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { contentApi } from '@/api'
import { useAuthStore } from '@/stores'

const EDITOR_ROLES = ['superadmin', 'admin', 'editor']

export function usePendingToast() {
  const { user } = useAuthStore()
  const isEditor = EDITOR_ROLES.includes(user?.role ?? '')
  const prevCount = useRef<number | null>(null)

  const { data: count } = useQuery({
    queryKey: ['pending-count'],
    queryFn: contentApi.pendingCount,
    refetchInterval: 30_000,
    staleTime: 25_000,
    enabled: isEditor,
  })

  useEffect(() => {
    if (!isEditor || count === undefined) return

    if (prevCount.current !== null && count > prevCount.current) {
      const diff = count - prevCount.current
      showToast(diff)
    }
    prevCount.current = count
  }, [count, isEditor])
}

function showToast(newCount: number) {
  // In-page toast
  const el = document.createElement('div')
  el.textContent = `${newCount} artikel baru menunggu review`
  Object.assign(el.style, {
    position: 'fixed',
    bottom: '24px',
    left: '50%',
    transform: 'translateX(-50%)',
    background: '#1e293b',
    color: '#fff',
    padding: '10px 20px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
    zIndex: '9999',
    pointerEvents: 'none',
    transition: 'opacity 0.3s',
    opacity: '1',
  })
  document.body.appendChild(el)

  setTimeout(() => { el.style.opacity = '0' }, 3500)
  setTimeout(() => { el.remove() }, 3800)

  // Browser notification if permission granted
  if (Notification.permission === 'granted') {
    new Notification('Artikel Pending', {
      body: `${newCount} artikel menunggu review`,
      icon: '/favicon.ico',
    })
  } else if (Notification.permission === 'default') {
    Notification.requestPermission()
  }
}
