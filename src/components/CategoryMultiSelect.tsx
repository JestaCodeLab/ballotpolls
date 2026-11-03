import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react'
import { useDismiss } from '../lib/useDismiss'
import type { CategoryChoice } from '../lib/registration'

interface Props {
  label: string
  hint?: string
  // Every category in the library that can be chosen (the ones without sub-categories).
  options: CategoryChoice[]
  value: CategoryChoice[]
  onChange: (next: CategoryChoice[]) => void
}

const MAX_CHIPS = 3
const same = (a: CategoryChoice, b: CategoryChoice) => a.name.toLowerCase() === b.name.toLowerCase() && (a.parent ?? '').toLowerCase() === (b.parent ?? '').toLowerCase()

// A dropdown for choosing several categories from a long list. The chosen ones show as chips inside the field, up to three,
// then "+N more". The list is searchable, and typing a name that is not there offers to add it as a new category.
export default function CategoryMultiSelect({ label, hint, options, value, onChange }: Props) {
  const id = useId()
  const wrap = useRef<HTMLDivElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const close = () => {
    setOpen(false)
    setQ('')
  }
  useDismiss(open, wrap, close)

  // The library plus anything the person added, so a new category stays in the list while it is being set up.
  const all = useMemo(() => [...options, ...value.filter((v) => !options.some((o) => same(o, v)))].sort((a, b) => a.name.localeCompare(b.name)), [options, value])
  const needle = q.trim().toLowerCase()
  const shown = needle ? all.filter((o) => o.name.toLowerCase().includes(needle)) : all
  const chosen = (o: CategoryChoice) => value.some((v) => same(v, o))
  const canAdd = needle.length > 0 && !all.some((o) => o.name.toLowerCase() === needle)

  const toggle = (o: CategoryChoice) => onChange(chosen(o) ? value.filter((v) => !same(v, o)) : [...value, o])
  const add = () => {
    const name = q.trim().replace(/\s+/g, ' ')
    if (!name) return
    onChange([...value, { name }])
    setQ('')
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && canAdd && shown.length === 0) {
      e.preventDefault()
      add()
    }
  }

  const extra = Math.max(0, value.length - MAX_CHIPS)
  return (
    <div ref={wrap} className="relative">
      <div id={`${id}-label`} className="text-[15px] font-semibold">
        {label}
      </div>
      {hint && <p className="mb-2.5 mt-1 text-sm leading-relaxed text-muted">{hint}</p>}
      <div
        className={`flex min-h-12 items-center gap-2 rounded-[10px] border bg-white py-1.5 pl-2.5 pr-2 ${open ? 'border-brand ring-2 ring-brand/20' : 'border-field'}`}
      >
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          {value.length === 0 && (
            <button type="button" onClick={() => setOpen(true)} className="px-1 text-left text-[15px] text-muted">
              Select categories
            </button>
          )}
          {value.slice(0, MAX_CHIPS).map((v) => (
            <span key={`${v.parent}|${v.name}`} className="inline-flex min-h-8 max-w-[220px] items-center gap-1 rounded-full bg-brand-tint py-0 pl-3 pr-1 text-[13px] font-semibold text-[#0b5a43]">
              <span className="truncate">{v.name}</span>
              <button type="button" aria-label={`Remove ${v.name}`} onClick={() => toggle(v)} className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-white/60">
                <X size={12} strokeWidth={2.6} aria-hidden="true" />
              </button>
            </span>
          ))}
          {extra > 0 && (
            <button type="button" onClick={() => setOpen(true)} className="min-h-8 rounded-full bg-ink px-3 text-[13px] font-semibold text-white">
              +{extra} more
            </button>
          )}
        </div>
        <button
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-labelledby={`${id}-label`}
          aria-label={open ? 'Close the category list' : 'Open the category list'}
          onClick={() => {
            setOpen((o) => !o)
            setQ('')
          }}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-ground"
        >
          <ChevronDown size={18} strokeWidth={2} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      <div className="mt-2 text-[13px] text-muted" aria-live="polite">
        {value.length === 0 ? 'Pick at least one category.' : `${value.length} ${value.length === 1 ? 'category' : 'categories'} selected`}
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 flex flex-col gap-2 rounded-[14px] border border-line bg-white p-2.5 shadow-xl shadow-ink/15">
          <div className="relative">
            <Search size={16} strokeWidth={1.8} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              ref={search}
              autoFocus
              type="search"
              aria-label="Search or add a category"
              placeholder="Search or type a new category"
              value={q}
              maxLength={80}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={onKey}
              className="min-h-11 w-full rounded-[10px] border border-field bg-white pl-9 pr-3 text-[15px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>
          <ul id={`${id}-list`} role="listbox" aria-multiselectable="true" aria-label="Categories" className="max-h-[232px] space-y-0.5 overflow-y-auto">
            {shown.map((o) => {
              const on = chosen(o)
              return (
                <li key={`${o.parent}|${o.name}`} role="option" aria-selected={on}>
                  <button type="button" onClick={() => toggle(o)} className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-2.5 text-left text-[15px] hover:bg-ground ${on ? 'bg-[#f4f9f6]' : ''}`}>
                    <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border-2 ${on ? 'border-brand bg-brand text-white' : 'border-field bg-white'}`}>
                      {on && <Check size={12} strokeWidth={3.6} />}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{o.name}</span>
                    {o.parent && <span className="shrink-0 text-xs text-muted">{o.parent}</span>}
                    {!options.some((x) => same(x, o)) && <span className="shrink-0 text-xs text-muted">New</span>}
                  </button>
                </li>
              )
            })}
            {shown.length === 0 && !canAdd && <li className="px-2.5 py-2.5 text-sm text-muted">No category matches “{q}”.</li>}
          </ul>
          {canAdd && (
            <button type="button" onClick={add} className="flex min-h-11 items-center gap-2.5 rounded-[10px] border border-dashed border-[#8fb5a6] bg-[#f4f9f6] px-3 text-left text-[15px] font-semibold text-[#0b5a43]">
              <Plus size={16} strokeWidth={2.4} aria-hidden="true" />
              Add “{q.trim()}” as a new category
            </button>
          )}
          <div className="flex items-center justify-between gap-2.5 border-t border-[#eef2f0] pt-2">
            <button type="button" onClick={() => onChange([])} className="min-h-10 rounded-lg px-2 text-sm font-semibold text-danger hover:bg-red-50">
              Clear all
            </button>
            <button type="button" onClick={close} className="min-h-10 rounded-[10px] bg-brand px-[18px] text-sm font-semibold text-white hover:bg-brand-dark">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
