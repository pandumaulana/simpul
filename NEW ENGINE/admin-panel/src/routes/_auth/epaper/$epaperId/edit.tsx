import { createFileRoute, useParams } from '@tanstack/react-router'
import { EpaperEditorPage } from '@/pages/epaper/EpaperEditorPage'

function EditEpaperPage() {
  const { epaperId } = useParams({ strict: false }) as { epaperId: string }
  return <EpaperEditorPage epaperId={Number(epaperId)} />
}

export const Route = createFileRoute('/_auth/epaper/$epaperId/edit')({
  component: EditEpaperPage,
})
