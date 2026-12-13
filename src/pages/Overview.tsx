import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { api, type Overview as OverviewData, type OverviewEvent } from '../lib/api'
import { useAuth } from '../store/auth'
import { Award, BarChart3, CalendarDays, ChevronRight, Users, Vote, Wallet } from 'lucide-react'
import { Avatar, Card, LinkButton, PageHeader, StatusChip } from '../components/ui'
import { formatCountdown, formatDateTime, ghs } from '../lib/format'
import { eventType } from '../lib/eventType'
import { useNow } from '../lib/useNow'
import { toast } from '../store/toast'
import { Skeleton } from '../components/Loading'
import ElectionCover from '../components/ElectionCover'
import { BalanceLines } from '../components/Earnings'
import NewEventMenu from '../components/NewEventMenu'
import ChartTooltip, { alignFor } from '../components/ChartTooltip'


const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

const n = (v: number) => v.toLocaleString()

// The organiser's home: the live event and what it has earned up top (only while one is live), the numbers, votes over time,
// who is leading, their events, and what is left to set up. A brand-new account shows the same page with zeros and empty states.
export default function Overview() {
  const user = useAuth((s) => s.user)
  const [data, setData] = useState<OverviewData | null>(null)
  const [shortcode, setShortcode] = useState<string>()

  useEffect(() => {
    api
      .get<OverviewData>('/overview')
      .then((r) => setData(r.data))
      .catch((err) => toast.fromError(err))
  }, [])

  // Each event has its own USSD code, so the live event's is asked for once it is known.
  const liveId = data?.live?.id
  useEffect(() => {
    if (!liveId) return
    api
      .get<{ shortcode: string } | null>(`/elections/${liveId}/ussd`)
      .then((r) => setShortcode(r.data?.shortcode))
      .catch(() => setShortcode(undefined))
  }, [liveId])

  const firstName = user?.firstName
  const fresh = data !== null && data.totals.events === 0
  const money = data?.balance != null

  return (
    <>
      <PageHeader
        title={fresh ? `Welcome${firstName ? `, ${firstName}` : ''}` : `${greeting()}${firstName ? `, ${firstName}` : ''}`}
        subtitle={
          data === null
            ? ' '
            : fresh
              ? "Your account is ready. Let's set up your first event, it takes about five minutes."
              : data.live
                ? `${data.totals.live === 1 ? 'One event is' : `${data.totals.live} events are`} live${data.live.today ? ` and ${n(data.live.today)} vote${data.live.today === 1 ? '' : 's'} came in today` : ''}.`
                : 'No event is live right now.'
        }
        action={
          <div className="flex flex-wrap gap-3">
            {money && (data?.balance?.available ?? 0) > 0 && (
              <LinkButton to="/withdrawals" variant="secondary">
                Withdraw funds
              </LinkButton>
            )}
            <NewEventMenu />
          </div>
        }
      />

      {data === null ? (
        <OverviewSkeleton />
      ) : (
        <>
          {data.live && <LiveSection data={data} shortcode={shortcode} />}
          {/* With nothing live the money still needs showing: after closing is when it can be withdrawn. */}
          {!data.live && data.balance && data.balance.total > 0 && <RevenueCard balance={data.balance} />}
          <Stats data={data} />
          <section className="grid items-stretch gap-5 lg:grid-cols-3">
            <VotesChart daily={data.daily} className="lg:col-span-2" />
            <Leaders leaders={data.leaders} live={Boolean(data.live)} />
          </section>
          <section className="grid items-start gap-5 lg:grid-cols-3">
            <EventsList events={data.events} money={money} className="lg:col-span-2" />
            <Checklist data={data} />
          </section>
        </>
      )}
    </>
  )
}

/* ---------- The live event and the money ---------- */

