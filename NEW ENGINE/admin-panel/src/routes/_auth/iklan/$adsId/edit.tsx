import { createFileRoute } from '@tanstack/react-router'
import { AdsFormPage } from '@/pages/iklan/AdsFormPage'

export const Route = createFileRoute('/_auth/iklan/$adsId/edit')({
  component: function EditAdsPage() {
    const { adsId } = Route.useParams()
    return <AdsFormPage adsId={Number(adsId)} />
  },
})
