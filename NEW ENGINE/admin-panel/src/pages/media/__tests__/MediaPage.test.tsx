import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@tanstack/react-router', () => ({
  useRouterState: () => ({ location: { pathname: '/media' } }),
}))

vi.mock('@/api', () => ({
  mediaApi: {
    list: vi.fn().mockResolvedValue({ data: [], total: 0, page: 1 }),
    upload: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

import { MediaPage } from '../MediaPage'

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  )
}

describe('MediaPage', () => {
  it('renders page title', () => {
    render(<MediaPage />, { wrapper })
    expect(screen.getByText('Media')).toBeTruthy()
  })

  it('renders upload zone', () => {
    render(<MediaPage />, { wrapper })
    expect(screen.getByText(/drag & drop/i)).toBeTruthy()
  })
})
