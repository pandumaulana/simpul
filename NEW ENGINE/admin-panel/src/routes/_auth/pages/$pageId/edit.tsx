import { createFileRoute, useParams } from '@tanstack/react-router'
import { PageEditorPage } from '@/pages/pages/PageEditorPage'

function EditPagePage() {
  const { pageId } = useParams({ strict: false }) as { pageId: string }
  return <PageEditorPage pageId={Number(pageId)} />
}

export const Route = createFileRoute('/_auth/pages/$pageId/edit')({
  component: EditPagePage,
})
