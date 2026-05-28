import { createFileRoute } from '@tanstack/react-router'
import { AdsFormPage } from '@/pages/ads/AdsFormPage'

export const Route = createFileRoute('/_auth/ads/$adsId/edit')({
  component: function EditAdsPage() {
    const { adsId } = Route.useParams()
    return <AdsFormPage adsId={Number(adsId)} />
  },
})
