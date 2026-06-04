import { createFileRoute } from '@tanstack/react-router'
import { DonationsPage } from '@/pages/donations/DonationsPage'

export const Route = createFileRoute('/_auth/donations/')({
  component: DonationsPage,
})
