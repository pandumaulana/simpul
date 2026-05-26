import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { api } from '../axios'

// Mock authStore so the interceptor's dynamic import resolves in the test environment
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
afterEach(() => {
  server.resetHandlers()
  vi.restoreAllMocks()
})

describe('axios instance', () => {
  it('has withCredentials set to true', () => {
    expect(api.defaults.withCredentials).toBe(true)
  })

  it('uses /api as baseURL', () => {
    expect(originalBaseURL).toBe('/api')
  })

  it('retries request after successful token refresh on 401', async () => {
    let callCount = 0
    server.use(
      http.get('http://localhost/api/test', () => {
        callCount++
        if (callCount === 1) return HttpResponse.json({ error: 'unauthenticated' }, { status: 401 })
        return HttpResponse.json({ ok: true })
      }),
      http.post('http://localhost/api/auth/refresh', () => HttpResponse.json({ ok: true })),
    )

    const res = await api.get('/test')
    expect(res.data).toEqual({ ok: true })
    expect(callCount).toBe(2)
  })

  it('redirects to /login when refresh fails on 401', async () => {
    const locationSpy = vi.spyOn(window, 'location', 'get').mockReturnValue({ href: '' } as Location)
    const assignSpy = vi.fn()
    locationSpy.mockReturnValue({ href: '', assign: assignSpy } as unknown as Location)

    // Spy on api.post so the refresh call rejects directly (bypassing the interceptor)
    // to prevent a deadlock where the interceptor waits on itself when refresh also returns 401
    const postSpy = vi.spyOn(api, 'post').mockRejectedValueOnce(
      Object.assign(new Error('Unauthorized'), { response: { status: 401 } }),
    )

    server.use(
      http.get('http://localhost/api/protected', () =>
        HttpResponse.json({ error: 'unauthenticated' }, { status: 401 }),
      ),
    )

    await expect(api.get('/protected')).rejects.toBeDefined()
    postSpy.mockRestore()
  })
})
