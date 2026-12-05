import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { api, errorMessage, type PaymentStatus, type PublicElection } from '../../lib/api'
import Modal from '../Modal'
import { ghs } from '../../lib/format'

interface Props {
  election: PublicElection
  candidateSlug: string
  categoryId: string
  candidateName: string
}

interface Checkout {
  reference: string
  checkoutUrl: string
  checkoutDirectUrl?: string
}

const field = 'mt-1.5 min-h-[48px] w-full rounded-[10px] border border-line bg-white px-3.5 text-base text-ink outline-none focus:ring-2 focus:ring-accent'

// Buying votes on the website: a button that opens a window with the form, then Hubtel's payment page (mobile money or
// card) in the same window.
export default function VotePanel(props: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mt-3 min-h-[52px] w-full rounded-[14px] bg-accent text-base font-bold text-ink hover:brightness-95">
        Vote Online
      </button>
      {/* On the body, so the sticky vote card cannot trap the window behind the rest of the page. */}
      {open && createPortal(<VoteWindow {...props} onClose={() => setOpen(false)} />, document.body)}
    </>
  )
}

function VoteWindow({ election, candidateSlug, categoryId, candidateName, onClose }: Props & { onClose: () => void }) {
  const navigate = useNavigate()
  const [checkout, setCheckout] = useState<Checkout | null>(null)
  const once = election.voterLimit === 'once'
  const single = election.votesPerPayment === 'one'
  const [votes, setVotes] = useState('1')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const count = single ? 1 : Math.floor(Number(votes)) || 0
  // A "vote once" election first checks the number is the voter's, by SMS.
  const needsCode = once && sentTo !== phone.trim()

  const submit = async (ev: FormEvent) => {
    ev.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (needsCode) {
        await api.post('/vote/code', { eventCode: election.eventCode, phone })
        setSentTo(phone.trim())
        setCode('')
      } else {
        const { data } = await api.post<Checkout>('/vote', { eventCode: election.eventCode, candidate: candidateSlug, categoryId, votes: count, phone, code: once ? code : undefined })
        // Without an address made for a frame, the whole page goes to Hubtel instead.
        if (!data.checkoutDirectUrl) return window.location.assign(data.checkoutUrl)
        setCheckout(data)
      }
    } catch (err) {
      setError(errorMessage(err))
    }
    setBusy(false)
  }

  // Our server says when the payment is settled; nothing the frame shows is relied on.
  const reference = checkout?.reference
  useEffect(() => {
    if (!reference) return
    const timer = window.setInterval(() => {
      api
        .get<{ status: PaymentStatus }>(`/vote/status/${reference}`)
        .then(({ data }) => {
          if (data.status === 'confirmed' || data.status === 'failed') navigate(`/vote/complete?ref=${reference}`)
        })
        .catch(() => undefined)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [reference, navigate])

  if (checkout)
    return (
      <Modal title="Complete your payment" description={`Reference ${checkout.reference}`} onClose={onClose} stayOnOutsideClick>
        <iframe src={checkout.checkoutDirectUrl} title="Hubtel payment" allow="payment" className="h-[60vh] w-full rounded-[10px] border border-line" />
        <div className="flex flex-wrap justify-between gap-3 py-3 text-sm font-semibold">
          <button type="button" onClick={() => navigate(`/vote/complete?ref=${checkout.reference}`)} className="text-brand underline">
            I have paid
          </button>
          <a href={checkout.checkoutUrl} className="text-brand underline">
            Page not loading? Pay on Hubtel
          </a>
        </div>
      </Modal>
    )

  return (
    <Modal title={`Vote for ${candidateName}`} onClose={onClose} stayOnOutsideClick>
      <form onSubmit={submit} className="space-y-3.5 pb-4">
        {!single && (
          <label className="block text-sm text-muted">
            Number of votes
            <input type="number" inputMode="numeric" min={1} max={1000} required value={votes} onChange={(e) => setVotes(e.target.value)} className={field} />
          </label>
        )}
        <label className="block text-sm text-muted">
          Your phone number
          <input type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0241234567 or +44..." className={field} />
        </label>
        {once && !needsCode && (
          <label className="block text-sm text-muted">
            Code we sent by SMS
            <input inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} className={field} />
          </label>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy || count < 1} className="min-h-[52px] w-full rounded-[14px] bg-accent text-base font-bold text-ink hover:brightness-95 disabled:opacity-60">
          {busy ? 'Please wait…' : needsCode ? 'Send me a code' : `Pay ${ghs(election.pricePerVote * count)} to vote`}
        </button>
        <p className="text-[13px] leading-relaxed text-muted">Pay by mobile money or card on Hubtel's secure page.{once && ' Each phone number may vote once in a category.'}</p>
        {once && !needsCode && (
          <button type="button" onClick={() => setSentTo('')} className="text-[13px] font-semibold text-brand underline">
            Send a new code
          </button>
        )}
      </form>
    </Modal>
  )
}
