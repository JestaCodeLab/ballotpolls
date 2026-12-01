import { useState } from 'react'
import { api, type Election } from '../lib/api'
import { Button, Card } from './ui'
import { toast } from '../store/toast'

export type Limit = NonNullable<Election['voterLimit']>
export type Per = NonNullable<Election['votesPerPayment']>

const LIMITS: { value: Limit; title: string; body: string }[] = [
  { value: 'once', title: 'Vote once', body: 'Each phone number can vote one time in each category.' },
  { value: 'multiple', title: 'Vote many times', body: 'The same phone number can come back and vote again, as often as it likes.' },
]
const PER: { value: Per; title: string; body: string }[] = [
  { value: 'many', title: 'Buy many votes', body: 'Each time someone votes they choose how many votes to pay for.' },
  { value: 'one', title: 'Buy one vote', body: 'Each time someone votes they pay for a single vote.' },
]

// What the two choices add up to, in a sentence the organiser can check against what they meant.
const summary = (limit: Limit, per: Per) =>
  limit === 'once'
    ? per === 'many'
      ? 'A voter votes once in a category, but can buy as many votes as they like in that one go.'
      : 'A voter votes once in a category and that is a single vote.'
    : per === 'many'
      ? 'A voter can vote as often as they like and buy as many votes as they like each time.'
      : 'A voter can vote as often as they like, but each time they buy a single vote.'

function Choice<T extends string>({ legend, options, value, onChange, disabled }: { legend: string; options: { value: T; title: string; body: string }[]; value: T; onChange: (v: T) => void; disabled: boolean }) {
  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 ${value === o.value ? 'border-brand bg-brand-tint' : 'border-field bg-white'} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
          >
            <input type="radio" name={legend} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-1 accent-[#0b5a43]" />
            <span>
              <span className="block font-semibold">{o.title}</span>
              <span className="mt-0.5 block text-[13px] leading-relaxed text-muted">{o.body}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

// The two questions and the sentence that sums them up. Used on the event page and in the creation stages.
export function RulesFields({ limit, per, onLimit, onPer, disabled = false }: { limit: Limit; per: Per; onLimit: (v: Limit) => void; onPer: (v: Per) => void; disabled?: boolean }) {
  return (
    <div className="space-y-5">
      <Choice legend="How often can one person vote?" options={LIMITS} value={limit} onChange={onLimit} disabled={disabled} />
      <Choice legend="How many votes can they buy each time?" options={PER} value={per} onChange={onPer} disabled={disabled} />
      <div className="rounded-[10px] bg-brand-tint px-3.5 py-3 text-sm leading-relaxed text-[#0b5a43]" aria-live="polite">
        {summary(limit, per)}
      </div>
    </div>
  )
}

// Stage 3 of setting up an event. The rules are fixed once voting opens, because voters have seen them by then.
export default function VotingRules({ election, onSaved }: { election: Election; onSaved: (e: Election) => void }) {
  const [limit, setLimit] = useState<Limit>(election.voterLimit ?? 'multiple')
  const [per, setPer] = useState<Per>(election.votesPerPayment ?? 'many')
  const [busy, setBusy] = useState(false)
  const locked = election.status !== 'upcoming'
  const changed = !election.rulesSet || limit !== election.voterLimit || per !== election.votesPerPayment

  const save = async () => {
    setBusy(true)
    try {
      const { data } = await api.put<Election>(`/elections/${election.id}/rules`, { voterLimit: limit, votesPerPayment: per })
      onSaved(data)
      toast.success('Rules saved')
    } catch (err) {
      toast.fromError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card id="rules" className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold">Voting rules</h2>
        <p className="mt-1 text-sm text-muted">{locked ? 'The rules are locked because voting has started.' : 'Choose how often one person may vote, and how many votes they can buy. You can change this until voting opens.'}</p>
      </div>
      <RulesFields limit={limit} per={per} onLimit={setLimit} onPer={setPer} disabled={locked} />
      {!locked && (
        <div className="flex justify-end">
          <Button onClick={save} disabled={busy || !changed} className="min-h-11 px-6">
            {busy ? 'Saving…' : election.rulesSet ? 'Save rules' : 'Confirm rules'}
          </Button>
        </div>
      )}
    </Card>
  )
}
