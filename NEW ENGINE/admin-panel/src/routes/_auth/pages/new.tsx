import { createFileRoute } from '@tanstack/react-router'
import { PageEditorPage } from '@/pages/pages/PageEditorPage'

export const Route = createFileRoute('/_auth/pages/new')({
  component: PageEditorPage,
})
