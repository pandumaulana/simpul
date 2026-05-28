import { createFileRoute, useParams } from '@tanstack/react-router'
import { SiteFormPage } from '@/pages/sites/SiteFormPage'

function EditSitePage() {
  const { siteId } = useParams({ strict: false }) as { siteId: string }
  return <SiteFormPage siteId={Number(siteId)} />
}

export const Route = createFileRoute('/_auth/sites/$siteId/edit')({
  component: EditSitePage,
})
