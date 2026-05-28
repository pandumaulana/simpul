import { createFileRoute } from '@tanstack/react-router'
import { AdsFormPage } from '@/pages/iklan/AdsFormPage'

export const Route = createFileRoute('/_auth/iklan/new')({
  component: AdsFormPage,
})
