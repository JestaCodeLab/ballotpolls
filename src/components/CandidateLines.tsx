import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Camera, Check, Plus, Trash2, TriangleAlert } from 'lucide-react'
import type { Category } from '../lib/api'
import ImageCropper from './ImageCropper'
import { Button, Card } from './ui'
import { toast } from '../store/toast'

// One line of the list: a candidate and the category they stand in. `parent` is set when the category is a sub-category
// (picked from the library, or imported with a sub-category column).
export interface Line {
  id: number
  name: string
  category: string
  parent?: string
  photo: { blob: Blob; preview: string } | null
}

let nextId = 1
export const newLine = (p: Partial<Line> = {}): Line => ({ id: nextId++, name: '', category: '', photo: null, ...p })

const lc = (s: string) => s.trim().toLowerCase()
const MAX_FILE_MB = 10

interface Leaf {
  name: string
  parent?: string
}

// How a line's category compares with the library: used by an existing category, will be created, or cannot be used.
export type CategoryState = 'none' | 'existing' | 'new' | 'blocked'

function useLibrary(categories: Category[]) {
  return useMemo(() => {
    const byId = new Map(categories.map((c) => [c._id, c]))
    const withChildren = new Set(categories.map((c) => c.parentId).filter(Boolean))
    const leaves: Leaf[] = categories
      .filter((c) => !withChildren.has(c._id))
      .map((c) => ({ name: c.name, parent: c.parentId ? byId.get(c.parentId)?.name : undefined }))
      .sort((a, b) => a.name.localeCompare(b.name))
    const parents = new Set(categories.filter((c) => withChildren.has(c._id)).map((c) => lc(c.name)))
    return { leaves, parents }
  }, [categories])
}

export function resolveCategory(line: Line, lib: ReturnType<typeof useLibrary>): { state: CategoryState; leaf?: Leaf } {
  if (!line.category.trim()) return { state: 'none' }
  const q = lc(line.category)
  const leaf = lib.leaves.find((l) => lc(l.name) === q && (line.parent ? lc(l.parent ?? '') === lc(line.parent) : true))
  if (leaf) return { state: 'existing', leaf }
  if (!line.parent && lib.parents.has(q)) return { state: 'blocked' }
  return { state: 'new' }
}

// The rows to send to the server: a sub-category goes as category + subCategory, anything else as a top-level category.
export function toRow(line: Line, lib: ReturnType<typeof useLibrary>) {
  const { leaf } = resolveCategory(line, lib)
  const parent = leaf?.parent ?? line.parent
  return parent ? { category: parent, subCategory: leaf?.name ?? line.category.trim() } : { category: leaf?.name ?? line.category.trim() }
}

function PhotoTile({ line, onChange }: { line: Line; onChange: (p: Line['photo']) => void }) {
  const [cropSrc, setCropSrc] = useState<string | null>(null)
  useEffect(() => () => {
    if (cropSrc) URL.revokeObjectURL(cropSrc)
  }, [cropSrc])
  const label = line.photo ? `Change photo for line` : `Add a photo (optional)`
  return (
    <>
      <label title={label} className="relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[10px] border-2 border-dashed border-field bg-white text-muted focus-within:ring-2 focus-within:ring-brand hover:border-brand">
        <input
          type="file"
          accept="image/*"
          aria-label={label}
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            if (!file.type.startsWith('image/')) return toast.error('Please choose an image file')
            if (file.size > MAX_FILE_MB * 1024 * 1024) return toast.error(`Image must be under ${MAX_FILE_MB} MB`)
            setCropSrc(URL.createObjectURL(file))
          }}
        />
        {line.photo ? <img src={line.photo.preview} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <Camera size={18} strokeWidth={1.8} aria-hidden="true" />}
      </label>
      {cropSrc && (
        <ImageCropper
          src={cropSrc}
          aspect={1}
          output={{ width: 600, height: 600 }}
          title="Crop photo"
          onCancel={() => setCropSrc(null)}
          onDone={(blob) => {
            setCropSrc(null)
            onChange({ blob, preview: URL.createObjectURL(blob) })
          }}
        />
      )}
    </>
  )
}

