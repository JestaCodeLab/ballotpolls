import type { EventType } from '../lib/api'
import { eventType } from '../lib/eventType'

// A small outlined chip: "Award" or "Election", with its icon. Neutral on purpose, so it does not compete with the status chip.
export default function TypeChip({ type, className = '' }: { type?: EventType | null; className?: string }) {
  const t = eventType(type)
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border border-field bg-white px-2.5 py-1 text-xs font-semibold text-ink ${className}`}>
      <t.Icon size={13} strokeWidth={2} aria-hidden="true" />
      {t.label}
    </span>
  )
}
