import { createFileRoute } from '@tanstack/react-router'
import { ActivityLogPage } from '@/pages/activity-log/ActivityLogPage'

export const Route = createFileRoute('/_auth/activity-log/')({
  component: ActivityLogPage,
})
