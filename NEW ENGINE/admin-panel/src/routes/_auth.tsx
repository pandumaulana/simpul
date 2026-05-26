import { createFileRoute, redirect } from '@tanstack/react-router'
import { useAuthStore } from '@/stores'
import { AppLayout } from '@/components/layout'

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
  component: AppLayout,
})
