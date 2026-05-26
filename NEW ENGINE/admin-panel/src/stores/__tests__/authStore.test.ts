import { describe, it, expect, beforeEach } from 'vitest'
import { useAuthStore } from '../authStore'

const mockUser = {
  id: 1,
  email: 'admin@haiindonesia.com',
  name: 'Administrator',
  role: 'superadmin',
  site_ids: [1],
}

beforeEach(() => {
  useAuthStore.setState({ user: null })
})

describe('authStore', () => {
  it('starts with no user', () => {
    expect(useAuthStore.getState().user).toBeNull()
  })

  it('sets user', () => {
    useAuthStore.getState().setUser(mockUser)
    expect(useAuthStore.getState().user).toEqual(mockUser)
  })

  it('clears user', () => {
    useAuthStore.getState().setUser(mockUser)
    useAuthStore.getState().clearUser()
    expect(useAuthStore.getState().user).toBeNull()
  })
})
