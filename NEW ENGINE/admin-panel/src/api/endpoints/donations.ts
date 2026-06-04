import { api } from '../axios'

export interface Donation {
  id: number
  site_id: number
  article_id: number | null
  order_id: string
  donor_name: string | null
  donor_email: string | null
  amount: number
  message: string | null
  status: 'pending' | 'settlement' | 'expire' | 'cancel' | 'deny'
  payment_type: string | null
  paid_at: string | null
  created_at: string
  article_title: string | null
}

export interface DonationListResponse {
  data: Donation[]
  total: number
  page: number
  per_page: number
  last_page: number
}

export interface DonationListParams {
  site_id?: number
  status?: string
  date_from?: string
  date_to?: string
  page?: number
  per_page?: number
}

export const donationsApi = {
  list: (params?: DonationListParams) =>
    api.get<DonationListResponse>('/admin/donations', { params }).then((r) => r.data),
}