function CategoryField({ line, lib, index, onChange }: { line: Line; lib: ReturnType<typeof useLibrary>; index: number; onChange: (category: string, parent?: string) => void }) {
  const id = useId()
  const [focused, setFocused] = useState(false)
  const [active, setActive] = useState(0)
  const wrap = useRef<HTMLDivElement>(null)
  const { state } = resolveCategory(line, lib)
  const q = lc(line.category)
  const matches = q && state !== 'existing' ? lib.leaves.filter((l) => lc(l.name).includes(q)).slice(0, 5) : []
  const open = focused && matches.length > 0

  const pick = (l: Leaf) => {
    onChange(l.name, l.parent)
    setFocused(false)
  }
  const onKey = (e: KeyboardEvent) => {
    if (!open) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(matches.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(0, a - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      pick(matches[Math.min(active, matches.length - 1)])
    } else if (e.key === 'Escape') setFocused(false)
  }

  return (
    <div ref={wrap} className="relative min-w-0 flex-1 basis-60">
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        aria-label={`Category, line ${index + 1}`}
        placeholder="Type a category"
        maxLength={80}
        value={line.category}
        onChange={(e) => {
          setActive(0)
          onChange(e.target.value)
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={onKey}
        className={`min-h-10 w-full rounded-lg border bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-brand/20 ${state === 'existing' ? 'border-brand' : state === 'blocked' ? 'border-danger' : 'border-field focus:border-brand'}`}
      />
      {open && (
        <ul id={`${id}-list`} role="listbox" aria-label="Matching categories" className="absolute inset-x-0 top-11 z-20 rounded-xl border border-line bg-white p-1.5 shadow-xl shadow-ink/15">
          {matches.map((l, i) => (
            <li key={`${l.parent}|${l.name}`} id={`${id}-opt-${i}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                tabIndex={-1}
                // mousedown, not click, so the pick happens before the field loses focus and the list closes.
                onMouseDown={(e) => {
                  e.preventDefault()
                  pick(l)
                }}
                className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-lg px-2.5 text-left text-sm ${i === active ? 'bg-ground' : ''}`}
              >
                <span className="truncate">{l.name}</span>
                {l.parent && <span className="shrink-0 text-xs text-muted">{l.parent}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {state === 'existing' && (
        <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0b5a43]">
          <Check size={13} strokeWidth={3} aria-hidden="true" />
          Existing category, will be used
        </div>
      )}
      {state === 'new' && (
        <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#7a5200]">
          <Plus size={13} strokeWidth={2.6} aria-hidden="true" />
          New category, created when you finish
        </div>
      )}
      {state === 'blocked' && (
        <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-semibold text-danger">
          <TriangleAlert size={13} strokeWidth={2.2} aria-hidden="true" />
          This category has sub-categories. Pick one of them.
        </div>
      )}
    </div>
  )
}

interface Props {
  lines: Line[]
  setLines: (lines: Line[]) => void
  categories: Category[]
  person: string
  people: string
  onBack: () => void
  onNext: () => void
  // Another way of filling the ballot is set up (a registration link), so an empty list is fine.
  allowEmpty?: boolean
  // Something to show above the list, e.g. what an import just added.
  notice?: ReactNode
}

// Stage 2: one line for each candidate and the category they stand in, like the lines of an invoice. Nothing is saved
// until the last stage, so the whole list can be reworked here without leaving the page.
export default function CandidateLines({ lines, setLines, categories, person, people, onBack, onNext, allowEmpty, notice }: Props) {
  const lib = useLibrary(categories)

  const patch = (id: number, p: Partial<Line>) => setLines(lines.map((l) => (l.id === id ? { ...l, ...p } : l)))
  const remove = (id: number) => {
    const gone = lines.find((l) => l.id === id)
    if (gone?.photo) URL.revokeObjectURL(gone.photo.preview)
    setLines(lines.length > 1 ? lines.filter((l) => l.id !== id) : [newLine()])
  }

  const used = lines.filter((l) => l.name.trim() || l.category.trim())
  const totals = useMemo(() => {
    const filled = lines.filter((l) => l.name.trim())
    const states = lines.map((l) => resolveCategory(l, lib).state)
    const existing = new Set(lines.filter((_, i) => states[i] === 'existing').map((l) => lc(l.category)))
    const fresh = new Set(lines.filter((_, i) => states[i] === 'new').map((l) => `${lc(l.parent ?? '')}|${lc(l.category)}`))
    return { candidates: new Set(filled.map((l) => lc(l.name))).size, existing: existing.size, fresh: fresh.size }
  }, [lines, lib])

  const next = () => {
    if (used.length === 0) return allowEmpty ? onNext() : toast.error(`Add at least one ${person}`)
    const seen = new Set<string>()
    for (const [i, l] of lines.entries()) {
      if (!l.name.trim() && !l.category.trim()) continue
      if (l.name.trim().length < 2) return toast.error(`Line ${i + 1}: enter the ${person}’s name`)
      if (!l.category.trim()) return toast.error(`Line ${i + 1}: enter a category`)
      if (resolveCategory(l, lib).state === 'blocked') return toast.error(`Line ${i + 1}: that category has sub-categories`, 'Pick one of them.')
      const key = `${lc(l.name)}|${lc(l.parent ?? '')}|${lc(l.category)}`
      if (seen.has(key)) return toast.error(`Line ${i + 1} repeats an earlier line`)
      seen.add(key)
    }
    onNext()
  }

  return (
    <>
      {notice}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-[260px] flex-1">
            <h2 className="font-display text-xl font-bold">Enter {people} manually</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">Add one line for each {person} and the category they stand in. Add the same {person} on two lines to put them in two categories.</p>
          </div>
        </div>

        <div role="group" aria-label={`${people} and categories`} className="space-y-2.5">
          <div aria-hidden="true" className="hidden gap-3 px-3 text-xs font-semibold uppercase tracking-wide text-muted sm:flex">
            <span className="w-7 shrink-0" />
            <span className="w-10 shrink-0">Photo</span>
            <span className="min-w-0 flex-1 basis-48">{person} name</span>
            <span className="min-w-0 flex-1 basis-60">Category</span>
            <span className="w-10 shrink-0" />
          </div>
          {lines.map((l, i) => (
            <div key={l.id} className="flex flex-wrap items-start gap-2.5 rounded-xl border border-[#e1e9e5] bg-[#fbfcfb] px-3 py-2.5">
              <span aria-hidden="true" className="flex h-10 w-7 shrink-0 items-center text-sm font-semibold text-muted">
                {i + 1}
              </span>
              <PhotoTile line={l} onChange={(photo) => patch(l.id, { photo })} />
              <input
                type="text"
                aria-label={`${person} name, line ${i + 1}`}
                placeholder={`${person[0].toUpperCase()}${person.slice(1)} name`}
                maxLength={100}
                value={l.name}
                onChange={(e) => patch(l.id, { name: e.target.value })}
                className="min-h-10 min-w-0 flex-1 basis-48 rounded-lg border border-field bg-white px-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
              <CategoryField line={l} lib={lib} index={i} onChange={(category, parent) => patch(l.id, { category, parent })} />
              <button type="button" onClick={() => remove(l.id)} aria-label={`Remove line ${i + 1}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-danger hover:bg-red-50">
                <Trash2 size={17} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setLines([...lines, newLine()])}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#8fb5a6] bg-[#f4f9f6] text-[15px] font-semibold text-[#0b5a43] hover:bg-brand-tint"
        >
          <Plus size={18} strokeWidth={2.2} aria-hidden="true" />
          Add another {person}
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-[#eef2f0] pt-4">
          <p className="min-w-[240px] flex-1 text-sm leading-relaxed text-muted" aria-live="polite">
            {totals.candidates} {totals.candidates === 1 ? person : people} · {totals.existing} from your library
            {totals.fresh > 0 ? ` · ${totals.fresh} new ${totals.fresh === 1 ? 'category' : 'categories'} to create` : ''}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={onBack} className="min-h-12">
              Back
            </Button>
            <Button onClick={next} className="min-h-12 px-6">
              Save and continue to rules
            </Button>
          </div>
        </div>
      </Card>

    </>
  )
}

export { useLibrary }
