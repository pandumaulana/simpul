import { createFileRoute } from '@tanstack/react-router'
import { VideoPage } from '@/pages/videos/VideoPage'

export const Route = createFileRoute('/_auth/videos/')({
  component: VideoPage,
})
