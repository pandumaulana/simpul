import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useParams: () => ({ articleId: undefined }),
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}))

vi.mock('@/stores', () => ({
  useAuthStore: () => ({ user: { role: 'editor' } }),
}))

vi.mock('@/api', () => ({
  articlesApi: { get: vi.fn(), create: vi.fn(), update: vi.fn(), changeStatus: vi.fn() },
  categoriesApi: { list: vi.fn().mockResolvedValue([]) },
  tagsApi: { list: vi.fn().mockResolvedValue([]), create: vi.fn() },
}))

vi.mock('@tiptap/react', () => ({
  useEditor: () => null,
  EditorContent: () => <div data-testid="editor" />,
}))

import { ArticleEditorPage } from '../ArticleEditorPage'

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  )
}

describe('ArticleEditorPage', () => {
  it('renders new article heading', () => {
    render(<ArticleEditorPage />, { wrapper })
    expect(screen.getByText('Artikel Baru')).toBeTruthy()
  })

  it('renders title input', () => {
    render(<ArticleEditorPage />, { wrapper })
    expect(screen.getByPlaceholderText('Judul artikel...')).toBeTruthy()
  })

  it('renders save draft button', () => {
    render(<ArticleEditorPage />, { wrapper })
    expect(screen.getByText('Simpan Draft')).toBeTruthy()
  })

  it('renders SEO section', () => {
    render(<ArticleEditorPage />, { wrapper })
    expect(screen.getByText('SEO')).toBeTruthy()
  })
})
