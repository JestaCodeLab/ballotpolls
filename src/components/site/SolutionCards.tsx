import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Flame } from 'lucide-react'
import { SOLUTIONS, type Solution } from '../../lib/solutions'
import { initials, tone } from '../../lib/format'

// A person's initials on a soft colour, standing in for a photo in the example cards.
const Face = ({ name, size = 28 }: { name: string; size?: number }) => (
  <span style={{ width: size, height: size, fontSize: size * 0.38 }} className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-ink/65 ${tone(name)}`}>
    {initials(name)}
  </span>
)

const Ballot = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="w-[200px] rounded-2xl bg-white p-3.5 shadow-xl shadow-ink/15">
    <div className="text-[13px] font-semibold leading-tight">{title}</div>
    <div className="mt-2.5 flex flex-col gap-1.5">{children}</div>
  </div>
)

const Choice = ({ name, on }: { name: string; on?: boolean }) => (
  <div className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] font-medium ${on ? 'border-2 border-brand bg-brand-tint' : 'border border-line'}`}>
    <Face name={name} size={24} />
    <span className="min-w-0 flex-1 truncate">{name}</span>
    {on ? <Check size={14} strokeWidth={3} aria-hidden="true" className="rounded-full bg-brand p-[2px] text-white" /> : <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border border-field" />}
  </div>
)

const Cta = ({ children, color }: { children: ReactNode; color: string }) => (
  <div style={{ background: color }} className="mt-1 rounded-lg py-2 text-center text-xs font-semibold text-white">
    {children}
  </div>
)

// Small pictures of the voting screen, one for each audience. They are decoration: the names and numbers are examples.
function Example({ s }: { s: Solution }) {
  if (s.slug === 'awards')
    return (
      <div className="w-[190px] rounded-2xl bg-white p-3.5 shadow-xl shadow-ink/15">
        <div className={`flex aspect-[4/3] items-center justify-center rounded-xl font-display text-3xl font-bold text-ink/45 ${tone('Contestant 05')}`}>05</div>
        <div className="mt-2.5 text-[13px] leading-tight text-muted">Vote for</div>
        <div className="text-[15px] font-bold leading-tight">Contestant 05</div>
        <Cta color={s.tone.button}>Vote Now</Cta>
        <div className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-ground px-2.5 py-1.5 text-[11px] font-semibold">
          <Flame size={13} strokeWidth={2} aria-hidden="true" className="text-[#d9480f]" />
          2,543 votes
        </div>
      </div>
    )
  if (s.slug === 'schools')
    return (
      <Ballot title="SRC President">
        <Choice name="Candidate A" on />
        <Choice name="Candidate B" />
        <Choice name="Candidate C" />
        <Cta color={s.tone.button}>Cast Vote</Cta>
      </Ballot>
    )
  if (s.slug === 'church')
    return (
      <Ballot title="Church Leadership Election">
        <Choice name="Pastor A" on />
        <Choice name="Reverend B" />
        <Choice name="Elder C" />
        <Cta color={s.tone.button}>Cast Vote</Cta>
      </Ballot>
    )
  return (
    <Ballot title="Employee of the Year">
      {[
        ['Colleague A', 42, true],
        ['Colleague B', 33, false],
        ['Colleague C', 25, false],
      ].map(([name, pct, lead]) => (
        <div key={String(name)} className="flex items-center gap-2 text-[11px]">
          <Face name={String(name)} size={24} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium">{name}</div>
            <div className="mt-0.5 h-1.5 rounded-full bg-line">
              <div className={`h-1.5 rounded-full ${lead ? 'bg-[#2fbf4a]' : 'bg-[#9aa8a2]'}`} style={{ width: `${Number(pct) * 2}%` }} />
            </div>
          </div>
          <span className="font-semibold">{pct}%</span>
        </div>
      ))}
    </Ballot>
  )
}

function Card({ s }: { s: Solution }) {
  // If the photo cannot load, the card keeps its tint and shows the example screen instead.
  const [photo, setPhoto] = useState(true)
  const example = !s.pictureHasCard || !photo
  return (
    <Link
      to={`/solutions/${s.slug}`}
      style={{ background: s.tone.bg }}
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-line/60 text-ink shadow-sm transition-shadow hover:shadow-xl sm:min-h-[300px]"
    >
      {/* The picture has its own panel on the right (below the words on a phone) and fades into the tint on its left edge. */}
      <div className="relative order-last h-60 sm:absolute sm:inset-y-0 sm:right-0 sm:order-none sm:h-auto sm:w-[58%]">
        {photo && (
          <img
            src={s.image}
            alt=""
            loading="lazy"
            onError={() => setPhoto(false)}
            style={{ objectPosition: `${s.focus} center` }}
            className="h-full w-full object-cover [mask-image:linear-gradient(180deg,transparent_0%,#000_22%)] sm:[mask-image:linear-gradient(90deg,transparent_0%,#000_30%)]"
          />
        )}
        {example && (
          <div aria-hidden="true" className="absolute bottom-3 right-3 origin-bottom-right scale-[0.8] sm:bottom-4 sm:right-4">
            <Example s={s} />
          </div>
        )}
      </div>
      <div className="relative z-10 flex flex-col p-6 sm:w-[44%] sm:p-7">
        <span style={{ background: s.tone.tile, color: s.tone.fg }} className="flex h-14 w-14 items-center justify-center rounded-2xl">
          <s.icon size={28} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <h3 className="mt-5 font-display text-3xl font-bold leading-[1.08] tracking-tight sm:text-[34px]">{s.name}</h3>
        <p className="mt-3 max-w-[260px] text-base leading-relaxed text-muted">{s.blurb}</p>
        <span className="mt-6 inline-flex items-center gap-2 text-base font-semibold text-brand sm:mt-auto sm:pt-6">
          {s.explore}
          <ArrowRight size={18} strokeWidth={2} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  )
}

export default function SolutionCards() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {SOLUTIONS.map((s) => (
        <Card key={s.slug} s={s} />
      ))}
    </div>
  )
}
