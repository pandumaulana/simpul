import { createFileRoute } from '@tanstack/react-router'
import { TagsPage } from '@/pages/tags/TagsPage'

export const Route = createFileRoute('/_auth/tags')({
  component: TagsPage,
})
