import axios from 'axios'
import { create } from 'zustand'
import { api, type SessionTimes, type TwoFactorChallenge, type User } from '../lib/api'
import { clearActivity, markActivity, onSessionTimes, refreshSession } from '../lib/session'
import { toast } from './toast'

interface RegisterInput {
  organisationName: string
  firstName: string
  lastName: string
  email: string
  phone: string
  password: string
  turnstileToken?: string
}

interface AuthState {
  user: User | null
  // True until the first /auth/me answer, so routes don't flash the login page on refresh.
  loading: boolean
  init: () => Promise<void>
  setUser: (user: User) => void
  // The person asked to stay signed in. Throws if the session is already over.
  extendSession: () => Promise<void>
  setSessionTimes: (times: SessionTimes) => void
  // Re-reads the signed-in user (e.g. to see that the phone number has now been verified). Returns it, or null.
  refresh: () => Promise<User | null>
  // Returns the second step to complete, or null when this device is trusted and the person is now signed in.
  login: (phone: string, password: string, turnstileToken?: string) => Promise<TwoFactorChallenge | null>
  verifyLogin: (challenge: string, code: string, trustDevice: boolean) => Promise<void>
  register: (data: RegisterInput) => Promise<void>
  logout: () => Promise<void>
}

export const useAuth = create<AuthState>()((set) => ({
  user: null,
  loading: true,

  // Responses that do not carry the session end time (profile saves etc.) must not erase what we know.
  setUser: (user) =>
    set((s) => ({ user: { ...user, sessionExpiresAt: user.sessionExpiresAt ?? s.user?.sessionExpiresAt, sessionMaxExpiresAt: user.sessionMaxExpiresAt ?? s.user?.sessionMaxExpiresAt } })),

  extendSession: async () => {
    markActivity()
    await refreshSession()
  },

  setSessionTimes: ({ sessionExpiresAt, sessionMaxExpiresAt }) => set((s) => (s.user ? { user: { ...s.user, sessionExpiresAt, sessionMaxExpiresAt } } : s)),

  refresh: async () => {
    try {
      const user = (await api.get<User>('/auth/me')).data
      set({ user })
      return user
    } catch {
      return null
    }
  },

  init: async () => {
    try {
      set({ user: (await api.get<User>('/auth/me')).data })
    } catch {
      set({ user: null })
    } finally {
      set({ loading: false })
    }
  },

  login: async (phone, password, turnstileToken) => {
    const { data } = await api.post<User | { twoFactor: TwoFactorChallenge }>('/auth/login', { phone, password, turnstileToken })
    if ('twoFactor' in data) return data.twoFactor
    markActivity()
    set({ user: data })
    return null
  },

  verifyLogin: async (challenge, code, trustDevice) => {
    const { data } = await api.post<User>('/auth/login/verify', { challenge, code, trustDevice })
    markActivity()
    set({ user: data })
  },

  register: async (data) => {
    const user = (await api.post<User>('/auth/register', data)).data
    markActivity()
    set({ user })
  },

  logout: async () => {
    await api.post('/auth/logout')
    clearActivity()
    set({ user: null })
  },
}))

onSessionTimes((times) => useAuth.getState().setSessionTimes(times))

// A 401 on these is about what was typed (or the sign-out itself), not an expired access token.
const NO_REFRESH = ['/auth/login', '/auth/login/verify', '/auth/login/resend', '/auth/logout', '/auth/refresh']

// An access token only lasts a few minutes. When one has run out, swap the refresh token for a new pair and repeat the
// request. If the server says the session itself is over (idle too long, signed out, password reset elsewhere), drop the
// user so the protected routes send them to the login page.
api.interceptors.response.use(undefined, async (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && error.config && !NO_REFRESH.includes(error.config.url ?? '')) {
    const config: typeof error.config & { retried?: boolean } = error.config
    if (!config.retried) {
      try {
        await refreshSession()
        config.retried = true
      } catch (err) {
        // A network fault or a busy server says nothing about the session: leave the person signed in.
        if (!axios.isAxiosError(err) || err.response?.status !== 401) return Promise.reject(error)
      }
      if (config.retried) return api(config)
    }
    // Only say so if someone was actually signed in (not for the first /me check).
    if (useAuth.getState().user) toast.info('Your session has ended', 'Please sign in again to continue.')
    useAuth.setState({ user: null })
  }
  // An organisation suspended while someone is signed in: they are locked out of the dashboard straight away.
  if (axios.isAxiosError(error) && error.response?.status === 403 && error.response.data?.code === 'ORG_SUSPENDED' && useAuth.getState().user) {
    toast.error('Organisation suspended', 'Contact BallotPolls support.')
    useAuth.setState({ user: null })
  }
  // The server refuses org data until the phone number is verified: show the "verify your phone" screen.
  if (axios.isAxiosError(error) && error.response?.status === 403 && error.response.data?.code === 'PHONE_NOT_VERIFIED') {
    const user = useAuth.getState().user
    if (user) useAuth.setState({ user: { ...user, phoneVerified: false } })
  }
  // An invited team member who has not chosen their own password yet: show the "set your password" window.
  if (axios.isAxiosError(error) && error.response?.status === 403 && error.response.data?.code === 'PASSWORD_CHANGE_REQUIRED') {
    const user = useAuth.getState().user
    if (user) useAuth.setState({ user: { ...user, mustChangePassword: true } })
  }
  return Promise.reject(error)
})
