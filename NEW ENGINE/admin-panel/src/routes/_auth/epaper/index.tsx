import { createFileRoute } from '@tanstack/react-router'
import { EpaperPage } from '@/pages/epaper/EpaperPage'

export const Route = createFileRoute('/_auth/epaper/')({
  component: EpaperPage,
})
