import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownRight, ArrowUpRight, Banknote, Coins, CreditCard, HandCoins, Landmark, Percent, Receipt, Wallet } from 'lucide-react'
import { api, type AdminRevenue as Revenue, type RevenueRange } from '../../lib/api'
import { Card, EmptyState, PageHeader, StatIcon } from '../../components/ui'
import { Loading, Skeleton, StatCardsSkeleton } from '../../components/Loading'
import { formatDateTime, ghs } from '../../lib/format'
import { toast } from '../../store/toast'
import ChartTooltip, { alignFor } from '../../components/ChartTooltip'

const RANGES: { id: RevenueRange; label: string }[] = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '90d', label: '90 days' },
  { id: '12m', label: '12 months' },
  { id: 'all', label: 'All time' },
]

// 2026-10-28 -> 28 Oct, 2026-10 -> Oct 2026
const label = (key: string) =>
  key.length === 7
    ? new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' })
    : new Date(`${key}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

const pct = (n: number) => `${(n * 100).toFixed(n * 100 % 1 === 0 ? 0 : 1)}%`

function Change({ value }: { value?: number | null }) {
  if (value == null) return null
  const up = value >= 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`inline-flex items-center gap-0.5 text-[13px] font-semibold ${up ? 'text-brand' : 'text-danger'}`}>
      <Icon size={14} aria-hidden="true" />
      {pct(Math.abs(value))} vs previous period
    </span>
  )
}

// Round the top of a chart up to a tidy number so the gridline labels read cleanly.
const niceTicks = (peak: number) => {
  const rough = Math.max(1, peak) / 4
  const mag = 10 ** Math.floor(Math.log10(rough))
  const step = ([1, 2, 5, 10].find((m) => m * mag >= rough) ?? 10) * mag
  return { top: step * 4, ticks: [4, 3, 2, 1, 0].map((i) => i * step) }
}

export default function AdminRevenue() {
  const [range, setRange] = useState<RevenueRange>('30d')
  const [data, setData] = useState<Revenue | null>(null)

  useEffect(() => {
    let current = true
    setData(null)
    api
      .get<Revenue>('/admin/revenue', { params: { range } })
      .then((r) => current && setData(r.data))
      .catch((e) => toast.fromError(e))
    return () => {
      current = false
    }
  }, [range])

  const t = data?.totals
  const cards = data &&
    t && [
      { label: 'Voters paid', value: ghs(t.gross), note: <Change value={data.change?.gross} />, fallback: `${t.payments.toLocaleString()} payments`, icon: Coins },
      { label: `Commission (${pct(data.rates.commission)})`, value: ghs(t.commission), fallback: 'BallotPolls’ share of what voters paid', icon: Percent },
      { label: 'Hubtel charges', value: ghs(t.hubtel), fallback: t.estimatedFees ? `${t.estimatedFees.toLocaleString()} payments estimated at ${pct(data.rates.hubtel)}` : 'As reported by Hubtel', icon: CreditCard },
      { label: 'BallotPolls keeps', value: ghs(t.platform), note: <Change value={data.change?.platform} />, fallback: 'Commission less Hubtel charges', icon: Landmark, hero: true },
    ]

  const { top, ticks } = niceTicks(Math.max(0, ...(data?.series.map((d) => d.gross) ?? [0])))
  const split = t && t.gross > 0 ? [
    { name: 'Organisers', value: t.organisers, color: 'bg-ink' },
    { name: 'Hubtel', value: t.hubtel, color: 'bg-[#e0a526]' },
    { name: 'BallotPolls keeps', value: Math.max(0, t.platform), color: 'bg-brand' },
  ] : []
  const channelMax = Math.max(1, ...(data?.byChannel.map((c) => c.gross) ?? [0]), ...(data?.byMethod.map((c) => c.gross) ?? [0]))

  return (
    <>
      <PageHeader title="Revenue" subtitle="What voters paid, what Hubtel charged, and what BallotPolls keeps." />

      <div role="tablist" aria-label="Period" className="flex flex-wrap gap-2">
        {RANGES.map((r) => (
          <button key={r.id} role="tab" type="button" aria-selected={range === r.id} onClick={() => setRange(r.id)} className={`min-h-10 rounded-full px-4 text-sm font-semibold ${range === r.id ? 'bg-ink text-white' : 'border border-line bg-white hover:bg-ground'}`}>
            {r.label}
          </button>
        ))}
      </div>

      {!cards ? (
        <Loading label="Loading revenue">
          <StatCardsSkeleton />
        </Loading>
      ) : (
        <section aria-label="Revenue totals" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {cards.map((c) => (
            <div key={c.label} className={`rounded-[14px] border p-5 ${c.hero ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className={`text-sm ${c.hero ? 'text-[#b7c7bf]' : 'text-muted'}`}>{c.label}</div>
                <StatIcon icon={c.icon} onDark={c.hero} />
              </div>
              <div className="mt-1 font-display text-2xl font-bold tracking-tight [overflow-wrap:anywhere] xl:text-3xl">{c.value}</div>
              <div className={`mt-1 text-[13px] ${c.hero ? 'text-accent' : 'text-muted'}`}>{c.note && data?.change ? c.note : c.fallback}</div>
            </div>
          ))}
        </section>
      )}

      <Card>
        <h2 className="mb-1 font-display text-xl font-bold">Revenue over time</h2>
        <p className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <span>Paid by voters, with what BallotPolls kept after Hubtel.</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#bfd8cd]" aria-hidden="true" /> Voters paid</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-brand" aria-hidden="true" /> BallotPolls keeps</span>
        </p>
        {!data ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <div role="group" aria-label="Revenue per period" className="flex gap-3">
            <div className="flex min-w-14 shrink-0 flex-col justify-between pb-7 text-right text-xs tabular-nums text-muted" aria-hidden="true">
              {ticks.map((v) => (
                <span key={v} className="-my-2 leading-4">{v.toLocaleString()}</span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <div className="relative h-56">
                {ticks.map((v, i) => (
                  <div key={v} className="absolute inset-x-0 border-t border-line" style={{ top: `${(i / (ticks.length - 1)) * 100}%` }} aria-hidden="true" />
                ))}
                <div className="relative flex h-full items-end gap-px sm:gap-1">
                  {data.series.map((d, i) => {
                    const h = Math.max(d.gross ? 2 : 0.5, (d.gross / top) * 100)
                    const k = d.gross ? Math.max(0, Math.min(1, d.platform / d.gross)) : 0
                    return (
                      <button key={d.date} type="button" aria-label={`${label(d.date)}: voters paid ${ghs(d.gross)}, BallotPolls keeps ${ghs(d.platform)}`} className="group relative flex h-full min-w-0 flex-1 items-end rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand">
                        <span className="relative flex w-full items-end overflow-hidden rounded-t-md bg-[#bfd8cd] group-hover:bg-[#a6cbbb]" style={{ height: `${h}%`, opacity: d.gross ? 1 : 0.3 }}>
                          <span className="w-full bg-brand" style={{ height: `${k * 100}%` }} />
                        </span>
                        <ChartTooltip align={alignFor(i, data.series.length, 4)} bottom={`calc(${h}% + 8px)`}>
                          <strong className="block whitespace-nowrap text-sm">{ghs(d.gross)}</strong>
                          <span className="block whitespace-nowrap">Hubtel {ghs(d.hubtel)}</span>
                          <span className="block whitespace-nowrap">Kept {ghs(d.platform)}</span>
                          <span className="block whitespace-nowrap text-[#b7c7bf]">{label(d.date)} · {d.payments} payment{d.payments === 1 ? '' : 's'}</span>
                        </ChartTooltip>
                      </button>
                    )
                  })}
                </div>
              </div>
              <div className="mt-2 flex gap-px sm:gap-1" aria-hidden="true">
                {data.series.map((d, i) => {
                  const every = Math.ceil(data.series.length / 10)
                  return (
                    <span key={d.date} className={`min-w-0 flex-1 text-center text-[11px] leading-4 text-muted sm:text-xs ${i % every ? 'invisible' : ''}`}>
                      <span className="inline-block whitespace-nowrap">{label(d.date)}</span>
                    </span>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </Card>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-1 font-display text-xl font-bold">Where the money goes</h2>
          <p className="mb-5 text-sm text-muted">Every cedi voters paid in this period.</p>
          {!data ? (
            <Skeleton className="h-24 w-full" />
          ) : split.length === 0 ? (
            <EmptyState size="sm" icon={Coins} title="No payments in this period">Confirmed vote payments appear here.</EmptyState>
          ) : (
            <>
              <div role="img" aria-label={split.map((s) => `${s.name} ${ghs(s.value)}`).join(', ')} className="flex h-5 overflow-hidden rounded-full bg-ground">
                {split.map((s) => (
                  <span key={s.name} className={s.color} style={{ width: `${(s.value / t!.gross) * 100}%` }} />
                ))}
              </div>
              <ul className="mt-4 space-y-2.5">
                {split.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2"><i className={`h-3 w-3 rounded-sm ${s.color}`} aria-hidden="true" />{s.name}</span>
                    <span><strong>{ghs(s.value)}</strong> <span className="text-muted">· {pct(s.value / t!.gross)}</span></span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>

        <Card>
          <h2 className="mb-1 font-display text-xl font-bold">Organiser payouts</h2>
          <p className="mb-5 text-sm text-muted">All time. What organisers earned against what has been paid.</p>
          {!data ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <dl className="space-y-3 text-sm">
              {[
                { k: 'Owed to organisers', v: data.payouts.owedToOrganisers, icon: HandCoins },
                { k: 'Paid through the system', v: data.payouts.paidOnline, icon: Wallet },
                { k: 'Paid offline', v: data.payouts.paidOffline, icon: Banknote },
                { k: 'Requested, in review', v: data.payouts.inReview, icon: Receipt },
              ].map((r) => (
                <div key={r.k} className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 text-muted"><r.icon size={16} strokeWidth={1.8} aria-hidden="true" />{r.k}</dt>
                  <dd className="font-semibold">{ghs(r.v)}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
                <dt className="font-semibold">Not yet paid out</dt>
                <dd className="font-display text-lg font-bold">{ghs(data.payouts.outstanding)}</dd>
              </div>
            </dl>
          )}
        </Card>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        {[
          { title: 'By channel', rows: data?.byChannel },
          { title: 'By payment method', rows: data?.byMethod },
        ].map((g) => (
          <Card key={g.title}>
            <h2 className="mb-4 font-display text-xl font-bold">{g.title}</h2>
            {!g.rows ? (
              <Skeleton className="h-20 w-full" />
            ) : g.rows.length === 0 ? (
              <p className="text-sm text-muted">No payments in this period.</p>
            ) : (
              <ul className="space-y-3.5">
                {g.rows.map((r) => (
                  <li key={r.label}>
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span className="font-semibold capitalize">{r.label}</span>
                      <span>{ghs(r.gross)} <span className="text-muted">· Hubtel {ghs(r.hubtel)}</span></span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-ground">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(1, (r.gross / channelMax) * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="mb-1 font-display text-xl font-bold">Top events</h2>
        <p className="mb-4 text-sm text-muted">Payments made in the selected period ({RANGES.find((r) => r.id === range)?.label.toLowerCase()}), so an event's figure can be lower than its lifetime total. Choose All time for the full amount.</p>
        {!data ? (
          <Skeleton className="h-32 w-full" />
        ) : data.topEvents.length === 0 ? (
          <p className="text-sm text-muted">No payments in this period.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Top events by revenue</caption>
              <thead className="text-muted">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Event</th>
                  <th className="px-4 py-2 text-right font-semibold">Voters paid</th>
                  <th className="px-4 py-2 text-right font-semibold">Hubtel</th>
                  <th className="px-4 py-2 text-right font-semibold">Commission</th>
                  <th className="py-2 pl-4 text-right font-semibold">BallotPolls keeps</th>
                </tr>
              </thead>
              <tbody>
                {data.topEvents.map((e) => (
                  <tr key={e.id} className="border-t border-line">
                    <td className="py-3 pr-4 font-semibold"><Link to={`/admin/elections/${e.id}`} className="hover:text-brand hover:underline">{e.name}</Link></td>
                    <td className="px-4 py-3 text-right">{ghs(e.gross)}</td>
                    <td className="px-4 py-3 text-right">{ghs(e.hubtel)}</td>
                    <td className="px-4 py-3 text-right">{ghs(e.commission)}</td>
                    <td className="py-3 pl-4 text-right font-semibold">{ghs(e.platform)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">Latest payouts</h2>
          <Link to="/admin/withdrawals" className="text-sm font-semibold text-brand hover:underline">Withdrawals</Link>
        </div>
        {data && data.recentPayouts.length === 0 && <p className="text-sm text-muted">Nothing has been paid out yet.</p>}
        <ul>
          {data?.recentPayouts.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line py-3 first:border-t-0">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{p.organisation ?? '—'}{p.election ? ` · ${p.election}` : ''}</div>
                <div className="text-xs text-muted">
                  <span className="font-mono">{p.reference}</span> · {p.offline ? `Offline${p.method ? ` (${p.method})` : ''}` : 'Through the system'}{p.at ? ` · ${formatDateTime(p.at)}` : ''}
                </div>
              </div>
              <span className="text-sm font-semibold">{ghs(p.amount)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
