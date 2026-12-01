import { useEffect, useRef } from 'react'
import { Check, Loader2, TriangleAlert } from 'lucide-react'
import { Button, LinkButton } from './ui'

interface Props {
  name: string
  steps: string[]
  // Index of the step being worked on; steps before it are done.
  current: number
  done: boolean
  error: string | null
  // Where "Open" goes once everything is saved.
  openTo: string
  onRetry: () => void
  onClose: () => void
}

// Shown while an event is being saved at the end of the creation stages: a progress bar, the step in hand, and the list of
// steps so it is clear that work is happening. It cannot be dismissed while it works.
export default function CreatingEventModal({ name, steps, current, done, error, openTo, onRetry, onClose }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    panel.current?.focus()
  }, [])

  const pct = done ? 100 : Math.round((current / steps.length) * 100)
  const title = done ? `${name} is ready` : error ? 'Something went wrong' : `Setting up ${name}`

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-ink/60 px-5 py-[12vh]">
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="creating-title" className="w-full max-w-[520px] space-y-5 rounded-[18px] bg-white p-8 shadow-2xl outline-none">
        <div className="flex items-center gap-3.5">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] ${done ? 'bg-brand text-white' : error ? 'bg-red-50 text-danger' : 'bg-brand-tint text-brand'}`}>
            {done ? <Check size={26} strokeWidth={3} aria-hidden="true" /> : error ? <TriangleAlert size={24} strokeWidth={2} aria-hidden="true" /> : <Loader2 size={24} strokeWidth={2.4} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
          </span>
          <div className="min-w-0">
            <h2 id="creating-title" className="font-display text-[22px] font-bold leading-tight">{title}</h2>
            <p className="mt-0.5 text-sm text-muted">{done ? 'Your event, candidates and rules are all in place.' : error ? error : 'We are putting everything together for you.'}</p>
          </div>
        </div>

        {!error && (
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <span key={current} aria-live="polite" className="step-in text-[15px] font-semibold">
                {done ? 'All done' : `${steps[current]}…`}
              </span>
              <span className="text-[13px] font-semibold text-muted">{pct}%</span>
            </div>
            <div role="progressbar" aria-label="Setting up your event" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="h-2.5 overflow-hidden rounded-full bg-[#e3eae6]">
              <div className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out" style={{ width: `${Math.max(pct, 4)}%` }} />
            </div>
          </div>
        )}

        <ul className="space-y-2">
          {steps.map((s, i) => {
            const finished = done || i < current
            const now = !done && i === current
            return (
              <li key={s} className={`flex items-center gap-2.5 text-sm ${finished ? 'text-ink' : now ? (error ? 'font-semibold text-danger' : 'font-semibold text-[#0b5a43]') : 'text-[#8a9a93]'}`}>
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${finished ? 'bg-brand' : now ? (error ? 'border-2 border-danger' : 'border-2 border-brand') : 'border-2 border-[#cfdad5]'}`}>
                  {finished && <Check size={11} strokeWidth={4} aria-hidden="true" className="text-white" />}
                </span>
                {s}
              </li>
            )
          })}
        </ul>

        {done && (
          <div className="flex justify-end pt-1">
            <LinkButton to={openTo} className="min-h-12 px-6">
              Open {name}
            </LinkButton>
          </div>
        )}
        {error && (
          <div className="flex flex-wrap justify-end gap-3 pt-1">
            <Button variant="secondary" onClick={onClose} className="min-h-12">
              Back to rules
            </Button>
            <Button onClick={onRetry} className="min-h-12 px-6">
              Try again
            </Button>
          </div>
        )}
        {!done && !error && <p className="text-[13px] leading-relaxed text-muted">This usually takes a few seconds. Please keep this page open.</p>}
      </div>
    </div>
  )
}
