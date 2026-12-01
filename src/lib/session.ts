import { api, type SessionTimes } from './api'

// Keeps the browser's side of the session: when the person last did something (shared by every tab), and swapping the
// refresh token for a new pair. The tokens themselves are in httpOnly cookies that this code cannot read.
const ACTIVITY_KEY = 'bp:lastActivity'
const TIMES_KEY = 'bp:sessionTimes'

// Storage can be unavailable (some private windows), so every use of it may fail quietly.
const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const write = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // This tab then only knows what it saw itself.
  }
}

let activity = 0
let reported = 0
let refreshedAt = 0

const lastActivity = () => Math.max(activity, Number(read(ACTIVITY_KEY)) || 0)

export const markActivity = () => {
  activity = Date.now()
  write(ACTIVITY_KEY, String(activity))
}

export const clearActivity = () => {
  activity = reported = refreshedAt = 0
  write(ACTIVITY_KEY, null)
  write(TIMES_KEY, null)
}

export const hasUnreportedActivity = () => lastActivity() > reported
export const secondsSinceRefresh = () => (Date.now() - refreshedAt) / 1000

let listener: (times: SessionTimes) => void = () => {}
export const onSessionTimes = (fn: (times: SessionTimes) => void) => {
  listener = fn
}

// Hears about refreshes made by other tabs.
export const watchSessionTimes = (fn: (times: SessionTimes) => void) => {
  const heard = (e: StorageEvent) => {
    if (e.key === TIMES_KEY && e.newValue) fn(JSON.parse(e.newValue) as SessionTimes)
  }
  window.addEventListener('storage', heard)
  return () => window.removeEventListener('storage', heard)
}

const exchange = async () => {
  const at = lastActivity()
  // With nothing on record the server is told nothing happened, so it keeps what it already knows.
  const idleSeconds = at ? Math.max(0, (Date.now() - at) / 1000) : 1e9
  refreshedAt = Date.now()
  const { data } = await api.post<SessionTimes>('/auth/refresh', { idleSeconds })
  reported = at
  write(TIMES_KEY, JSON.stringify(data))
  listener(data)
}

let running: Promise<void> | null = null

// One exchange at a time, across tabs where the browser can manage it: the refresh token works only once.
export const refreshSession = () => {
  running ??= (async () => {
    if (navigator.locks) await navigator.locks.request('bp:refresh', exchange)
    else await exchange()
  })().finally(() => {
    running = null
  })
  return running
}
