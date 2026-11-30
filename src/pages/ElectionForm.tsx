import { useEffect, useState, type FormEvent } from 'react'
import ImagePicker from '../components/ImagePicker'
import ElectionCover from '../components/ElectionCover'
import { uploadToCloudinary } from '../lib/upload'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, errorMessage, type Election, type EventType } from '../lib/api'
import TypePicker from '../components/TypePicker'
import { eventType } from '../lib/eventType'
import { Banner, Button, Card, Input, LinkButton, PageHeader, Textarea } from '../components/ui'
import { formatDateTime, fromLocalInput, ghs, toLocalInput } from '../lib/format'
import { FormPageSkeleton } from '../components/Loading'
import { toast } from '../store/toast'
import { useAuth } from '../store/auth'
import DateTimeField from '../components/DateTimeField'
import { todayISO } from '../lib/datetime'
import { firstProblem } from '../lib/validate'
import EventStages from '../components/EventStages'

// The lowest price a vote can have.
const MIN_PRICE = 1
const PRESETS = [1, 2, 5, 10]

const SMALL_WORDS = new Set(['a', 'an', 'and', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to'])
// A name typed in ALL CAPS becomes "Capitalised Like This"; a name with lower-case letters is left alone.
const fixAllCaps = (s: string) => {
  const t = s.trim().replace(/\s+/g, ' ')
  if (!/[A-Z]/.test(t) || t !== t.toUpperCase()) return s
  return t
    .toLowerCase()
    .split(' ')
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w) ? w : w.replace(/(^|[-(/'’])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())))
    .join(' ')
}

// What the first stage collects. While an event is being set up, the creation stages hold this until the last one saves it all.
export interface Draft {
  type: EventType
  name: string
  description: string
  startsAt: string
  endsAt: string
  price: string
  cover: { blob: Blob; preview: string } | null
}

// Edits an existing event, or, given onNext, is the first of the three creation stages: it checks the basics and hands them on
// without saving anything yet.
export default function ElectionForm({ draft, onNext }: { draft?: Draft; onNext?: (d: Draft) => void } = {}) {
  const { id } = useParams()
  const editing = Boolean(id)
  const navigate = useNavigate()
  const limited = useAuth((s) => s.user?.electionAccess === 'selected')
  const [params] = useSearchParams()
  // The first-login screen and the Events menu open this page with ?type=award or ?type=election.
  const [type, setType] = useState<EventType>(draft?.type ?? (params.get('type') === 'award' ? 'award' : 'election'))
  const [name, setName] = useState(draft?.name ?? '')
  const [description, setDescription] = useState(draft?.description ?? '')
  const [startsAt, setStartsAt] = useState(draft?.startsAt ?? '')
  const [endsAt, setEndsAt] = useState(draft?.endsAt ?? '')
  const [price, setPrice] = useState(draft?.price ?? '1.00')
  // The price already saved, so an older event priced below the minimum can still be edited without touching it.
  const [savedPrice, setSavedPrice] = useState<number | null>(null)
  const [status, setStatus] = useState<Election['status']>('upcoming')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // The cover already saved on the election, and a newly chosen one (cropped, not uploaded until Save).
  const [cover, setCover] = useState<{ url?: string; publicId?: string }>({})
  const [newCover, setNewCover] = useState<{ blob: Blob; preview: string } | null>(draft?.cover ?? null)
  const [ready, setReady] = useState(!editing)

  useEffect(() => {
    if (!id) return
    api
      .get<Election>(`/elections/${id}`)
      .then(({ data: e }) => {
        setName(e.name)
        setType(e.type ?? 'election')
        setDescription(e.description ?? '')
        setStartsAt(toLocalInput(e.startsAt))
        setEndsAt(toLocalInput(e.endsAt))
        setPrice(e.pricePerVote.toFixed(2))
        setSavedPrice(e.pricePerVote)
        setStatus(e.status)
        setCover({ url: e.coverImageUrl, publicId: e.coverImagePublicId })
        setReady(true)
      })
      .catch((err) => { setError(errorMessage(err)); toast.fromError(err) })
  }, [id])

  // While setting up, the picture lives on in the draft when this stage is left, so the creation stages free it themselves.
  useEffect(() => () => {
    if (newCover && !onNext) URL.revokeObjectURL(newCover.preview)
  }, [newCover, onNext])

  const t = eventType(type)
  const noun = t.label.toLowerCase()
  const live = status === 'live'
  const closed = status === 'closed'
  const priceNum = Number(price)

  const windowNote = (() => {
    if (!startsAt || !endsAt) return null
    const ms = new Date(endsAt).getTime() - new Date(startsAt).getTime()
    if (ms <= 0) return null
    const days = Math.floor(ms / 86_400_000)
    const hours = Math.floor((ms % 86_400_000) / 3_600_000)
    return `Voting runs for ${days ? `${days} day${days > 1 ? 's' : ''} ` : ''}${hours ? `${hours} hour${hours > 1 ? 's' : ''}` : days ? '' : 'under an hour'}. It closes by itself at the end time.`
  })()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const problem = firstProblem([
      [name.trim().length < 2, `Enter ${type === 'award' ? 'an award' : 'an election'} name`],
      [!startsAt, 'Choose when voting opens'],
      [!endsAt, 'Choose when voting closes'],
      [price.trim() === '' || Number.isNaN(priceNum), 'Enter a price per vote'],
      [priceNum < MIN_PRICE && priceNum !== savedPrice, `The price per vote must be at least ${ghs(MIN_PRICE)}`],
      [!newCover && !cover.url, `Add a cover image for the ${noun}`],
    ])
    if (problem) return toast.error(problem)
    if (new Date(endsAt) <= new Date(startsAt)) return toast.error('Voting must close after it opens')
    if (onNext) return onNext({ type, name, description, startsAt, endsAt, price, cover: newCover })
    setBusy(true)
    try {
      // Upload a newly chosen cover first; otherwise keep the one already saved.
      let image = { coverImageUrl: cover.url, coverImagePublicId: cover.publicId }
      if (newCover) {
        const up = await uploadToCloudinary(newCover.blob, 'elections')
        image = { coverImageUrl: up.imageUrl, coverImagePublicId: up.imagePublicId }
      }
      const payload = {
        ...image,
        name,
        type,
        description: description || undefined,
        startsAt: fromLocalInput(startsAt),
        endsAt: fromLocalInput(endsAt),
        pricePerVote: priceNum,
      }
      if (editing) {
        await api.put(`/elections/${id}`, payload)
        toast.success('Changes saved')
        navigate(`/elections/${id}`)
      } else {
        const { data } = await api.post<Election>('/elections', payload)
        toast.success(`${t.label} created`, `Next: add its categories and ${t.people}, then set the voting rules.`)
        // The election page opens its setup window when it sees this.
        navigate(`/elections/${data.id}?setup=1`)
      }
    } catch (err) {
      toast.fromError(err)
    } finally {
      setBusy(false)
    }
  }

  if (limited && !editing) return <Navigate to="/elections" replace />

  if (!ready) return error ? <p className="text-muted">{error}</p> : <FormPageSkeleton />

  return (
    <>
      <PageHeader
        back={{ to: editing ? `/elections/${id}` : '/elections', label: editing ? `Back to ${noun}` : 'Back to events' }}
        title={editing ? `Edit ${noun}` : `New ${noun}`}
        subtitle={editing ? undefined : `Stage 1 of 3. Set the basics now. You will add ${t.people} to ${t.groups} next, then choose the voting rules.`}
      />
      {!editing && <EventStages current={1} />}
      {closed && <Banner>This {noun} has closed and can no longer be edited.</Banner>}

      <form noValidate onSubmit={submit} className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-[320px] flex-[2] flex-col gap-5">
          <Card className="space-y-4">
            <h2 className="font-display text-xl font-bold">What are you creating?</h2>
            <TypePicker value={type} onChange={setType} disabled={status !== 'upcoming'} />
            <p className="text-[13px] leading-relaxed text-muted">
              {status === 'upcoming' ? 'The type sets the wording across your dashboard and public pages. You can switch it until voting opens.' : 'The type is locked once voting has started.'}
            </p>
          </Card>

          <Card className="space-y-4">
            <h2 className="font-display text-xl font-bold">Basics</h2>
            <Input label={`${t.label} name`} value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setName(fixAllCaps(name))} aria-required="true" maxLength={120} disabled={closed} />
            <Textarea label="Description" hint="(optional)" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} disabled={closed} />
          </Card>

          <Card className="space-y-4">
            <div>
              <h2 className="font-display text-xl font-bold">Cover image</h2>
              <p className="mt-1 text-sm text-muted">Shown on your dashboard and on the public event pages. Required.</p>
            </div>
            <ImagePicker
              src={newCover?.preview ?? cover.url}
              alt={name ? `Cover image for ${name}` : `${t.label} cover image`}
              aspect={80 / 27}
              output={{ width: 1600, height: 540 }}
              cropTitle="Crop cover image"
              shapeHint="Wide banner, cropped before upload"
              disabled={closed}
              onCropped={(blob) => setNewCover({ blob, preview: URL.createObjectURL(blob) })}
            />
          </Card>

          <Card className="space-y-4">
            <h2 className="font-display text-xl font-bold">Voting window</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              <DateTimeField label="Voting opens" value={startsAt} onChange={setStartsAt} minDate={editing ? undefined : todayISO()} disabled={live || closed} />
              <DateTimeField label="Voting closes" value={endsAt} onChange={setEndsAt} minDate={startsAt ? startsAt.slice(0, 10) : editing ? undefined : todayISO()} disabled={closed} />
            </div>
            {live && <p className="text-sm text-muted">Voting has started, so only the closing time can move, and only later.</p>}
            {windowNote && <div className="rounded-[10px] bg-brand-tint px-3.5 py-3 text-sm leading-relaxed text-[#0b5a43]">{windowNote} Payments that started before then still count.</div>}
          </Card>

          <Card className="space-y-4">
            <h2 className="font-display text-xl font-bold">Price per vote</h2>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={live || closed}
                  aria-pressed={priceNum === p}
                  onClick={() => setPrice(p.toFixed(2))}
                  className={`min-h-11 rounded-[10px] border-2 px-[18px] text-sm font-semibold disabled:opacity-50 ${priceNum === p ? 'border-brand bg-brand-tint text-[#0b5a43]' : 'border-field bg-white'}`}
                >
                  {ghs(p)}
                </button>
              ))}
            </div>
            <div className="max-w-60">
              <Input label="Amount in GHS" type="number" min={MIN_PRICE} step="0.10" value={price} onChange={(e) => setPrice(e.target.value)} aria-required="true" disabled={live || closed} />
            </div>
            <p className="text-[13px] leading-relaxed text-muted">The lowest price is {ghs(MIN_PRICE)} per vote. The price is locked once voting opens. Each paid vote counts for one {t.person} in one {t.group}.</p>
          </Card>
        </div>

        <aside className="flex min-w-[280px] flex-1 flex-col gap-4">
          <div className="rounded-[14px] bg-ink p-6 text-[#e8efeb]">
            <ElectionCover src={newCover?.preview ?? cover.url} name={name || `this ${noun}`} className="mb-5 aspect-video w-full rounded-lg" />
            <div className="flex items-center gap-2 text-[13px] text-[#a9bbb3]">
              <t.Icon size={14} strokeWidth={2} aria-hidden="true" />
              {t.label} summary
            </div>
            <div className="mt-1.5 font-display text-2xl font-bold">{name || `Untitled ${noun}`}</div>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
              <dt className="text-[#a9bbb3]">Opens</dt>
              <dd className="text-right">{startsAt ? formatDateTime(fromLocalInput(startsAt)) : '–'}</dd>
              <dt className="text-[#a9bbb3]">Closes</dt>
              <dd className="text-right">{endsAt ? formatDateTime(fromLocalInput(endsAt)) : '–'}</dd>
              <dt className="text-[#a9bbb3]">Price</dt>
              <dd className="text-right">{price !== '' ? `${ghs(priceNum)} per vote` : '–'}</dd>
              <dt className="text-[#a9bbb3]">Event code</dt>
              <dd className="text-right">
                <span className="rounded-md bg-accent px-2 py-0.5 font-bold text-ink">{editing ? 'Unchanged' : 'Made on save'}</span>
              </dd>
            </dl>
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            <LinkButton to={editing ? `/elections/${id}` : '/elections'} variant="secondary" className="min-h-12">
              Cancel
            </LinkButton>
            <Button type="submit" disabled={busy || closed} className="min-h-12 px-7">
              {busy ? 'Saving…' : editing ? 'Save changes' : 'Continue'}
            </Button>
          </div>
        </aside>
      </form>
    </>
  )
}
