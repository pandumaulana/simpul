import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { QueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useUIStore } from '@/stores'
import { authApi } from '@/api'
import { useAuthStore } from '@/stores'

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
})

function RootComponent() {
  const { theme } = useUIStore()
  const { setUser } = useAuthStore()

  useEffect(() => {
    // Apply theme
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else if (theme === 'light') {
      root.classList.remove('dark')
    } else {
      // system
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      root.classList.toggle('dark', prefersDark)
    }
  }, [theme])

  useEffect(() => {
    // Restore session on app mount
    authApi.me().then(setUser).catch(() => {})
  }, [])

  return <Outlet />
}
