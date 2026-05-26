import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/components/shared/ComingSoon'

export const Route = createFileRoute('/_auth/users')({
  component: () => <ComingSoon title="Manajemen User" />,
})
