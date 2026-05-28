import { createFileRoute } from '@tanstack/react-router'
import { GalleryEditorPage } from '@/pages/gallery/GalleryEditorPage'

export const Route = createFileRoute('/_auth/gallery/new')({
  component: GalleryEditorPage,
})