function LiveSection({ data, shortcode }: { data: OverviewData; shortcode?: string }) {
  const live = data.live!
  const now = useNow(30_000)
  const left = new Date(live.endsAt).getTime() - now
  const t = eventType(live.type)

  // The trend line: one point per day, scaled to the busiest of the week.
  const max = Math.max(1, ...live.series.map((p) => p.votes))
  const pts = live.series.map((p, i) => [(i / (live.series.length - 1)) * 600, 80 - (p.votes / max) * 70] as const)
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')

  return (
    <section className="grid items-stretch gap-5 lg:grid-cols-3">
      <div className="flex flex-col gap-5 rounded-2xl bg-ink p-7 text-[#e8efeb] lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-bold text-ink">
                <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-ink" />
                LIVE NOW
              </span>
              <span className="text-[13px] text-[#a9bbb3]">{t.label}</span>
            </div>
            <h2 className="mt-3 truncate font-display text-[28px] font-bold tracking-tight">
              <Link to={`/elections/${live.id}`} className="hover:underline">
                {live.name}
              </Link>
            </h2>
            {live.pricePerVote !== undefined && (
              <p className="mt-1.5 text-sm text-[#a9bbb3]">
                {ghs(live.pricePerVote)} per vote · {live.voterLimit === 'once' ? 'Vote once' : 'Vote many times'}, {live.votesPerPayment === 'one' ? 'buy one' : 'buy many'}
              </p>
            )}
          </div>
          <div className="text-right">
            <div className="text-xs text-[#a9bbb3]">Voting closes in</div>
            <div className="mt-0.5 font-display text-3xl font-bold text-accent">{formatCountdown(left)}</div>
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-4">
          <div>
            <dt className="text-xs text-[#a9bbb3]">Votes</dt>
            <dd className="mt-0.5 font-display text-2xl font-bold sm:text-3xl">{n(live.votes)}</dd>
          </div>
          {live.revenue !== undefined && (
            <div>
              <dt className="text-xs text-[#a9bbb3]">Revenue</dt>
              <dd className="mt-0.5 font-display text-2xl font-bold sm:text-3xl">{ghs(live.revenue)}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs text-[#a9bbb3]">Today</dt>
            <dd className="mt-0.5 font-display text-2xl font-bold text-[#7fd1b0] sm:text-3xl">+{n(live.today)}</dd>
          </div>
        </dl>

        <svg viewBox="0 0 600 90" preserveAspectRatio="none" role="img" aria-label={`Votes per day over the last 7 days for ${live.name}`} className="block h-[90px] w-full">
          <defs>
            <linearGradient id="live-trend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7fd1b0" stopOpacity="0.45" />
              <stop offset="1" stopColor="#7fd1b0" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${line} L600 90 L0 90 Z`} fill="url(#live-trend)" />
          <path d={line} fill="none" stroke="#7fd1b0" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-3.5">
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            {shortcode && (
              <>
                <span className="text-[#a9bbb3]">Voters dial</span>
                <strong className="font-display text-xl tracking-wide">{shortcode}</strong>
              </>
            )}
            <span className="text-[#a9bbb3]">code</span>
            <strong className="rounded-md bg-accent px-2 py-0.5 text-ink">{live.eventCode}</strong>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to={`/elections/${live.id}`} className="inline-flex min-h-11 items-center rounded-[10px] border border-white/30 px-[18px] text-sm font-semibold text-white hover:bg-white/10">
              Manage event
            </Link>
            <Link to={`/results?election=${live.id}`} className="inline-flex min-h-11 items-center rounded-[10px] bg-accent px-[18px] text-sm font-bold text-ink hover:brightness-95">
              Open live results
            </Link>
          </div>
        </div>
      </div>

      {data.balance && <RevenueCard balance={data.balance} />}
    </section>
  )
}

function RevenueCard({ balance }: { balance: NonNullable<OverviewData['balance']> }) {
  return (
    <Card className="flex flex-col gap-4 p-6">
      <div className="flex items-center gap-2.5">
        <IconTile icon={Wallet} />
        <h2 className="font-display text-lg font-bold">Your revenue</h2>
      </div>
      <div>
        <div className="text-[13px] text-muted">Available to withdraw</div>
        <div className="mt-0.5 font-display text-4xl font-bold tracking-tight">{ghs(balance.available)}</div>
      </div>
      <div className="border-t border-[#eef2f0] pt-3.5">
        <BalanceLines balance={balance} deductionsOnly />
      </div>
      <LinkButton to="/withdrawals" className="mt-auto min-h-12">
        {balance.available > 0 ? 'Withdraw funds' : 'View breakdown'}
      </LinkButton>
      <p className="text-xs leading-relaxed text-muted">Funds unlock when an event closes. Approved withdrawals are released within 1 hour.</p>
    </Card>
  )
}

/* ---------- The four numbers ---------- */

function IconTile({ icon: Icon, empty = false }: { icon: typeof Vote; empty?: boolean }) {
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${empty ? 'border border-dashed border-field bg-[#f0f3f1] text-[#8a9a93]' : 'bg-brand-tint text-brand'}`}>
      <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
    </span>
  )
}

function Stats({ data }: { data: OverviewData }) {
  const t = data.totals
  const cards = [
    { label: 'Votes cast', value: n(t.votes), icon: Vote, note: t.votes ? `Across ${t.categories} ${t.categories === 1 ? 'category' : 'categories'}` : 'No votes yet', empty: t.votes === 0 },
    ...(t.revenue !== undefined
      ? [{ label: 'Voters paid', value: ghs(t.revenue), icon: Wallet, note: data.balance ? `${ghs(data.balance.available)} available` : 'Nothing earned yet', empty: t.revenue === 0 }]
      : []),
    { label: 'Events', value: n(t.events), icon: CalendarDays, note: t.events ? `${t.live} live · ${t.upcoming} upcoming` : 'No events yet', empty: t.events === 0 },
    { label: 'Candidates', value: n(t.candidates), icon: Users, note: t.candidates ? 'In your library' : 'None added yet', empty: t.candidates === 0 },
  ]
  return (
    <section aria-label="Key numbers" className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
      {cards.map((c) => (
        <Card key={c.label} className="flex flex-col gap-3.5 p-5">
          <IconTile icon={c.icon} empty={c.empty} />
          <div>
            <div className="text-sm text-muted">{c.label}</div>
            <div className={`mt-1 font-display text-3xl font-bold tracking-tight ${c.empty ? 'text-[#8a9a93]' : ''}`}>{c.value}</div>
            <div className="mt-0.5 text-[13px] text-muted">{c.note}</div>
          </div>
        </Card>
      ))}
    </section>
  )
}

/* ---------- Votes over time and who is leading ---------- */

const RANGES = [
  { key: 7, label: 'Last 7 days' },
  { key: 30, label: 'Last 30 days' },
] as const

function VotesChart({ daily, className = '' }: { daily: OverviewData['daily']; className?: string }) {
  const [range, setRange] = useState<7 | 30>(7)
  const points = useMemo(() => daily.slice(-range), [daily, range])
  const max = Math.max(1, ...points.map((p) => p.votes))
  const total = points.reduce((s, p) => s + p.votes, 0)
  const peak = points.reduce((a, p) => (p.votes > a.votes ? p : a), points[0])
  const label = (iso: string, i: number) => {
    const d = new Date(`${iso}T00:00:00Z`)
    if (range === 7) return d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' })
    return i % 5 === 0 || i === points.length - 1 ? String(d.getUTCDate()) : ''
  }

  return (
    <Card className={`flex flex-col gap-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Votes over time</h2>
          <p className="mt-0.5 text-sm text-muted">
            {total === 0 ? 'Nothing to show yet' : `Busiest ${range === 7 ? new Date(`${peak.date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' }) : 'day'}: ${n(peak.votes)} votes`}
          </p>
        </div>
        <div role="tablist" aria-label="Time range" className="flex gap-1.5">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              role="tab"
              aria-selected={range === r.key}
              onClick={() => setRange(r.key)}
              className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${range === r.key ? 'border-ink bg-ink text-white' : 'border-field bg-white hover:bg-ground'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`flex h-[190px] items-end border-b border-line pt-2.5 ${range === 7 ? 'gap-3' : 'gap-1'}`}>
        {points.map((p, i) => {
          const height = total === 0 ? 6 : Math.max(6, Math.round((p.votes / max) * 170))
          const day = new Date(`${p.date}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
          return (
            // The whole column answers to the pointer, so a day with few votes is as easy to point at as a busy one.
            <button key={p.date} type="button" aria-label={`${day}: ${n(p.votes)} votes`} className="group relative flex h-full min-w-0 flex-1 items-end rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand">
              <span
                style={{ height }}
                className={`w-full rounded-t-md group-hover:brightness-90 ${total === 0 ? 'bg-[#e6ede9]' : p === peak ? 'bg-accent' : i === points.length - 1 ? 'bg-brand-dark' : 'bg-brand'}`}
              />
              <ChartTooltip align={alignFor(i, points.length, Math.ceil(points.length / 4))} bottom={`${height + 8}px`}>
                <strong className="block whitespace-nowrap text-sm">{n(p.votes)} vote{p.votes === 1 ? '' : 's'}</strong>
                <span className="whitespace-nowrap text-[#b7c7bf]">{day}</span>
              </ChartTooltip>
            </button>
          )
        })}
      </div>
      <div aria-hidden="true" className={`flex text-xs text-muted ${range === 7 ? 'gap-3' : 'gap-1'}`}>
        {points.map((p, i) => (
          <span key={p.date} className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center">
            {label(p.date, i)}
          </span>
        ))}
      </div>
      {total === 0 && (
        <div className="flex items-center gap-3 text-sm leading-relaxed text-muted">
          <IconTile icon={BarChart3} empty />
          No votes yet. Votes per day show here once voting opens.
        </div>
      )}
    </Card>
  )
}

function Leaders({ leaders, live }: { leaders: OverviewData['leaders']; live: boolean }) {
  const top = Math.max(1, ...leaders.map((l) => l.votes))
  return (
    <Card className="flex flex-col gap-4">
      <h2 className="font-display text-xl font-bold">Leading right now</h2>
      {leaders.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2.5 py-3 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-dashed border-field bg-[#f0f3f1] text-[#8a9a93]">
            <Users size={24} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <p className="max-w-[220px] text-sm leading-relaxed text-muted">
            {live ? 'The candidate leading each category appears here once votes come in.' : 'When an event is live, the candidate leading each category appears here.'}
          </p>
        </div>
      ) : (
        <>
          <ul className="space-y-4">
            {leaders.map((l) => (
              <li key={`${l.parent}|${l.category}`} className="flex items-center gap-3">
                <Avatar name={l.name} src={l.imageUrl ?? undefined} size={38} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2 text-sm">
                    <strong className="truncate font-semibold">{l.name}</strong>
                    <span className="whitespace-nowrap font-semibold">{n(l.votes)}</span>
                  </div>
                  <div className="mb-1.5 mt-px truncate text-xs text-muted">{l.parent ? `${l.category} (${l.parent})` : l.category}</div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#e6ede9]">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round((l.votes / top) * 100)}%` }} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/results" className="mt-auto text-sm font-semibold text-brand hover:underline">
            See every category
          </Link>
        </>
      )}
    </Card>
  )
}

/* ---------- Events and the set-up checklist ---------- */

function EventsList({ events, money, className = '' }: { events: OverviewEvent[]; money: boolean; className?: string }) {
  return (
    <Card className={className}>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Your events</h2>
        {events.length > 0 && (
          <Link to="/elections" className="text-sm font-semibold text-brand hover:underline">
            View all
          </Link>
        )}
      </div>
      {events.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-3 pb-3 pt-7 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-field bg-[#f0f3f1] text-[#8a9a93]">
            <CalendarDays size={26} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="text-[17px] font-semibold">No events yet</div>
          <p className="max-w-[420px] text-sm leading-relaxed text-muted">Create your first event in three stages: the basics, your candidates and categories, then the voting rules.</p>
          <div className="mt-1 flex flex-wrap justify-center gap-3">
            <LinkButton to="/elections/new?type=award" className="gap-2">
              <Award size={18} strokeWidth={1.8} aria-hidden="true" />
              Create an award
            </LinkButton>
            <LinkButton to="/elections/new?type=election" variant="secondary" className="gap-2">
              <CalendarDays size={18} strokeWidth={1.8} aria-hidden="true" />
              Create an election
            </LinkButton>
          </div>
        </div>
      ) : (
        <ul>
          {events.map((e) => (
            <li key={e.id} className="border-t border-[#eef2f0]">
              <Link to={`/elections/${e.id}`} className="flex flex-wrap items-center gap-3.5 py-3 text-ink hover:bg-ground/60">
                <ElectionCover src={e.coverImageUrl} name={e.name} className="h-11 w-[72px] shrink-0 rounded-lg" />
                <span className="min-w-[180px] flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <strong className="truncate text-[15px] font-semibold">{e.name}</strong>
                    <StatusChip status={e.status} />
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted">
                    {e.status === 'upcoming' ? `Opens ${formatDateTime(e.startsAt)}` : e.status === 'live' ? `Closes ${formatDateTime(e.endsAt)}` : `Closed ${formatDateTime(e.endsAt)}`}
                    {e.pricePerVote !== undefined ? ` · ${ghs(e.pricePerVote)} per vote` : ''}
                  </span>
                </span>
                <span className="w-[84px] text-right">
                  <span className="block text-[15px] font-semibold">{n(e.votes)}</span>
                  <span className="block text-xs text-muted">votes</span>
                </span>
                {money && e.revenue !== undefined && (
                  <span className="w-[104px] text-right">
                    <span className="block text-[15px] font-semibold">{ghs(e.revenue)}</span>
                    <span className="block text-xs text-muted">revenue</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function Checklist({ data }: { data: OverviewData }) {
  const t = data.totals
  // Every step opens the most recent event, where the rest of the setup happens.
  const event = data.events[0] ? `/elections/${data.events[0].id}` : '/elections/new'
  const steps: { label: string; done: boolean; to: string }[] = [
    { label: 'Create your event', done: t.events > 0, to: '/elections/new' },
    { label: 'Add candidates and categories', done: data.events.some((e) => e.categoryCount > 0), to: event },
    { label: 'Choose the voting rules', done: data.events.some((e) => e.rulesSet), to: `${event}#rules` },
    { label: 'Share the dial code and event code', done: data.events.some((e) => e.status !== 'upcoming'), to: event },
  ]
  const done = steps.filter((s) => s.done).length
  const next = steps.find((s) => !s.done)
  if (!next) return null
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-[17px] font-bold">Finish setting up</h2>
        <span className="text-[13px] font-semibold text-muted">
          {done} of {steps.length}
        </span>
      </div>
      <div role="progressbar" aria-label="Set-up progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((done / steps.length) * 100)} className="my-3 h-1.5 overflow-hidden rounded-full bg-[#e6ede9]">
        <div className="h-full rounded-full bg-brand" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <Link to={next.to} className="flex min-h-11 items-center justify-between gap-2 text-sm font-semibold hover:text-brand">
        {next.label}
        <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
      </Link>
    </Card>
  )
}

/* ---------- Loading ---------- */

function OverviewSkeleton(): ReactNode {
  return (
    <div role="status" aria-label="Loading your dashboard" className="space-y-5">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="space-y-3.5 p-5">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-28" />
          </Card>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="space-y-4 lg:col-span-2">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-[190px] w-full" />
        </Card>
        <Card className="space-y-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </Card>
      </div>
    </div>
  )
}
