import { Check } from 'lucide-react'
import type { EventType } from '../lib/api'
import { EVENT_TYPES } from '../lib/eventType'

const BLURB: Record<EventType, string> = {
  award: 'People nominate and vote for winners. Uses nominees, winners and certificates.',
  election: 'Voters choose leaders for positions. Uses candidates and results.',
}

// Two big choices, Award or Election. A radio group, so the arrow keys move between them.
export default function TypePicker({ value, onChange, disabled }: { value: EventType; onChange: (t: EventType) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Type" className="grid gap-3 sm:grid-cols-2">
      {(Object.keys(EVENT_TYPES) as EventType[]).map((k) => {
        const t = EVENT_TYPES[k]
        const on = value === k
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(k)}
            className={`relative flex items-start gap-3.5 rounded-xl p-[18px] text-left disabled:opacity-60 ${on ? 'border-2 border-brand bg-brand-tint' : 'border border-field bg-white hover:bg-ground'}`}
          >
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-brand ${on ? 'bg-white' : 'bg-brand-tint'}`}>
              <t.Icon size={24} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="min-w-0 pr-6">
              <span className="block text-base font-semibold">{t.label}</span>
              <span className="mt-1 block text-sm leading-snug text-muted">{BLURB[k]}</span>
            </span>
            {on && (
              <span className="absolute right-3.5 top-3.5 flex h-6 w-6 items-center justify-center rounded-full bg-brand text-white">
                <Check size={14} strokeWidth={3} aria-hidden="true" />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
