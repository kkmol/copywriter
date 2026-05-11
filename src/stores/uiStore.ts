import { create } from 'zustand'
import type { UserRole } from '@/types/api'

interface UIStore {
  role: UserRole
  fcaVisible: boolean
  styleVisible: boolean
  showSettings: boolean
  showAudit: boolean
  setRole: (role: UserRole) => void
  toggleFca: () => void
  toggleStyle: () => void
  setShowSettings: (v: boolean) => void
  setShowAudit: (v: boolean) => void
}

export const useUIStore = create<UIStore>((set) => ({
  role: 'editor',
  fcaVisible: true,
  styleVisible: true,
  showSettings: false,
  showAudit: false,
  setRole: (role) => set({ role }),
  toggleFca: () => set((s) => ({ fcaVisible: !s.fcaVisible })),
  toggleStyle: () => set((s) => ({ styleVisible: !s.styleVisible })),
  setShowSettings: (v) => set({ showSettings: v }),
  setShowAudit: (v) => set({ showAudit: v }),
}))
