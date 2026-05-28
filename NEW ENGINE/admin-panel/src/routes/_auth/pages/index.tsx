import { createFileRoute } from '@tanstack/react-router'
import { PagesPage } from '@/pages/pages/PagesPage'

export const Route = createFileRoute('/_auth/pages/')({
  component: PagesPage,
})
