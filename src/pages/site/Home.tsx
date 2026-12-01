import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, ListChecks, Smartphone, Wallet } from 'lucide-react'
import { api, type PublicElection } from '../../lib/api'
import { useSeo } from '../../lib/useSeo'
import { DEFAULT_DESCRIPTION, SITE_NAME, absoluteUrl, ogImage } from '../../lib/site'
import { EventCard, EventGridSkeleton, Section } from '../../components/site/parts'
import SolutionCards from '../../components/site/SolutionCards'
import HeroSlider from '../../components/site/HeroSlider'

type VoteMode = 'ussd' | 'online'
const MODES: { key: VoteMode; label: string }[] = [
  { key: 'ussd', label: 'USSD' },
  { key: 'online', label: 'Online' },
]

const STEPS: Record<VoteMode, { intro: string; steps: string[][] }> = {
  ussd: {
    intro: 'No app, no internet. Anyone with a phone can vote in three steps.',
    steps: [
  ['Dial the shortcode', 'Dial the short code shown on the event. It works on any phone, with no app and no internet.'],
  ['Enter the nominee’s or candidate’s code', 'Everyone on the ballot has their own code, shown on their flyer and on the event page. Type it, then confirm.'],
  ['Pay by mobile money', 'Approve the payment prompt on your phone. Your vote counts as soon as the payment is confirmed.'],
    ],
  },
  online: {
    intro: 'Vote from any phone or computer with a browser. It takes three steps.',
    steps: [
      ['Open the event page', 'Find the event on this website, or open the link shared by the organiser.'],
      ['Choose your nominee or candidate', 'Pick the category, choose who you are voting for and enter how many votes you want to give.'],
      ['Pay by mobile money', 'Approve the payment prompt on your phone. Your vote counts as soon as the payment is confirmed.'],
    ],
  },
}

const FEATURES = [
  { icon: ListChecks, title: 'Categories and nominees', body: 'Build a library once and reuse it. Add nominees or candidates one by one, from a list, or by importing a spreadsheet.' },
  { icon: BarChart3, title: 'Live results', body: 'Follow every category as votes arrive, with a countdown to closing and the revenue it has earned.' },
  { icon: Smartphone, title: 'Mobile money payments', body: 'Voters pay for each vote from their phone. You set the price per vote for every event.' },
  { icon: Wallet, title: 'Withdraw your revenue', body: 'Request a payout from your dashboard and confirm it with an SMS code. Approved withdrawals are released within 1 hour.' },
]

export default function Home() {
  const [mode, setMode] = useState<VoteMode>('ussd')
  const [elections, setElections] = useState<PublicElection[] | null>(null)

  useEffect(() => {
    api
      .get<PublicElection[]>('/public/elections')
      .then((r) => setElections(r.data))
      .catch(() => setElections([]))
  }, [])

  useSeo({
    title: 'BallotPolls | Online & USSD Voting Platform in Ghana',
    description: DEFAULT_DESCRIPTION,
    path: '/',
    image: ogImage('home'),
    jsonLd: [
      { '@context': 'https://schema.org', '@type': 'Organization', name: SITE_NAME, url: absoluteUrl('/'), logo: absoluteUrl('/favicon.svg') },
      { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: absoluteUrl('/'), description: DEFAULT_DESCRIPTION },
    ],
  })

  // Elections open right now, or failing that the latest ones.
  const live = (elections ?? []).filter((e) => e.status === 'live')
  const featured = (live.length ? live : (elections ?? [])).slice(0, 3)

  return (
    <>
      <HeroSlider />

      <Section className="pb-16 pt-16">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{live.length || elections === null ? 'Happening now' : 'Latest events'}</h2>
            <p className="mt-2 text-[17px] text-muted">{live.length || elections === null ? 'Events open for voting right now.' : 'Browse the most recent events.'}</p>
          </div>
          <Link to="/events" className="text-base font-semibold text-brand hover:underline">
            View all events
          </Link>
        </div>
        {elections === null ? (
          <EventGridSkeleton />
        ) : featured.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((e) => (
              <EventCard key={e.slug} e={e} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-field bg-white px-6 py-12 text-center text-muted">No events are listed yet. Check back soon.</p>
        )}
      </Section>

      <div className="border-y border-line bg-white">
        <Section className="py-16">
          <h2 className="text-center font-display text-3xl font-bold tracking-tight md:text-4xl">Voting for Every Occasion</h2>
          <p className="mx-auto mb-10 mt-3 max-w-[720px] text-center text-[17px] leading-relaxed text-muted">Whether you’re organising an awards show, school election, church event or corporate vote, BallotPolls gives you the tools to make it happen.</p>
          <SolutionCards />
        </Section>
      </div>

      <Section className="py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">How {mode === 'ussd' ? 'USSD' : 'Online'} Voting Works</h2>
            <p className="mt-2 max-w-[560px] text-[17px] text-muted">{STEPS[mode].intro}</p>
          </div>
          <div role="tablist" aria-label="Voting method" className="flex gap-2">
            {MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                role="tab"
                aria-selected={mode === m.key}
                onClick={() => setMode(m.key)}
                className={`min-h-11 rounded-full border px-5 text-[15px] font-semibold ${mode === m.key ? 'border-ink bg-ink text-white' : 'border-field bg-white hover:bg-ground'}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <ol className="grid gap-5 md:grid-cols-3">
          {STEPS[mode].steps.map(([title, body], i) => (
            <li key={title} className="rounded-2xl border border-line bg-white p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-ink font-display text-xl font-bold text-accent">{i + 1}</div>
              <h3 className="mt-[18px] font-display text-[22px] font-bold">{title}</h3>
              <p className="mt-2 text-base leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <div className="border-y border-line bg-white">
        <Section className="py-16">
          <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">Everything you need to run it</h2>
          <p className="mb-8 mt-2 max-w-[560px] text-[17px] text-muted">One dashboard for the whole event, from the first category to the payout.</p>
          <div className="grid gap-5 md:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex gap-[18px] rounded-2xl border border-line bg-ground p-6">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
                  <f.icon size={24} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-xl font-bold">{f.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <Section className="py-16">
        <div className="flex flex-wrap items-center justify-between gap-7 rounded-3xl bg-ink p-8 md:p-14">
          <div className="max-w-[600px]">
            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-white md:text-[40px]">Ready to run yours?</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-[#b7c7bf]">Create an account with your phone number and set up your first award or election in minutes.</p>
          </div>
          <Link to="/register" className="inline-flex min-h-[52px] items-center rounded-xl bg-accent px-7 text-base font-bold text-ink hover:brightness-95">
            Create your event
          </Link>
        </div>
      </Section>
    </>
  )
}
