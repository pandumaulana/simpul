import { createFileRoute } from '@tanstack/react-router'
import { VideoEditorPage } from '@/pages/videos/VideoEditorPage'

export const Route = createFileRoute('/_auth/videos/new')({
  component: VideoEditorPage,
})
