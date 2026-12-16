import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import { api, errorMessage, type AdminElectionDetail, type AdminElection } from '../../lib/api'
import { Button, Input, Select, Textarea } from '../ui'
import Modal from '../Modal'
import DatePicker from '../DatePicker'
import { ghs } from '../../lib/format'
import { todayISO } from '../../lib/datetime'
import { toast } from '../../store/toast'

const METHODS = ['Bank transfer', 'Mobile money', 'Cash', 'Cheque', 'Other']

interface Picked {
  id: string
  name: string
  organisation?: string
  // What is still unpaid for the event, in GHS. Unknown until the event has loaded.
  remaining?: number
}

// Records money BallotPolls paid an organiser outside the system. It counts as paid out for the event straight away.
// `event` fixes the event (from an event page); without it the super admin searches for one.
export default function OfflinePaymentModal({ event, onClose, onSaved }: { event?: Picked; onClose: () => void; onSaved: () => void }) {
  const [picked, setPicked] = useState<Picked | null>(event ?? null)
  const [q, setQ] = useState('')
  const [results, setResults] = useState<AdminElection[]>([])
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState(METHODS[0])
  const [reference, setReference] = useState('')
  const [paidAt, setPaidAt] = useState(todayISO())
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (picked) return
    let current = true
    const t = setTimeout(() => {
      api
        .get<{ items: AdminElection[] }>('/admin/elections', { params: { q: q || undefined, pageSize: 6 } })
        .then((r) => current && setResults(r.data.items))
        .catch((e) => current && toast.fromError(e))
    }, 250)
    return () => {
      current = false
      clearTimeout(t)
    }
  }, [q, picked])

  // What is left to pay for the chosen event.
  useEffect(() => {
    if (!picked || picked.remaining !== undefined) return
    let current = true
    api
      .get<AdminElectionDetail>(`/admin/elections/${picked.id}`)
      .then((r) => current && setPicked((p) => p && { ...p, organisation: r.data.organisation?.name ?? p.organisation, remaining: r.data.charges.remaining }))
      .catch(() => {})
    return () => {
      current = false
    }
  }, [picked])

  const value = Number(amount)
  const valid = !!picked && value > 0 && !!paidAt
  const over = picked?.remaining !== undefined && value > picked.remaining

  const save = async () => {
    if (!picked || busy) return
    setBusy(true)
    setError('')
    try {
      await api.post('/admin/withdrawals/offline', { electionId: picked.id, amount: value, method, externalReference: reference || undefined, paidAt, note: note || undefined })
      toast.success('Offline payment recorded')
      onSaved()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Record an offline payment"
      description="Use this when BallotPolls paid an organiser directly, outside the system. It counts as paid out for the event and comes off the organiser's available balance."
      onClose={onClose}
      stayOnOutsideClick
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!valid || over || busy} onClick={save}>
            {busy ? 'Recording…' : 'Record payment'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {picked ? (
          <div className="flex items-start justify-between gap-3 rounded-[10px] bg-ground px-4 py-3">
            <div className="min-w-0">
              <div className="truncate font-semibold">{picked.name}</div>
              <div className="text-sm text-muted">
                {picked.organisation ?? '—'}
                {picked.remaining !== undefined && ` · ${ghs(picked.remaining)} still to pay out`}
              </div>
            </div>
            {!event && (
              <button type="button" aria-label="Choose a different event" onClick={() => setPicked(null)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-white">
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <div>
            <Input label="Event" placeholder="Search by event name or code" value={q} onChange={(e) => setQ(e.target.value)} />
            <ul className="mt-2 max-h-56 overflow-y-auto rounded-[10px] border border-line">
              {results.length === 0 && (
                <li className="flex items-center gap-2 px-4 py-3 text-sm text-muted">
                  <Search size={15} aria-hidden="true" /> No events found
                </li>
              )}
              {results.map((r) => (
                <li key={r.id} className="border-t border-line first:border-t-0">
                  <button type="button" onClick={() => setPicked({ id: r.id, name: r.name, organisation: r.organisation })} className="block w-full px-4 py-2.5 text-left hover:bg-ground">
                    <span className="block truncate text-sm font-semibold">{r.name}</span>
                    <span className="block text-xs text-muted">
                      {r.organisation ?? '—'} · {ghs(r.revenue)} paid by voters
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Amount paid (GHS)" inputMode="decimal" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <div>
            <span className="mb-1.5 block text-sm font-semibold">Date paid</span>
            <DatePicker value={paidAt} onChange={setPaidAt} ariaLabel="Date paid" max={todayISO()} />
          </div>
          <Select label="How it was paid" value={method} options={METHODS.map((m) => ({ value: m, label: m }))} onChange={setMethod} />
          <Input label="Transaction reference (optional)" maxLength={80} value={reference} onChange={(e) => setReference(e.target.value)} />
        </div>
        {over && <p className="text-sm text-danger">That is more than the {ghs(picked!.remaining!)} still to pay out for this event.</p>}
        <Textarea label="Note (optional)" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  )
}
