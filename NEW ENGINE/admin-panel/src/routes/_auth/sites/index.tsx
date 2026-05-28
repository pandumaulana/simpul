import { createFileRoute } from '@tanstack/react-router'
import { SitesPage } from '@/pages/sites/SitesPage'

export const Route = createFileRoute('/_auth/sites/')({
  component: SitesPage,
})
