import { createFileRoute } from '@tanstack/react-router'
import { MediaPage } from '@/pages/media/MediaPage'

export const Route = createFileRoute('/_auth/media')({
  component: MediaPage,
})
