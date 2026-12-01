import type { ReactNode } from 'react'

export type TooltipAlign = 'left' | 'center' | 'right'

// Which way a bar's details should open, so those near either end of a chart stay inside it. `edge` is how many bars at
// each end count as near.
export const alignFor = (index: number, count: number, edge = 1): TooltipAlign => (count === 1 ? 'center' : index < edge ? 'left' : index >= count - edge ? 'right' : 'center')

const ALIGN: Record<TooltipAlign, string> = { left: 'left-0', center: 'left-1/2 -translate-x-1/2', right: 'right-0' }

// The details shown over a bar on hover, keyboard focus or tap. Put it inside an element with the classes
// "group relative"; `bottom` is how far above that element's base it sits.
export default function ChartTooltip({ align, bottom, children }: { align: TooltipAlign; bottom: string; children: ReactNode }) {
  return (
    <span
      role="tooltip"
      className={`pointer-events-none absolute z-20 hidden w-max max-w-[230px] rounded-[10px] bg-ink px-3 py-2.5 text-left text-[13px] font-normal leading-snug text-white shadow-lg group-hover:block group-focus-visible:block ${ALIGN[align]}`}
      style={{ bottom }}
    >
      {children}
    </span>
  )
}
