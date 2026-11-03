import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { useDismiss } from '../lib/useDismiss'
import { EVENT_TYPES } from '../lib/eventType'
import type { EventType } from '../lib/api'

const BLURB: Record<EventType, string> = {
  award: 'Nominees, public voting and winners.',
  election: 'Candidates standing for positions.',
}

// The "New event" button: opens a small menu to start an award or an election.
export default function NewEventMenu() {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, wrap, close)
  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-dark"
      >
        New event
        <ChevronDown size={16} strokeWidth={2} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" aria-label="New event" className="absolute right-0 top-full z-30 mt-1.5 w-80 max-w-[85vw] rounded-[14px] border border-line bg-white p-1.5 shadow-xl shadow-ink/15">
          {(Object.keys(EVENT_TYPES) as EventType[]).map((k) => {
            const t = EVENT_TYPES[k]
            return (
              <Link key={k} role="menuitem" to={`/elections/new?type=${k}`} onClick={close} className="flex items-start gap-3 rounded-[10px] px-3 py-2.5 text-ink hover:bg-ground focus-visible:bg-ground focus-visible:outline-none">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-brand-tint text-brand">
                  <t.Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[15px] font-semibold">New {t.label.toLowerCase()}</span>
                  <span className="block text-[13px] leading-snug text-muted">{BLURB[k]}</span>
                </span>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
