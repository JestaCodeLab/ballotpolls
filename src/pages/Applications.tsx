import { Fragment, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronDown, Search } from 'lucide-react'
import { isAxiosError } from 'axios'
import { api, errorMessage, type ApplicationList, type ApplicationRow, type ApplicationStatus, type NameMatch } from '../lib/api'
import { Avatar, Button, EmptyState, PageHeader, Select, Textarea } from '../components/ui'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import { TableViewSkeleton } from '../components/Loading'
import { formatPhone } from '../lib/phone'
import { formatDateTime, ghs, timeAgo } from '../lib/format'
import { toast } from '../store/toast'
import { useApplications } from '../store/applications'

const TABS: { key: ApplicationStatus; label: string }[] = [
  { key: 'pending', label: 'Waiting' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
]

const CHIP: Record<ApplicationStatus, { label: string; cls: string }> = {
  pending: { label: 'WAITING', cls: 'bg-[#fff0c7] text-[#7a5200]' },
  approved: { label: 'APPROVED', cls: 'bg-brand-tint text-[#0b5a43]' },
  rejected: { label: 'REJECTED', cls: 'bg-red-50 text-danger' },
}

const QUICK_REASONS = ['Please apply with a clear photo.', 'You do not meet the requirements for this category.', 'Duplicate application.']

// Everyone who applied through a registration link, for the organiser and the electoral commission to approve or reject. Approving
// makes the applicant a candidate with a voting code; either way they are texted. Searching and paging happen on the server.
export default function Applications() {
  const [status, setStatus] = useState<ApplicationStatus>('pending')
  const [electionId, setElectionId] = useState('')
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [data, setData] = useState<ApplicationList | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [rejecting, setRejecting] = useState<ApplicationRow | null>(null)
  const [reason, setReason] = useState('')
  // An approval waiting for the reviewer to say whether the applicant is a candidate who already has their name.
  const [matching, setMatching] = useState<{ app: ApplicationRow; matches: NameMatch[] } | null>(null)
  const refreshMenu = useApplications((s) => s.load)

  // Wait a moment after typing before asking the server.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(q.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<ApplicationList>('/applications', { params: { status, electionId: electionId || undefined, q: search || undefined, page, pageSize } })
      setData(data)
    } catch (err) {
      toast.fromError(err)
      setData((d) => d ?? { items: [], total: 0, page: 1, pageSize, counts: { pending: 0, approved: 0, rejected: 0 }, elections: [] })
    }
  }, [status, electionId, search, page, pageSize])

  useEffect(() => {
    void load()
  }, [load])

  const afterDecision = async () => {
    await Promise.all([load(), refreshMenu()])
  }

  const approve = async (a: ApplicationRow, choice?: { existingCandidateId: string } | { newCandidate: true }) => {
    setBusy(a.id)
    try {
      const { data: r } = await api.post<{ votingCode?: number; smsSent: boolean }>(`/applications/${a.id}/approve`, choice)
      setMatching(null)
      toast.success(`${a.name} approved`, r.smsSent ? `Their voting code ${r.votingCode} was sent by SMS.` : `Voting code ${r.votingCode}. The SMS could not be sent, so tell them yourself.`)
      await afterDecision()
    } catch (err) {
      if (isAxiosError(err) && err.response?.data?.code === 'NAME_MATCH') setMatching({ app: a, matches: err.response.data.matches })
      else toast.fromError(err)
    } finally {
      setBusy(null)
    }
  }

  const reject = async () => {
    if (!rejecting) return
    setBusy(rejecting.id)
    try {
      const { data: r } = await api.post<{ smsSent: boolean }>(`/applications/${rejecting.id}/reject`, { reason: reason.trim() })
      toast.success(`${rejecting.name} rejected`, r.smsSent ? 'They were told by SMS.' : 'The SMS could not be sent.')
      setRejecting(null)
      setReason('')
      await afterDecision()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const elections = data?.elections ?? []
  const items = data?.items ?? []

  return (
    <>
      <PageHeader
        title="Applications"
        subtitle="Aspirants who applied through your registration link. Approve or reject each one."
        action={
          elections.length > 1 ? (
            <Select
              label="Event"
              hideLabel
              value={electionId}
              onChange={(v) => {
                setElectionId(v)
                setPage(1)
              }}
              options={[{ value: '', label: 'All events' }, ...elections.map((e) => ({ value: e.id, label: e.name }))]}
              className="w-64"
            />
          ) : undefined
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Application status" className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={status === t.key}
              onClick={() => {
                setStatus(t.key)
                setPage(1)
                setOpen(null)
              }}
              className={`min-h-11 rounded-full border px-[18px] text-sm font-semibold ${status === t.key ? 'border-ink bg-ink text-white' : 'border-field bg-white hover:bg-ground'}`}
            >
              {t.label}
              {data ? ` (${data.counts[t.key]})` : ''}
            </button>
          ))}
        </div>
        <label className="relative block w-full sm:w-80">
          <span className="sr-only">Search applications</span>
          <Search size={17} strokeWidth={1.8} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, category, phone or email"
            className="min-h-11 w-full rounded-[10px] border border-field bg-white pl-10 pr-3.5 text-[15px] outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </label>
      </div>

      {data === null ? (
        <TableViewSkeleton />
      ) : items.length === 0 ? (
        <EmptyState icon={Search} title={search ? 'No applications match your search' : status === 'pending' ? 'Nothing is waiting' : 'Nothing here yet'}>
          {search ? 'Check the spelling, or search by phone number or email.' : status === 'pending' ? 'New applications appear here as soon as aspirants confirm their phone number.' : 'Applications you have decided on show up here.'}
        </EmptyState>
      ) : (
        <section className="overflow-hidden rounded-[14px] border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] border-collapse text-sm">
              <caption className="sr-only">Candidate applications</caption>
              <thead>
                <tr className="bg-ground text-left text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="px-4 py-3 font-semibold">Applicant</th>
                  <th scope="col" className="px-2 py-3 font-semibold">Category</th>
                  <th scope="col" className="px-2 py-3 font-semibold">Phone</th>
                  <th scope="col" className="px-2 py-3 font-semibold">Email</th>
                  <th scope="col" className="whitespace-nowrap px-2 py-3 font-semibold">Applied</th>
                  <th scope="col" className="px-2 py-3 font-semibold">Fee</th>
                  <th scope="col" className="px-2 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              {items.map((a) => (
                <Fragment key={a.id}>
                  <tbody className="border-t border-[#eef2f0]">
                    <tr>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={a.name} src={a.imageUrl ?? undefined} size={38} />
                          <div className="min-w-0">
                            <strong className="block whitespace-nowrap text-[15px] font-semibold">{a.name}</strong>
                            {elections.length > 1 && <span className="block whitespace-nowrap text-xs text-muted">{a.election.name}</span>}
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3">
                        <span className="inline-block whitespace-nowrap rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-semibold text-[#0b5a43]">{a.category}</span>
                      </td>
                      <td className="whitespace-nowrap px-2 py-3">
                        {formatPhone(a.phone)} <Check size={13} strokeWidth={3} aria-label="Confirmed by SMS code" className="inline text-[#0b5a43]" />
                      </td>
                      <td className="px-2 py-3 text-muted">{a.email}</td>
                      <td className="whitespace-nowrap px-2 py-3 text-muted">{timeAgo(a.appliedAt)}</td>
                      <td className="whitespace-nowrap px-2 py-3">{a.fee > 0 ? ghs(a.fee) : 'Free'}</td>
                      <td className="px-2 py-3">
                        <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${CHIP[a.status].cls}`}>{CHIP[a.status].label}</span>
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex items-center justify-end gap-1.5">
                          {a.status === 'pending' && (
                            <>
                              <Button variant="secondary" disabled={busy === a.id} onClick={() => { setRejecting(a); setReason('') }} className="min-h-10 border-[#e5b8b4] px-3.5 text-[13px] text-danger">
                                Reject
                              </Button>
                              <Button disabled={busy === a.id} onClick={() => approve(a)} className="min-h-10 px-4 text-[13px]">
                                {busy === a.id ? 'Working…' : 'Approve'}
                              </Button>
                            </>
                          )}
                          <button type="button" aria-expanded={open === a.id} aria-label={`Details for ${a.name}`} onClick={() => setOpen(open === a.id ? null : a.id)} className="flex h-10 w-10 items-center justify-center rounded-[10px] text-muted hover:bg-ground">
                            <ChevronDown size={18} strokeWidth={2} aria-hidden="true" className={`transition-transform ${open === a.id ? 'rotate-180' : ''}`} />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {open === a.id && (
                      <tr className="bg-[#fbfcfb]">
                        <td colSpan={8} className="px-4 pb-4 pl-[66px] pt-3.5 text-sm leading-relaxed">
                          <div className="flex flex-wrap gap-x-8 gap-y-3">
                            <div className="min-w-[280px] flex-1">
                              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Bio</div>
                              <div className="mt-1">{a.bio || 'No bio given.'}</div>
                            </div>
                            <div className="min-w-[240px] flex-1">
                              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Decision</div>
                              <div className="mt-1">
                                {a.status === 'approved' && `Approved${a.decidedAt ? ` ${formatDateTime(a.decidedAt)}` : ''}. Added to ${a.category} with voting code ${a.votingCode}. SMS sent.`}
                                {a.status === 'rejected' && `Rejected${a.decidedAt ? ` ${formatDateTime(a.decidedAt)}` : ''}. Reason sent by SMS: ${a.rejectReason}`}
                                {a.status === 'pending' && 'Waiting for approval.'}
                              </div>
                              {a.reference && <div className="mt-1 text-xs text-muted">Reference {a.reference}</div>}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Fragment>
              ))}
            </table>
          </div>
          <div className="border-t border-[#eef2f0]">
            <Pagination
              page={data.page}
              pageSize={data.pageSize}
              total={data.total}
              onPage={setPage}
              onPageSize={(n) => {
                setPageSize(n)
                setPage(1)
              }}
              noun="applications"
              sizes={[5, 10, 25, 50]}
            />
          </div>
        </section>
      )}

      <section className="rounded-[14px] border border-line bg-white px-6 py-5">
        <div className="text-[15px] font-semibold">What the applicant is texted</div>
        <div className="mt-3 flex flex-wrap gap-4">
          <div className="min-w-[300px] flex-1">
            <div className="text-xs font-semibold text-[#0b5a43]">APPROVED</div>
            <div className="mt-1.5 rounded-2xl rounded-bl bg-brand-tint px-3.5 py-3 text-sm leading-relaxed">BallotPolls: Congratulations Efua! You are approved for Best New Act in Campus Talent Night. Your voting code is 4821. Share it with your supporters.</div>
          </div>
          <div className="min-w-[300px] flex-1">
            <div className="text-xs font-semibold text-danger">REJECTED</div>
            <div className="mt-1.5 rounded-2xl rounded-bl bg-red-50 px-3.5 py-3 text-sm leading-relaxed">BallotPolls: Sorry Efua, your application for Best New Act in Campus Talent Night was not approved. Reason: Please apply with a clear photo. Contact the organiser for help.</div>
          </div>
        </div>
        <p className="mt-3.5 text-[13px] leading-relaxed text-muted">
          When you approve, the aspirant joins the ballot in the category they chose, with their photo and bio on the public event page. <Link to="/elections" className="font-semibold text-brand hover:underline">Back to events</Link>
        </p>
      </section>

      {matching && (
        <Modal
          title="Is this the same person?"
          description={`A candidate named ${matching.app.name} already exists. The voting code will be texted to ${formatPhone(matching.app.phone)}, so check who applied before choosing.`}
          onClose={() => setMatching(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setMatching(null)}>
                Cancel
              </Button>
              <Button variant="secondary" disabled={busy === matching.app.id} onClick={() => approve(matching.app, { newCandidate: true })}>
                Different person, add as new
              </Button>
            </>
          }
        >
          <div className="space-y-4 pb-4 text-sm">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Applicant</div>
              <div className="mt-2 flex items-start gap-3">
                <Avatar name={matching.app.name} src={matching.app.imageUrl ?? undefined} size={48} />
                <div className="min-w-0">
                  <strong className="block text-[15px]">{matching.app.name}</strong>
                  <span className="block text-muted">
                    {formatPhone(matching.app.phone)} · {matching.app.email}
                  </span>
                  <span className="mt-1 block">{matching.app.bio || 'No bio given.'}</span>
                </div>
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-muted">Already a candidate</div>
              <ul className="mt-2 space-y-2">
                {matching.matches.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-3 rounded-[10px] border border-line px-3 py-3">
                    <Avatar name={m.name} src={m.imageUrl ?? undefined} size={48} />
                    <div className="min-w-0 flex-1">
                      <strong className="block text-[15px]">{m.name}</strong>
                      <span className="block text-muted">{m.bio || 'No bio.'}</span>
                    </div>
                    <Button disabled={busy === matching.app.id} onClick={() => approve(matching.app, { existingCandidateId: m.id })} className="min-h-10 px-4 text-[13px]">
                      Same person
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[13px] text-muted">Choosing “Same person” keeps that candidate’s current photo and bio.</p>
            </div>
          </div>
        </Modal>
      )}

      {rejecting && (
        <Modal
          title={`Reject ${rejecting.name}?`}
          description={`They will get an SMS on ${formatPhone(rejecting.phone)} with your reason.`}
          onClose={() => setRejecting(null)}
          footer={
            <>
              <span />
              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => setRejecting(null)}>
                  Cancel
                </Button>
                <Button variant="danger" onClick={reject} disabled={busy === rejecting.id || reason.trim().length < 2}>
                  {busy === rejecting.id ? 'Sending…' : 'Reject and send SMS'}
                </Button>
              </div>
            </>
          }
        >
          <div className="space-y-4 pb-4">
            <div className="flex flex-wrap gap-2">
              {QUICK_REASONS.map((r) => (
                <button key={r} type="button" onClick={() => setReason(r)} className="min-h-10 rounded-full border border-field bg-white px-3.5 text-[13px] font-medium hover:bg-ground">
                  {r}
                </button>
              ))}
            </div>
            <Textarea label="Reason" rows={3} maxLength={160} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        </Modal>
      )}
    </>
  )
}
