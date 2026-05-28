import { createFileRoute, useParams } from '@tanstack/react-router'
import { GalleryEditorPage } from '@/pages/gallery/GalleryEditorPage'

function EditGalleryPage() {
  const { galleryId } = useParams({ strict: false }) as { galleryId: string }
  return <GalleryEditorPage galleryId={Number(galleryId)} />
}

export const Route = createFileRoute('/_auth/gallery/$galleryId/edit')({
  component: EditGalleryPage,
})
