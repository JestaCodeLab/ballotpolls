import type { WithdrawalBalance } from '../lib/api'
import { ghs } from '../lib/format'

const pct = (rate: number) => `${Math.round(rate * 100)}%`

const minus = (n: number) => (n > 0 ? `− ${ghs(n)}` : ghs(0))

function Line({ label, note, value, strong }: { label: string; note?: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${strong ? 'border-t border-line pt-2.5 font-semibold' : ''}`}>
      <dt className={strong ? '' : 'text-muted'}>
        {label}
        {note && <span className="block text-xs font-normal text-muted">{note}</span>}
      </dt>
      <dd className="whitespace-nowrap font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

// From what voters paid down to what can be withdrawn now, one deduction to a line.
// `deductionsOnly` stops after the charges, for the dashboard card, which shows the available amount on its own.
export function BalanceLines({ balance: b, deductionsOnly }: { balance: WithdrawalBalance; deductionsOnly?: boolean }) {
  // Requested but still waiting for the SMS code: held back, in none of the other lines.
  const held = Math.round((b.net - b.locked - b.pending - b.released - b.available) * 100) / 100
  return (
    <dl className="space-y-2.5 text-sm">
      <Line label="Voters paid" value={ghs(b.total)} />
      <Line label={`Hubtel charge (${pct(b.hubtelRate)})`} value={minus(b.hubtelFees)} />
      <Line label={`BallotPolls commission (${pct(b.commissionRate)})`} value={minus(b.commission)} />
      {!deductionsOnly && (
        <>
          <Line label="Your earnings" value={ghs(b.net)} strong />
          {b.locked > 0 && <Line label="Locked until the event closes" value={minus(b.locked)} />}
          {held > 0 && <Line label="Waiting for your SMS code" value={minus(held)} />}
          {b.pending > 0 && <Line label="Pending approval" value={minus(b.pending)} />}
          {b.released > 0 && <Line label="Already paid out" value={minus(b.released)} />}
          <Line label="Available to withdraw" value={ghs(b.available)} strong />
        </>
      )}
    </dl>
  )
}

// Where the voters' money goes, as one bar with its key.
export function SplitBar({ balance: b }: { balance: WithdrawalBalance }) {
  const parts = [
    { label: 'Your earnings', value: b.net, color: 'bg-brand' },
    { label: 'Hubtel charge', value: b.hubtelFees, color: 'bg-accent' },
    { label: 'BallotPolls commission', value: b.commission, color: 'bg-ink' },
  ]
  return (
    <div>
      <div aria-hidden="true" className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-[#e6ede9]">
        {b.total > 0 && parts.map((p) => <div key={p.label} className={p.color} style={{ width: `${(p.value / b.total) * 100}%` }} />)}
      </div>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {parts.map((p) => (
          <li key={p.label} className="rounded-[10px] bg-ground px-3.5 py-3">
            <div className="flex items-center gap-2 text-[13px] text-muted">
              <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${p.color}`} />
              {p.label}
            </div>
            <div className="mt-1 font-display text-xl font-bold tabular-nums">{ghs(p.value)}</div>
          </li>
        ))}
      </ul>
    </div>
  )
}

// The same rule in money, for someone who does not think in percentages.
export function FeeExample({ balance: b }: { balance: WithdrawalBalance }) {
  const hubtel = 100 * b.hubtelRate
  const commission = (100 - hubtel) * b.commissionRate
  return (
    <p className="rounded-[10px] bg-brand-tint px-3.5 py-3 text-sm leading-relaxed text-ink">
      From every <strong>{ghs(100)}</strong> a voter pays, Hubtel takes <strong>{ghs(hubtel)}</strong> for processing the payment. BallotPolls then takes{' '}
      {pct(b.commissionRate)} of the remaining {ghs(100 - hubtel)}, which is <strong>{ghs(commission)}</strong>. You receive <strong>{ghs(100 - hubtel - commission)}</strong> once the event closes.
    </p>
  )
}
