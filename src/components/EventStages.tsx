import { Check } from 'lucide-react'

export const STAGES = [
  { title: 'Create', body: 'Name, dates, cover and price' },
  { title: 'Candidates & Categories', body: 'Who is on the ballot' },
  { title: 'Rules', body: 'How people may vote' },
]

// The three stages of setting up an event. `current` is the stage being worked on (1 to 3); `done` lists the stages
// already finished, which show a tick.
export default function EventStages({ current, done = [] }: { current: 1 | 2 | 3; done?: number[] }) {
  return (
    <ol aria-label="Event setup stages" className="grid gap-2 rounded-[14px] border border-line bg-white p-3 sm:grid-cols-3">
      {STAGES.map((s, i) => {
        const n = i + 1
        const finished = done.includes(n)
        const active = n === current
        return (
          <li key={s.title} aria-current={active ? 'step' : undefined} className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 ${active ? 'bg-brand-tint' : ''}`}>
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${finished ? 'bg-brand text-white' : active ? 'bg-ink text-accent' : 'bg-ground text-muted'}`}
            >
              {finished ? <Check size={16} strokeWidth={2.4} aria-label="Done" /> : n}
            </span>
            <span className="min-w-0">
              <span className={`block text-[15px] leading-tight ${active ? 'font-bold text-[#0b5a43]' : 'font-semibold'}`}>{s.title}</span>
              <span className="block text-xs leading-snug text-muted">{s.body}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
