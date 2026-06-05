import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useAuthStore } from '@/stores'
import { AppLayout } from '@/components/layout'

function AuthLayout() {
  const router = useRouter()

  useEffect(() => {
    const handler = () => router.navigate({ to: '/login', replace: true })
    window.addEventListener('auth:expired', handler)
    return () => window.removeEventListener('auth:expired', handler)
  }, [router])

  return <AppLayout />
}

export const Route = createFileRoute('/_auth')({
  beforeLoad: ({ location }) => {
    const user = useAuthStore.getState().user
    if (!user) {
      throw redirect({
        to: '/login',
        search: { redirect: location.href },
      })
    }
  },
  component: AuthLayout,
})
