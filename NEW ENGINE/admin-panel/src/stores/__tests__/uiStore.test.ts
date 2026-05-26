import { describe, it, expect, beforeEach } from 'vitest'
import { useUIStore } from '../uiStore'

beforeEach(() => {
  useUIStore.setState({ sidebarCollapsed: false, theme: 'system' })
})

describe('uiStore', () => {
  it('starts with sidebar expanded', () => {
    expect(useUIStore.getState().sidebarCollapsed).toBe(false)
  })

  it('toggles sidebar', () => {
    useUIStore.getState().toggleSidebar()
    expect(useUIStore.getState().sidebarCollapsed).toBe(true)
    useUIStore.getState().toggleSidebar()
    expect(useUIStore.getState().sidebarCollapsed).toBe(false)
  })

  it('sets theme', () => {
    useUIStore.getState().setTheme('dark')
    expect(useUIStore.getState().theme).toBe('dark')
  })

  it('starts with system theme', () => {
    expect(useUIStore.getState().theme).toBe('system')
  })
})
