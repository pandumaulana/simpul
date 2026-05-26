import { describe, it, expect, vi, beforeEach } from 'vitest'
import { api } from '../axios'

describe('axios instance', () => {
  it('has withCredentials set to true', () => {
    expect(api.defaults.withCredentials).toBe(true)
  })

  it('uses /api as baseURL', () => {
    expect(api.defaults.baseURL).toBe('/api')
  })
})
