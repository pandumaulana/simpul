import { createFileRoute } from '@tanstack/react-router'
import { EpaperEditorPage } from '@/pages/epaper/EpaperEditorPage'

export const Route = createFileRoute('/_auth/epaper/new')({
  component: EpaperEditorPage,
})
