import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Clock } from 'lucide-react'
import { useAuth } from '../store/auth'
import { useNotifications } from '../store/notifications'
import { toast } from '../store/toast'
import { hasUnreportedActivity, markActivity, refreshSession, secondsSinceRefresh, watchSessionTimes } from '../lib/session'
import { Button } from './ui'

// How long before the session ends the warning appears.
const WARN_MS = Number(import.meta.env.VITE_SESSION_WARN_MINUTES ?? 2) * 60_000
// How often activity is reported to the server while the person is using the app.
const REPORT_SECONDS = 60
const ACTIVITY_EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'] as const
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// Keeps the session going while the person is using the app, and signs them out after a spell of no activity (the
// server enforces the same limit). Shortly before that, or before the longest a session may last, it asks what to do.
// While the question is showing, moving the mouse does not count: only the button does. Renders nothing otherwise.
export default function SessionGuard() {
  const signedIn = useAuth((s) => Boolean(s.user))
  const expiresIso = useAuth((s) => s.user?.sessionExpiresAt)
  const extendSession = useAuth((s) => s.extendSession)
  const refresh = useAuth((s) => s.refresh)
  const logout = useAuth((s) => s.logout)
  const resetNotifications = useNotifications((s) => s.reset)
  const maxIso = useAuth((s) => s.user?.sessionMaxExpiresAt)
  const setSessionTimes = useAuth((s) => s.setSessionTimes)
  const expiresAt = expiresIso ? Date.parse(expiresIso) : null

  const [now, setNow] = useState(Date.now())
  const [busy, setBusy] = useState(false)
  const checkedFor = useRef<number | null>(null)
  const stayBtn = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  // One tick a second while signed in, so the countdown and the expiry are exact.
  useEffect(() => {
    if (!expiresAt) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [expiresAt])

  const left = expiresAt ? expiresAt - now : null
  const expired = left !== null && left <= 0
  const nearEnd = left !== null && left > 0 && left <= WARN_MS
  // The end of session last checked with the server. The question is only shown for an end confirmed this way: what this
  // tab knows can be behind (activity not yet reported, or another tab's), and showing first made the question flash up
  // and vanish again.
  const [confirmed, setConfirmed] = useState<number | null>(null)
  const warning = nearEnd && confirmed === expiresAt

  // The session cannot be extended once its end is the longest it may last.
  const final = Boolean(maxIso && expiresAt && Date.parse(maxIso) <= expiresAt)

  // Another tab's activity moves the end of the session for this one too.
  useEffect(() => watchSessionTimes(setSessionTimes), [setSessionTimes])

  useEffect(() => {
    if (!signedIn || warning) return
    let last = 0
    const seen = () => {
      if (Date.now() - last < 1000) return
      last = Date.now()
      markActivity()
    }
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, seen, { capture: true, passive: true }))
    const report = setInterval(() => {
      if (hasUnreportedActivity() && secondsSinceRefresh() >= REPORT_SECONDS) refreshSession().catch(() => {})
    }, 5000)
    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, seen, { capture: true }))
      clearInterval(report)
    }
  }, [signedIn, warning])

  // Time ran out here. Another tab may have kept the session going, so ask the server before signing out.
  useEffect(() => {
    if (!expired) return
    ;(async () => {
      const user = await refresh()
      if (user?.sessionExpiresAt && Date.parse(user.sessionExpiresAt) > Date.now()) return
      const stillShown = Boolean(useAuth.getState().user)
      await logout().catch(() => {})
      resetNotifications()
      if (stillShown) toast.info('Your session has expired', 'Please sign in again to continue.')
    })()
  }, [expired, refresh, logout, resetNotifications])

  // Before bothering the person, report anything they did since the last report, or learn of another tab's activity.
  useEffect(() => {
    if (!nearEnd || checkedFor.current === expiresAt) return
    checkedFor.current = expiresAt
    // Ask either way: if the server cannot be reached the question still has to appear.
    const done = () => setConfirmed(expiresAt)
    ;(hasUnreportedActivity() ? refreshSession() : refresh()).then(done, done)
  }, [nearEnd, expiresAt, refresh])

  // Move focus into the dialog when it opens and give it back when it closes.
  useEffect(() => {
    if (warning) {
      returnFocus.current = document.activeElement as HTMLElement | null
      stayBtn.current?.focus()
    } else if (returnFocus.current) {
      returnFocus.current.focus?.()
      returnFocus.current = null
    }
  }, [warning])

  if (!signedIn || !warning || left === null) return null

  const stay = async () => {
    setBusy(true)
    try {
      await extendSession()
      toast.success('You are still signed in')
    } catch (err) {
      toast.fromError(err)
    } finally {
      setBusy(false)
    }
  }

  const leave = async () => {
    await logout()
    resetNotifications()
  }

  // Keep Tab inside the dialog; Escape is deliberately not a shortcut for either choice.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const items = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? [])
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-ink/60 p-4">
      <div
        ref={dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="session-title"
        aria-describedby="session-desc"
        onKeyDown={onKeyDown}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fdf1d6] text-[#8a5d00]">
          <Clock size={24} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <h2 id="session-title" className="mt-4 font-display text-2xl font-bold tracking-tight">
          {final ? 'Your session is ending' : 'Are you still there?'}
        </h2>
        <p id="session-desc" className="mt-2 text-[15px] leading-relaxed text-muted">
          {final
            ? 'For your security, a sign-in only lasts so long. Save your work, then sign in again.'
            : 'For your security, you are signed out after a while with no activity. Do you want to stay logged in?'}
        </p>
        <div role="timer" aria-live="off" className="mt-4 flex items-baseline justify-between rounded-xl bg-ground px-4 py-3">
          <span className="text-sm text-muted">Signing you out in</span>
          <span className="font-display text-2xl font-bold tabular-nums">{mmss(left)}</span>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={leave} disabled={busy}>
            Log out
          </Button>
          {!final && (
            <Button ref={stayBtn} onClick={stay} disabled={busy}>
              {busy ? 'Extending…' : 'Stay logged in'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
