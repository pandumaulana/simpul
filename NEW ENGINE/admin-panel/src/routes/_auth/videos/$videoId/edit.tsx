import { createFileRoute, useParams } from '@tanstack/react-router'
import { VideoEditorPage } from '@/pages/videos/VideoEditorPage'

function EditVideoPage() {
  const { videoId } = useParams({ strict: false }) as { videoId: string }
  return <VideoEditorPage videoId={Number(videoId)} />
}

export const Route = createFileRoute('/_auth/videos/$videoId/edit')({
  component: EditVideoPage,
})
