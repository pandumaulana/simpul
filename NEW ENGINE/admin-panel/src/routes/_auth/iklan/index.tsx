import { createFileRoute } from '@tanstack/react-router'
import { AdsPage } from '@/pages/iklan/AdsPage'

export const Route = createFileRoute('/_auth/iklan/')({
  component: AdsPage,
})
