import { useEffect, useMemo, useRef, useState } from 'react'
import { api, errorMessage, type Category, type Election } from '../lib/api'
import { uploadToCloudinary } from '../lib/upload'
import { fromLocalInput } from '../lib/format'
import { eventType } from '../lib/eventType'
import { registrationLink, type RegistrationDraft } from '../lib/registration'
import { toast } from '../store/toast'
import { useApplications } from '../store/applications'
import { Button, Card, PageHeader } from '../components/ui'
import ElectionForm, { type Draft } from './ElectionForm'
import EventStages from '../components/EventStages'
import CandidateStage from '../components/CandidateStage'
import { newLine, toRow, useLibrary, type Line } from '../components/CandidateLines'
import { RulesFields, type Limit, type Per } from '../components/VotingRules'
import CreatingEventModal from '../components/CreatingEventModal'
import ApplicationsEnabledModal from '../components/ApplicationsEnabledModal'
import type { ImportResult } from '../components/ImportCandidates'

// The three stages of creating an event: the basics, the candidates and their categories, then the voting rules. Nothing is
// saved until the last one, so going back and forth never leaves a half-made event behind.
export default function EventWizard() {
  const [stage, setStage] = useState<1 | 2 | 3>(1)
  const [draft, setDraft] = useState<Draft | undefined>()
  const [lines, setLines] = useState<Line[]>(() => [newLine()])
  const [registration, setRegistration] = useState<RegistrationDraft | null>(null)
  const [limit, setLimit] = useState<Limit>('once')
  const [per, setPer] = useState<Per>('many')
  const [categories, setCategories] = useState<Category[]>([])
  const lib = useLibrary(categories)
  const refreshMenu = useApplications((s) => s.load)

  // The saving window.
  const [saving, setSaving] = useState(false)
  const [step, setStep] = useState(0)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // What is already saved, so "Try again" carries on instead of starting over.
  const progress = useRef<{
    cover?: { coverImageUrl: string; coverImagePublicId: string }
    id?: string
    eventCode?: string
    registrationMade?: boolean
    photos: Map<number, { imageUrl: string; imagePublicId: string }>
    imported?: ImportResult
  }>({ photos: new Map() })

  useEffect(() => {
    api
      .get<Category[]>('/categories')
      .then((r) => setCategories(r.data))
      .catch(() => {
        /* the list then simply treats every category as new until the server checks */
      })
  }, [])

  // Free the pictures held for the draft when the page is left.
  const held = useRef({ draft, lines })
  held.current = { draft, lines }
  useEffect(
    () => () => {
      const { draft: d, lines: ls } = held.current
      if (d?.cover) URL.revokeObjectURL(d.cover.preview)
      ls.forEach((l) => l.photo && URL.revokeObjectURL(l.photo.preview))
    },
    [],
  )

  const used = useMemo(() => lines.filter((l) => l.name.trim() && l.category.trim()), [lines])
  // Only the work this event actually needs is listed, so the window never claims something that is not happening.
  const STEPS = useMemo(
    () => [
      ...(draft?.cover ? ['Uploading your cover image'] : []),
      'Creating the event and applying your voting rules',
      ...(registration ? ['Creating your candidate registration link'] : []),
      ...(used.some((l) => l.photo) ? ['Uploading candidate photos'] : []),
      ...(used.length ? ['Saving categories and candidates'] : []),
      'Getting your event page ready',
    ],
    [draft?.cover, registration, used],
  )

  if (stage === 1) {
    return (
      <ElectionForm
        draft={draft}
        onNext={(d) => {
          setDraft(d)
          setStage(2)
          window.scrollTo(0, 0)
        }}
      />
    )
  }

  const t = eventType(draft!.type)
  const noun = t.label.toLowerCase()
  const go = (s: 1 | 2 | 3) => {
    setStage(s)
    window.scrollTo(0, 0)
  }

  const save = async () => {
    const d = draft!
    const p = progress.current
    const at = (label: string) => STEPS.indexOf(label)
    setSaving(true)
    setDone(false)
    setError(null)
    try {
      if (d.cover && !p.cover) {
        setStep(at('Uploading your cover image'))
        const up = await uploadToCloudinary(d.cover.blob, 'elections')
        p.cover = { coverImageUrl: up.imageUrl, coverImagePublicId: up.imagePublicId }
      }

      setStep(at('Creating the event and applying your voting rules'))
      if (!p.id) {
        const { data } = await api.post<Election & { registrationError?: string }>('/elections', {
          ...p.cover,
          name: d.name,
          type: d.type,
          description: d.description || undefined,
          startsAt: fromLocalInput(d.startsAt),
          endsAt: fromLocalInput(d.endsAt),
          pricePerVote: Number(d.price),
          voterLimit: limit,
          votesPerPayment: per,
          registration: registration
            ? { categories: registration.categories, feeGhs: registration.feeGhs, closesAt: registration.closesAt ? fromLocalInput(registration.closesAt) : null }
            : undefined,
        })
        p.id = data.id
        p.eventCode = data.eventCode
        p.registrationMade = data.registration?.enabled === true
        if (data.registrationError) toast.error('The registration link could not be created', `${data.registrationError} You can set it up from the event page.`)
      }

      if (registration) setStep(at('Creating your candidate registration link'))

      const people = lines.filter((l) => l.name.trim() && l.category.trim())
      if (people.some((l) => l.photo)) {
        setStep(at('Uploading candidate photos'))
        for (const l of people) {
          if (l.photo && !p.photos.has(l.id)) p.photos.set(l.id, await uploadToCloudinary(l.photo.blob))
        }
      }

      if (people.length && !p.imported) {
        setStep(at('Saving categories and candidates'))
        const { data } = await api.post<ImportResult>(`/elections/${p.id}/import`, {
          rows: people.map((l) => ({ ...toRow(l, lib), name: l.name.trim(), ...p.photos.get(l.id) })),
        })
        p.imported = data
      }

      setStep(at('Getting your event page ready'))
      await refreshMenu()
      await new Promise((r) => setTimeout(r, 500))
      setDone(true)
      const skipped = p.imported?.skipped ?? []
      if (skipped.length) toast.error(`${skipped.length} line${skipped.length === 1 ? '' : 's'} not added`, skipped.slice(0, 2).map((s) => `${s.name}: ${s.reason}`).join(' '))
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  const registrationReady = done && progress.current.registrationMade && progress.current.eventCode

  return (
    <>
      <PageHeader
        back={{ to: '/elections', label: 'Back to events' }}
        title={`New ${noun}`}
        subtitle={stage === 2 ? `Stage 2 of 3. Add the ${t.people} and the ${t.group} each one stands in.` : 'Stage 3 of 3. Choose how people may vote.'}
      />
      <div className="space-y-6">
        <EventStages current={stage} done={stage === 3 ? [1, 2] : [1]} />

        {stage === 2 && (
          <CandidateStage
            lines={lines}
            setLines={setLines}
            categories={categories}
            person={t.person}
            people={t.people}
            registration={registration}
            setRegistration={setRegistration}
            startsAt={draft!.startsAt}
            onBack={() => go(1)}
            onNext={() => go(3)}
          />
        )}

        {stage === 3 && (
          <Card className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold">Voting rules</h2>
              <p className="mt-1 text-sm text-muted">Choose how often one person may vote, and how many votes they can buy. You can change this until voting opens.</p>
            </div>
            <RulesFields limit={limit} per={per} onLimit={setLimit} onPer={setPer} />
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="secondary" onClick={() => go(2)} className="min-h-12">
                Back
              </Button>
              <Button onClick={save} disabled={saving && !error} className="min-h-12 px-6">
                Confirm rules and finish
              </Button>
            </div>
          </Card>
        )}
      </div>

      {saving && !registrationReady && (
        <CreatingEventModal
          name={draft!.name}
          steps={STEPS}
          current={Math.max(0, step)}
          done={done}
          error={error}
          openTo={`/elections/${progress.current.id ?? ''}`}
          onRetry={() => void save()}
          onClose={() => setSaving(false)}
        />
      )}

      {/* The event and its registration link are ready: say that the Applications menu is now switched on. */}
      {registrationReady && <ApplicationsEnabledModal eventName={draft!.name} link={registrationLink(progress.current.eventCode!)} eventPath={`/elections/${progress.current.id}`} onClose={() => setSaving(false)} />}
    </>
  )
}
