import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { api } from '@/api/axios'
import { LoginPage } from '../LoginPage'

// Mock TanStack Router hooks
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  useSearch: () => ({}),
}))

// Mock authStore
vi.mock('@/stores', () => ({
  useAuthStore: () => ({ setUser: vi.fn() }),
}))

// Mock authStore used in the axios interceptor's dynamic import
vi.mock('@/stores/authStore', () => ({
  useAuthStore: {
    getState: () => ({ clearUser: vi.fn() }),
  },
}))

const server = setupServer()

const originalBaseURL = api.defaults.baseURL
const originalAdapter = api.defaults.adapter

beforeAll(() => {
  // Use absolute base URL and http adapter so MSW node server can intercept in jsdom
  api.defaults.baseURL = 'http://localhost/api'
  ;(api.defaults as Record<string, unknown>).adapter = 'http'
  server.listen({ onUnhandledRequest: 'bypass' })
})

afterAll(() => {
  api.defaults.baseURL = originalBaseURL
  api.defaults.adapter = originalAdapter
  server.close()
})

afterEach(() => server.resetHandlers())

describe('LoginPage', () => {
  it('renders email and password fields', () => {
    render(<LoginPage />)
    expect(screen.getByLabelText(/email/i)).toBeTruthy()
    expect(screen.getByLabelText(/password/i)).toBeTruthy()
  })

  it('shows validation error if email is empty', async () => {
    render(<LoginPage />)
    fireEvent.click(screen.getByRole('button', { name: /masuk/i }))
    await waitFor(() => {
      expect(screen.getByText('Email wajib diisi')).toBeTruthy()
    })
  })

  it('shows error on 401 response', async () => {
    // Return 401 on both login and refresh so the interceptor clears and rejects
    server.use(
      http.post('http://localhost/api/auth/login', () =>
        HttpResponse.json({ error: 'invalid_credentials' }, { status: 401 }),
      ),
      http.post('http://localhost/api/auth/refresh', () =>
        HttpResponse.json({ error: 'unauthorized' }, { status: 401 }),
      ),
    )
    render(<LoginPage />)
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'a@b.com' } })
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'wrong' } })
    fireEvent.click(screen.getByRole('button', { name: /masuk/i }))
    await waitFor(() => {
      expect(screen.getByText('Email atau password salah')).toBeTruthy()
    })
  })
})
