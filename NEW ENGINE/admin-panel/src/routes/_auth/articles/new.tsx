import { createFileRoute } from '@tanstack/react-router'
import { NewArticlePage } from '@/pages/articles/NewArticlePage'

export const Route = createFileRoute('/_auth/articles/new')({
  component: NewArticlePage,
})
