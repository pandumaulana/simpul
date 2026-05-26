import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@tanstack/react-router', () => ({
  useRouterState: () => ({ location: { pathname: '/categories' } }),
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}))

vi.mock('@/api', () => ({
  categoriesApi: {
    list: vi.fn().mockResolvedValue([
      { category_id: 1, name: 'Nasional', slug: 'nasional', site_id: 1, description: null, created_at: '' },
    ]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

import { CategoriesPage } from '../CategoriesPage'

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  )
}

describe('CategoriesPage', () => {
  it('renders page title', () => {
    render(<CategoriesPage />, { wrapper })
    expect(screen.getByText('Kategori')).toBeTruthy()
  })

  it('renders create input', () => {
    render(<CategoriesPage />, { wrapper })
    expect(screen.getByPlaceholderText('Nama kategori baru...')).toBeTruthy()
  })
})
