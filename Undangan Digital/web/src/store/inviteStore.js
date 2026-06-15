import { create } from 'zustand'

export const useInviteStore = create((set) => ({
  invitation:      null,
  isDirty:         false,
  setInvitation:   (inv)   => set({ invitation: inv, isDirty: false }),
  patchInvitation: (patch) =>
    set((s) => ({ invitation: { ...s.invitation, ...patch }, isDirty: true })),
  markSaved:       ()      => set({ isDirty: false }),
}))
