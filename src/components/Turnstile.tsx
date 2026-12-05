import { useEffect, useRef, useState } from 'react'

// Cloudflare Turnstile, the "are you human" check on sign-in, registration and forgot password. It shows only when a site key is set.
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string
  remove: (id: string) => void
}
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

// Cloudflare's script is added the first time a form needs it. A failed load can be tried again.
let loading: Promise<TurnstileApi> | null = null
const load = () => {
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      script.remove()
      loading = null
      reject(new Error('Turnstile did not load'))
    }
    script.src = SCRIPT
    script.async = true
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail())
    script.onerror = fail
    document.head.appendChild(script)
  })
  return loading
}

interface Props {
  action: 'login' | 'register' | 'forgot-password'
  // The token to send with the form, or '' while there is none.
  onToken: (token: string) => void
  // Change this to get a fresh check: a token works only once.
  attempt: number
}

export default function Turnstile({ action, onToken, attempt }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [broken, setBroken] = useState(false)
  const send = useRef(onToken)
  useEffect(() => {
    send.current = onToken
  })

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return
    let id: string | undefined
    let gone = false
    send.current('')
    load()
      .then((turnstile) => {
        if (gone || !box.current) return
        setBroken(false)
        id = turnstile.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          theme: 'light',
          size: 'flexible',
          callback: (token: string) => send.current(token),
          'expired-callback': () => send.current(''),
          'error-callback': () => send.current(''),
        })
      })
      .catch(() => !gone && setBroken(true))
    return () => {
      gone = true
      if (id) window.turnstile?.remove(id)
    }
  }, [action, attempt])

  if (!TURNSTILE_SITE_KEY) return null
  return (
    <div>
      <div ref={box} className="min-h-[65px]" />
      {broken && (
        <p role="alert" className="text-sm text-danger">
          The human check could not load. Check your connection or ad blocker, then reload the page.
        </p>
      )}
    </div>
  )
}
