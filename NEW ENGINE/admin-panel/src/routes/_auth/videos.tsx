import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/components/shared/ComingSoon'

export const Route = createFileRoute('/_auth/videos')({
  component: () => <ComingSoon title="Video" />,
})
