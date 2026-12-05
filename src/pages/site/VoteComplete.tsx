import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, type PaymentStatus } from '../../lib/api'
import { useSeo } from '../../lib/useSeo'
import { SITE_NAME } from '../../lib/site'
import { ghs } from '../../lib/format'
import { Section } from '../../components/site/parts'

interface VoteStatus {
  reference: string
  status: PaymentStatus
  votes: number
  amount: number
  electionName: string
  failureReason?: string
}

// Roughly two minutes of asking, then the voter is told it will be counted when Hubtel confirms it.
const TRIES = 20
const EVERY_MS = 6000

// Where Hubtel's payment page sends the voter back. What it says comes from our server, never from the address.
export default function VoteComplete() {
  const [params] = useSearchParams()
  const reference = params.get('ref') ?? ''
  const cancelled = params.get('cancelled') === '1'
  const [data, setData] = useState<VoteStatus | null>(null)
  const [gaveUp, setGaveUp] = useState(false)
  useSeo({ title: `Your vote | ${SITE_NAME}`, description: 'The result of your vote payment.', noindex: true })

  // Hubtel may send the voter back inside the payment frame: take the whole window here instead.
  useEffect(() => {
    if (window.top && window.top !== window.self) window.top.location.replace(window.location.href)
  }, [])

  useEffect(() => {
    let gone = false
    let timer: number | undefined
    let tries = 0
    const check = async () => {
      let status: PaymentStatus | undefined
      try {
        const r = await api.get<VoteStatus>(`/vote/status/${encodeURIComponent(reference)}`)
        if (gone) return
        setData(r.data)
        status = r.data.status
      } catch {
        // Tried again below.
      }
      if (gone || status === 'confirmed' || status === 'failed') return
      if (++tries >= TRIES || cancelled) setGaveUp(true)
      else timer = window.setTimeout(check, EVERY_MS)
    }
    void check()
    return () => {
      gone = true
      window.clearTimeout(timer)
    }
  }, [reference, cancelled])

  const status = data?.status
  const title =
    status === 'confirmed' ? 'Your vote has been counted' : status === 'failed' ? 'Your vote was not counted' : cancelled ? 'Payment cancelled' : gaveUp ? 'We have not had confirmation yet' : 'Confirming your payment…'
  const body =
    status === 'confirmed'
      ? 'Thank you for voting.'
      : status === 'failed'
        ? data?.failureReason
        : cancelled
          ? 'No vote has been counted. You can go back and try again.'
          : gaveUp
            ? 'If you paid, your vote will be counted as soon as Hubtel confirms it. Keep your reference.'
            : 'This can take a minute. Please keep this page open.'

  return (
    <Section className="py-16">
      <div role="status" aria-live="polite" className="mx-auto max-w-md rounded-2xl border border-line bg-white p-8 text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">{body}</p>
        {data && (
          <p className="mt-5 text-sm">
            {data.votes.toLocaleString()} vote{data.votes === 1 ? '' : 's'} in {data.electionName} · {ghs(data.amount)}
          </p>
        )}
        {reference && (
          <p className="mt-2 text-sm text-muted">
            Reference <strong className="font-mono text-ink">{reference}</strong>
          </p>
        )}
        <Link to="/events" className="mt-6 inline-block font-semibold text-brand hover:underline">
          Back to events
        </Link>
      </div>
    </Section>
  )
}
