import { createFileRoute } from '@tanstack/react-router'
import { GalleryPage } from '@/pages/gallery/GalleryPage'

export const Route = createFileRoute('/_auth/gallery/')({
  component: GalleryPage,
})
