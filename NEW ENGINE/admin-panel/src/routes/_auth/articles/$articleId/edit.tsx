import { createFileRoute } from '@tanstack/react-router'
import { EditArticlePage } from '@/pages/articles/EditArticlePage'

export const Route = createFileRoute('/_auth/articles/$articleId/edit')({
  component: EditArticlePage,
})
