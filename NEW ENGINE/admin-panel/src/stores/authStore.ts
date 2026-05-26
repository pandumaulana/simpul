import { create } from 'zustand'

export interface AuthUser {
  id: number
  email: string
  name: string
  role: string
  site_ids: number[]
}

interface AuthState {
  user: AuthUser | null
  setUser: (user: AuthUser) => void
  clearUser: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  clearUser: () => set({ user: null }),
}))
