import { createFileRoute } from '@tanstack/react-router'
import { SiteFormPage } from '@/pages/sites/SiteFormPage'

export const Route = createFileRoute('/_auth/sites/new')({
  component: SiteFormPage,
})
