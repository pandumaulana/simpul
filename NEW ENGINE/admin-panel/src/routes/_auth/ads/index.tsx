import { createFileRoute } from '@tanstack/react-router'
import { AdsPage } from '@/pages/ads/AdsPage'

export const Route = createFileRoute('/_auth/ads/')({
  component: AdsPage,
})
