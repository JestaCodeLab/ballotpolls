import { useEffect, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { api, type TwoFactorChallenge } from '../lib/api'
import { useAuth } from '../store/auth'
import { toast } from '../store/toast'
import { Button, Input } from './ui'

const COOLDOWN = 60

interface Props {
  challenge: TwoFactorChallenge
  onDone: () => void
  // Back to the phone number and password.
  onBack: () => void
}

// The second step of signing in: the code sent by SMS and email.
export default function LoginCode({ challenge, onDone, onBack }: Props) {
  const verify = useAuth((s) => s.verifyLogin)
  const [code, setCode] = useState('')
  const [trust, setTrust] = useState(false)
  const [busy, setBusy] = useState(false)
  const [wait, setWait] = useState(COOLDOWN)

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const where = [challenge.codeBy.sms && challenge.phone, challenge.codeBy.email && challenge.email].filter(Boolean).join(' and ')

  // A sign-in that has expired or run out of attempts can only start again.
  const failed = (err: unknown) => {
    toast.fromError(err)
    if (isAxiosError(err) && (err.response?.status === 401 || /enter your password again/i.test(err.response?.data?.error ?? ''))) onBack()
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (code.length !== 6) return toast.error('Enter the 6-digit code')
    setBusy(true)
    try {
      await verify(challenge.challenge, code, trust)
      onDone()
    } catch (err) {
      failed(err)
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    setWait(COOLDOWN)
    try {
      await api.post('/auth/login/resend', { challenge: challenge.challenge })
      setCode('')
      toast.success('A new code is on its way')
    } catch (err) {
      failed(err)
    }
  }

  return (
    <>
      <h1 className="font-display text-3xl font-bold tracking-tight">Enter your code</h1>
      <p className="mb-6 mt-1.5 text-[15px] text-muted">
        We sent a 6-digit code to {where}. It works for {challenge.expiresInMinutes} minutes.
      </p>
      <form noValidate onSubmit={submit} className="space-y-4">
        <Input
          label="Sign-in code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          aria-required="true"
        />
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" checked={trust} onChange={(e) => setTrust(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand" />
          <span>
            Don&apos;t ask for a code on this device for {challenge.trustDays} days
            {/* <span className="block text-muted">Only tick this on a device that is yours alone.</span> */}
          </span>
        </label>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Checking…' : 'Sign in'}
        </Button>
      </form>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
        <button type="button" onClick={onBack} className="font-semibold text-brand hover:underline">
          Back
        </button>
        <button type="button" onClick={resend} disabled={wait > 0} className="font-semibold text-brand hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline">
          {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
        </button>
      </div>
    </>
  )
}
