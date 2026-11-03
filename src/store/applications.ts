import { create } from 'zustand'
import { api } from '../lib/api'

interface ApplicationsState {
  // Whether some event has a registration link, which is what switches the Applications menu on, and how many are waiting.
  enabled: boolean
  pending: number
  load: () => Promise<void>
  reset: () => void
}

export const useApplications = create<ApplicationsState>()((set) => ({
  enabled: false,
  pending: 0,
  load: async () => {
    try {
      const { data } = await api.get<{ enabled: boolean; pending: number }>('/applications/summary')
      set({ enabled: data.enabled, pending: data.pending })
    } catch {
      // The menu is not worth an error: it keeps showing what it had.
    }
  },
  reset: () => set({ enabled: false, pending: 0 }),
}))
