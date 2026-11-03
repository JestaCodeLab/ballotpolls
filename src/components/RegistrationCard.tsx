import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Copy, UserPlus } from 'lucide-react'
import { api, type ApplicationList, type Election } from '../lib/api'
import { registrationLink } from '../lib/registration'
import { formatDateTime, fromLocalInput } from '../lib/format'
import { todayISO } from '../lib/datetime'
import { toast } from '../store/toast'
import { useApplications } from '../store/applications'
import { Button, Card, LinkButton } from './ui'
import DateTimeField from './DateTimeField'
import RegistrationFee from './RegistrationFee'
import ApplicationsEnabledModal from './ApplicationsEnabledModal'

interface Props {
  election: Election
  // Whether the event has categories yet: aspirants choose from them, so the link needs at least one.
  hasCategories: boolean
  onSaved: (e: Election) => void
}

// Candidate registration on the event page: set the fee and the optional deadline, create the link, then share it and keep
// an eye on how many applied. The link can only be made once the event exists and has categories, and only before voting opens.
export default function RegistrationCard({ election, hasCategories, onSaved }: Props) {
  const reg = election.registration
  const [fee, setFee] = useState(0)
  const [closesAt, setClosesAt] = useState('')
  const [busy, setBusy] = useState(false)
  const [announce, setAnnounce] = useState(false)
  const [counts, setCounts] = useState<ApplicationList['counts'] | null>(null)
  const [qr, setQr] = useState('')
  const refreshMenu = useApplications((s) => s.load)
  const upcoming = election.status === 'upcoming'
  const enabled = reg?.enabled === true
  const link = registrationLink(election.eventCode)

  useEffect(() => {
    if (!enabled) return
    api
      .get<ApplicationList>('/applications', { params: { electionId: election.id, pageSize: 1 } })
      .then((r) => setCounts(r.data.counts))
      .catch(() => setCounts(null))
    QRCode.toDataURL(link, { margin: 1, width: 320, color: { dark: '#10201B', light: '#FFFFFF' } }).then(setQr, () => setQr(''))
  }, [enabled, election.id, link])

  const generate = async () => {
    setBusy(true)
    try {
      const { data } = await api.put<Election>(`/elections/${election.id}/registration`, { feeGhs: fee, closesAt: closesAt ? fromLocalInput(closesAt) : null })
      onSaved(data)
      await refreshMenu()
      setAnnounce(true)
    } catch (err) {
      toast.fromError(err)
    } finally {
      setBusy(false)
    }
  }

  const patch = async (body: { open?: boolean }) => {
    setBusy(true)
    try {
      const { data } = await api.patch<Election>(`/elections/${election.id}/registration`, body)
      onSaved(data)
      toast.success(body.open ? 'Registration reopened' : 'Registration closed')
    } catch (err) {
      toast.fromError(err)
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Link copied')
    } catch {
      toast.error('Could not copy', 'Select the link and copy it yourself.')
    }
  }

  // Voting has started and there never was a link: nothing to set up any more.
  if (!enabled && !upcoming) return null

  return (
    <Card id="registration" className="space-y-5">
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
          <UserPlus size={22} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-xl font-bold">Candidate registration</h2>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">Let aspirants submit their own details through one link. You or your electoral commission approve each one before they appear on the ballot.</p>
        </div>
      </div>

      {!enabled ? (
        <>
          <ul className="space-y-2 rounded-xl border border-[#e1ece6] bg-[#f4f9f6] px-4 py-3.5 text-sm">
            <li className="flex items-center gap-2.5">
              <Tick on />
              Event created
            </li>
            <li className="flex items-center gap-2.5">
              <Tick on={hasCategories} />
              {hasCategories ? 'Categories ready for aspirants to choose from' : 'Add categories to this event first, so aspirants have something to choose from'}
            </li>
          </ul>
          <RegistrationFee value={fee} onChange={setFee} />
          <div className="max-w-md">
            <DateTimeField label="Registration closes (optional)" value={closesAt} onChange={setClosesAt} minDate={todayISO()} />
            <p className="mt-1.5 text-[13px] text-muted">It always closes when voting opens on {formatDateTime(election.startsAt)}.</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3.5 border-t border-[#eef2f0] pt-4">
            <p className="min-w-[240px] flex-1 text-[13px] leading-relaxed text-muted">The fee is fixed once the link is created, so everyone pays the same.</p>
            <Button onClick={generate} disabled={busy || !hasCategories} className="min-h-12 px-6">
              {busy ? 'Creating…' : 'Generate registration link'}
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-start gap-6">
            <div className="min-w-[280px] flex-1 space-y-3.5">
              <div>
                <div className="mb-1.5 text-sm font-semibold">Registration link</div>
                <div className="flex flex-wrap gap-2">
                  <input readOnly aria-label="Registration link" value={link} onFocus={(e) => e.currentTarget.select()} className="min-h-11 min-w-0 flex-1 rounded-[10px] border border-field bg-ground px-3 text-sm font-semibold" />
                  <Button variant="secondary" onClick={copy} className="min-h-11 gap-2">
                    <Copy size={16} strokeWidth={1.8} aria-hidden="true" />
                    Copy link
                  </Button>
                </div>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-[18px] gap-y-2.5 border-t border-[#eef2f0] pt-3.5 text-sm">
                <dt className="text-muted">Status</dt>
                <dd className="text-right">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${reg.open ? 'bg-brand-tint text-[#0b5a43]' : 'bg-[#e6ede9] text-[#5b6b65]'}`}>{reg.open ? 'OPEN' : 'CLOSED'}</span>
                </dd>
                <dt className="text-muted">Application fee</dt>
                <dd className="text-right font-semibold">{reg.feePerApplication > 0 ? `GHS ${reg.feePerApplication.toFixed(2)}` : 'Free'}</dd>
                <dt className="text-muted">Closes</dt>
                <dd className="text-right font-semibold">{formatDateTime(reg.closesAt && new Date(reg.closesAt) < new Date(election.startsAt) ? reg.closesAt : election.startsAt)}</dd>
              </dl>
            </div>
            {qr && (
              <div className="mx-auto shrink-0 rounded-[14px] border border-line p-3">
                <img src={qr} alt="QR code for the registration link" width={176} height={176} />
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3.5 rounded-xl border border-[#e1ece6] bg-[#f4f9f6] p-4">
            <div className="min-w-[220px] flex-1">
              <div className="text-base font-semibold">
                {counts ? `${counts.pending + counts.approved + counts.rejected} application${counts.pending + counts.approved + counts.rejected === 1 ? '' : 's'} so far` : 'Applications'}
              </div>
              {counts && (
                <div className="mt-0.5 text-sm text-muted">
                  {counts.pending} waiting for approval · {counts.approved} approved · {counts.rejected} rejected
                </div>
              )}
            </div>
            <LinkButton to="/applications" className="min-h-11">
              Review applications
            </LinkButton>
          </div>
          {upcoming && (
            <div className="flex flex-wrap gap-2.5">
              <Button variant="secondary" disabled={busy} onClick={() => patch({ open: !reg.open })}>
                {reg.open ? 'Close registration' : 'Reopen registration'}
              </Button>
            </div>
          )}
          {!upcoming && <p className="text-sm text-muted">Registration closed when voting opened.</p>}
        </>
      )}

      {announce && <ApplicationsEnabledModal eventName={election.name} link={link} eventPath={`/elections/${election.id}`} onClose={() => setAnnounce(false)} />}
    </Card>
  )
}

function Tick({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full ${on ? 'bg-brand text-white' : 'border-2 border-field'}`}>
      {on && (
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7" />
        </svg>
      )}
    </span>
  )
}

