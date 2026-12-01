import { useMemo, useState, type ReactNode } from 'react'
import { Check, FileSpreadsheet, Link2, Pencil } from 'lucide-react'
import type { Category } from '../lib/api'
import type { RegistrationDraft } from '../lib/registration'
import { todayISO } from '../lib/datetime'
import { Button, Card } from './ui'
import CandidateLines, { newLine, useLibrary, type Line } from './CandidateLines'
import ImportCandidates from './ImportCandidates'
import CategoryMultiSelect from './CategoryMultiSelect'
import RegistrationFee from './RegistrationFee'
import DateTimeField from './DateTimeField'
import { toast } from '../store/toast'

type View = 'choose' | 'manual' | 'link'

interface Props {
  lines: Line[]
  setLines: (lines: Line[]) => void
  categories: Category[]
  person: string
  people: string
  registration: RegistrationDraft | null
  setRegistration: (r: RegistrationDraft | null) => void
  // The voting window opens here, so a registration deadline has to come before it.
  startsAt: string
  onBack: () => void
  onNext: () => void
}

// Stage 2 of creating an event. It opens on a choice of how to fill the ballot: type the candidates in, import a spreadsheet, or
// let aspirants register through a link. Whatever is set up is kept if the person goes back to choose another way as well.
export default function CandidateStage({ lines, setLines, categories, person, people, registration, setRegistration, startsAt, onBack, onNext }: Props) {
  const [view, setView] = useState<View>('choose')
  const [importing, setImporting] = useState(false)
  const [imported, setImported] = useState(0)
  const lib = useLibrary(categories)

  const filled = lines.filter((l) => l.name.trim() && l.category.trim()).length
  const ready = filled > 0 || registration !== null

  if (view === 'manual') {
    return (
      <CandidateLines
        lines={lines}
        setLines={setLines}
        categories={categories}
        person={person}
        people={people}
        allowEmpty={registration !== null}
        onBack={() => setView('choose')}
        onNext={onNext}
        notice={
          imported > 0 ? (
            <div role="status" className="rounded-xl bg-brand-tint px-4 py-3.5 text-[15px] font-medium text-[#0b5a43]">
              {imported} {imported === 1 ? person : people} imported from your spreadsheet. Check the list below, make any changes, then continue.
            </div>
          ) : null
        }
      />
    )
  }

  if (view === 'link') {
    return <LinkSetup initial={registration} options={lib.leaves} startsAt={startsAt} onBack={() => setView('choose')} onSave={(r) => { setRegistration(r); onNext() }} />
  }

  const cards: { key: string; icon: ReactNode; title: string; body: string; hint: string; tint: string; badge?: string; action: () => void }[] = [
    {
      key: 'manual',
      icon: <Pencil size={26} strokeWidth={1.8} aria-hidden="true" />,
      title: 'Enter manually',
      body: `Type each ${person} and their category, one line at a time. Add a photo if you have one.`,
      hint: 'Best for a short list.',
      tint: 'bg-brand-tint',
      badge: filled > 0 ? `${filled} added` : undefined,
      action: () => {
        setImported(0)
        setView('manual')
      },
    },
    {
      key: 'import',
      icon: <FileSpreadsheet size={26} strokeWidth={1.8} aria-hidden="true" />,
      title: 'Import a spreadsheet',
      body: 'Upload an Excel or CSV file. We create the categories and candidates and put everyone in place.',
      hint: 'Best for a long list.',
      tint: 'bg-[#f6e2b8]',
      action: () => setImporting(true),
    },
    {
      key: 'link',
      icon: <Link2 size={26} strokeWidth={1.8} aria-hidden="true" />,
      title: 'Registration link',
      body: 'Aspirants apply themselves through one link. You or your commission approve each one.',
      hint: 'Best when you do not have the names yet.',
      tint: 'bg-[#dce3f2]',
      badge: registration ? 'Set up' : undefined,
      action: () => setView('link'),
    },
  ]

  return (
    <>
      <Card className="space-y-5">
        <div>
          <h2 className="font-display text-2xl font-bold">How would you like to add your {people}?</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">Pick one to start. You can add more {people} later from the event page, whichever way you choose now.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {cards.map((c) => (
            <button key={c.key} type="button" onClick={c.action} className="group relative flex flex-col items-start gap-3 rounded-2xl border border-line bg-white p-6 text-left hover:border-brand hover:shadow-lg focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:outline-none">
              {c.badge && (
                <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-white">
                  <Check size={12} strokeWidth={3} aria-hidden="true" />
                  {c.badge}
                </span>
              )}
              <span className={`flex h-[52px] w-[52px] items-center justify-center rounded-[14px] text-brand ${c.tint}`}>{c.icon}</span>
              <span className="font-display text-[22px] font-bold">{c.title}</span>
              <span className="text-[15px] leading-relaxed text-muted">{c.body}</span>
              <span className="mt-auto pt-1.5 text-[13px] text-muted">{c.hint}</span>
              <span className="text-[15px] font-semibold text-brand">{c.badge ? 'Edit' : 'Choose'} →</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-[#eef2f0] pt-4">
          <p className="min-w-[240px] flex-1 text-sm leading-relaxed text-muted">
            {ready ? `${filled > 0 ? `${filled} ${filled === 1 ? person : person === 'candidate' ? 'candidates' : people} ready` : ''}${filled > 0 && registration ? ' · ' : ''}${registration ? 'registration link set up' : ''}` : 'Choose a way to add your candidates to continue.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={onBack} className="min-h-12">
              Back
            </Button>
            <Button onClick={onNext} disabled={!ready} className="min-h-12 px-6">
              Continue to rules
            </Button>
          </div>
        </div>
      </Card>

      {importing && (
        <ImportCandidates
          categories={categories}
          onClose={() => setImporting(false)}
          onImported={() => undefined}
          onRows={(rows) => {
            // Imported rows join the list; a blank starter line is replaced rather than left in front of them.
            const kept = lines.filter((l) => l.name.trim() || l.category.trim())
            setLines([...kept, ...rows.map((r) => newLine({ name: r.name, category: r.subCategory || r.category, parent: r.subCategory ? r.category : undefined }))])
            setImported(rows.length)
            setImporting(false)
            setView('manual')
            toast.success(`${rows.length} ${rows.length === 1 ? person : people} added to the list`)
          }}
        />
      )}
    </>
  )
}

// The registration link's settings: which categories aspirants can apply for, the fee and an optional deadline. The link
// itself is created when the event is saved at the end of the stages.
function LinkSetup({ initial, options, startsAt, onBack, onSave }: { initial: RegistrationDraft | null; options: { name: string; parent?: string }[]; startsAt: string; onBack: () => void; onSave: (r: RegistrationDraft) => void }) {
  const [categories, setCategories] = useState(initial?.categories ?? [])
  const [feeGhs, setFeeGhs] = useState(initial?.feeGhs ?? 0)
  const [closesAt, setClosesAt] = useState(initial?.closesAt ?? '')
  const open = useMemo(() => options, [options])

  const save = () => {
    if (categories.length === 0) return toast.error('Pick at least one category', 'Aspirants choose from these when they apply.')
    if (closesAt && startsAt && new Date(closesAt) >= new Date(startsAt)) return toast.error('The deadline must be before voting opens')
    onSave({ categories, feeGhs, closesAt })
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Card className="space-y-6">
        <div>
          <h2 className="font-display text-[22px] font-bold">Let aspirants register themselves</h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">Set it up now. We create the link as soon as you finish setting up the event. Applications then wait for you or your commission to approve.</p>
        </div>
        <CategoryMultiSelect label="Categories aspirants can apply for" hint="Choose from your library or add a new one. Aspirants pick from these on the form." options={open} value={categories} onChange={setCategories} />
        <RegistrationFee value={feeGhs} onChange={setFeeGhs} />
        <div className="max-w-md">
          <DateTimeField label="Registration closes (optional)" value={closesAt} onChange={setClosesAt} minDate={todayISO()} />
          <p className="mt-1.5 text-[13px] text-muted">It always closes when voting opens.</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-[#eef2f0] pt-4">
          <p className="min-w-[240px] flex-1 text-sm leading-relaxed text-muted">You will find the link, QR code and applications on the event page once setup finishes.</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={onBack} className="min-h-12">
              Back
            </Button>
            <Button onClick={save} disabled={categories.length === 0} className="min-h-12 px-6">
              Save and continue to rules
            </Button>
          </div>
        </div>
      </Card>
      <aside className="space-y-4">
        <Card className="p-5">
          <div className="text-[15px] font-semibold">How it works</div>
          <ol className="mt-3 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-muted">
            <li>You finish setup and we create the link.</li>
            <li>Aspirants apply and confirm their phone with an SMS code.</li>
            <li>You or your commission approve or reject each one, and they are texted.</li>
            <li>Approved candidates join the ballot with a voting code.</li>
          </ol>
        </Card>
        <Card className="p-5">
          <div className="text-[15px] font-semibold">Want some candidates already?</div>
          <p className="mt-2 text-sm leading-relaxed text-muted">You can still add candidates yourself later from the event page, alongside the ones who apply.</p>
        </Card>
      </aside>
    </div>
  )
}
