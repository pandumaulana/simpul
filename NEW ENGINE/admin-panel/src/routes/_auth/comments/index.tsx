import { createFileRoute } from '@tanstack/react-router'
import { CommentsPage } from '@/pages/comments/CommentsPage'

export const Route = createFileRoute('/_auth/comments/')({
  component: CommentsPage,
})
