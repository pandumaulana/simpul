import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

// Mock router hooks used by child components
import { vi } from 'vitest'
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
  useRouterState: () => ({ location: { pathname: '/dashboard' } }),
}))

// Mock dashboardApi
vi.mock('@/api', () => ({
  dashboardApi: {
    get: vi.fn().mockResolvedValue({
      stats: { total: 10, draft: 3, pending: 2, published_this_month: 5 },
      recent_articles: [],
      recent_media: [],
    }),
  },
}))

import { DashboardPage } from '../DashboardPage'

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

describe('DashboardPage', () => {
  it('renders stats labels', () => {
    render(<DashboardPage />, { wrapper })
    expect(screen.getByText('Total Artikel')).toBeTruthy()
    expect(screen.getByText('Draft')).toBeTruthy()
    expect(screen.getByText('Pending Review')).toBeTruthy()
    expect(screen.getByText('Publish Bulan Ini')).toBeTruthy()
  })

  it('renders section headings', () => {
    render(<DashboardPage />, { wrapper })
    expect(screen.getByText('Artikel Terbaru')).toBeTruthy()
    expect(screen.getByText('Media Terbaru')).toBeTruthy()
  })
})
