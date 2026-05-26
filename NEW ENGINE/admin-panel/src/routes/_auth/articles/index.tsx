import { createFileRoute } from '@tanstack/react-router'
import { ArticlesPage } from '@/pages/articles/ArticlesPage'

export const Route = createFileRoute('/_auth/articles/')({
  component: ArticlesPage,
})
