import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useRouterState: () => ({ location: { pathname: '/articles' } }),
}))

vi.mock('@/stores', () => ({
  useAuthStore: () => ({ user: { role: 'admin' } }),
}))

vi.mock('@/api', () => ({
  articlesApi: {
    list: vi.fn().mockResolvedValue({ data: [], total: 0, page: 1, per_page: 20 }),
    delete: vi.fn(),
    changeStatus: vi.fn(),
  },
}))

import { ArticlesPage } from '../ArticlesPage'

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  )
}

describe('ArticlesPage', () => {
  it('renders page title', () => {
    render(<ArticlesPage />, { wrapper })
    expect(screen.getByText('Artikel')).toBeTruthy()
  })

  it('renders status filter tabs', () => {
    render(<ArticlesPage />, { wrapper })
    expect(screen.getByText('Semua')).toBeTruthy()
    expect(screen.getByText('Draft')).toBeTruthy()
    expect(screen.getByText('Pending')).toBeTruthy()
    expect(screen.getByText('Publish')).toBeTruthy()
  })

  it('renders new article button', () => {
    render(<ArticlesPage />, { wrapper })
    expect(screen.getByText('+ Artikel Baru')).toBeTruthy()
  })
})
