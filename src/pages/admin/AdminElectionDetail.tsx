import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Banknote, BarChart3, Coins, CreditCard, Download, HandCoins, Image as ImageIcon, Loader2, Pencil, Percent, Plus, Trash2, Vote, Wallet, X } from 'lucide-react'
import { api, errorMessage, type AdminElectionDetail, type Category, type Nomination } from '../../lib/api'
import { Avatar, Button, Card, EmptyState, IconButton, LinkButton, PageHeader, StatIcon, StatusChip, Switch } from '../../components/ui'
import AddCandidatesModal from '../../components/admin/AddCandidatesModal'
import PaymentsList from '../../components/admin/PaymentsList'
import FlyerModal, { adminFlyerData } from '../../components/admin/FlyerModal'
import OfflinePaymentModal from '../../components/admin/OfflinePaymentModal'
import UssdServiceModal from '../../components/admin/UssdServiceModal'
import { disconnectUssd } from '../../components/admin/disconnectUssd'
import { downloadFlyer } from '../../lib/flyer'
import ElectionCover from '../../components/ElectionCover'
import { DetailPageSkeleton } from '../../components/Loading'
import { RefreshButton } from '../../components/admin/parts'
import { formatDateTime, ghs } from '../../lib/format'
import { toast } from '../../store/toast'
import { confirmDelete } from '../../store/confirm'

type Tab = 'details' | 'candidates' | 'payments'

const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="flex justify-between gap-4 border-t border-line py-2.5 text-sm first:border-t-0">
    <dt className="text-muted">{k}</dt>
    <dd className="text-right font-semibold">{children}</dd>
  </div>
)

// One election as the super admin sees it: its details, and every category with its candidates and how they are doing.
export default function AdminElectionDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [e, setE] = useState<AdminElectionDetail | null>(null)
  const [noms, setNoms] = useState<Nomination[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [error, setError] = useState<string | null>(null)
  const [search] = useSearchParams()
  const [tab, setTab] = useState<Tab>(search.get('tab') === 'candidates' ? 'candidates' : search.get('tab') === 'payments' ? 'payments' : 'details')
  // Opens the add-candidates window; `category` is set when it was opened from one category's own button.
  const [adding, setAdding] = useState<{ category?: string } | null>(null)
  const [loading, setLoading] = useState(true)
  // The candidate whose flyer is open, and the one being saved straight from the list.
  const [flyer, setFlyer] = useState<{ n: Nomination; category: string } | null>(null)
  const [saving, setSaving] = useState<string | null>(null)
  const [editingUssd, setEditingUssd] = useState(false)
  const [recording, setRecording] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [d, v] = await Promise.all([api.get<AdminElectionDetail>(`/admin/elections/${id}`), api.get<{ categories: Category[]; nominations: Nomination[] }>(`/admin/live/elections/${id}`)])
      setE(d.data)
      setNoms(v.data.nominations)
      setCategories(v.data.categories)
      setError(null)
    } catch (err) {
      if (e) toast.error(errorMessage(err))
      else setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
    // `e` is only read to choose between a toast and the page error.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  // Each category with its candidates, the leader first, and each one's share of that category's votes.
  const groups = useMemo(() => {
    const name = new Map(categories.map((c) => [c._id, c.name]))
    const ids = [...new Set(noms.map((n) => n.categoryId))]
    return ids
      .map((cid) => {
        const rows = noms.filter((n) => n.categoryId === cid).sort((a, b) => b.voteCount - a.voteCount || a.candidate.name.localeCompare(b.candidate.name))
        const total = rows.reduce((s, n) => s + n.voteCount, 0)
        return { id: cid, name: name.get(cid) ?? 'Category', rows, total }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [noms, categories])

  if (error) return <p className="text-muted">{error}</p>
  if (!e) return <DetailPageSkeleton />

  const saveFlyer = async (n: Nomination, category: string) => {
    setSaving(n.id)
    try {
      await downloadFlyer(adminFlyerData(e, n, category))
    } catch {
      toast.error('Could not make the flyer', 'Try again in a moment.')
    } finally {
      setSaving(null)
    }
  }

  const removeNomination = async (n: Nomination) => {
    if (!(await confirmDelete({ title: `Remove ${n.candidate.name}?`, message: 'They are taken out of this category and their voting code stops working. This is only possible while they have no votes.', confirmLabel: 'Remove candidate' }))) return
    try {
      await api.delete(`/admin/elections/${e.id}/nominations/${n.id}`)
      toast.success('Candidate removed', n.candidate.name)
      await load()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const setPublicVoting = async (change: { online?: boolean; ussd?: boolean; keepOnline?: boolean }) => {
    try {
      const { data } = await api.patch<AdminElectionDetail['publicVoting']>(`/admin/elections/${e.id}/public-voting`, change)
      setE({ ...e, publicVoting: data })
      toast.success('Public voting updated', e.name)
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const back = e.organisation ? { to: `/admin/organisations/${e.organisation.id}`, label: `Back to ${e.organisation.name}` } : { to: '/admin/elections', label: 'Back to elections' }
  const started = e.status !== 'upcoming'
  const candidates = noms.length

  const remove = async () => {
    if (!(await confirmDelete({ title: `Delete ${e.name}?`, message: e.locked ? 'Voting stops and the election disappears for the organisation. Its votes and payments are kept, so earnings do not change, and you can restore it from the Deleted tab on the Elections page.' : `This permanently removes the election, its nominations and its event code ${e.eventCode}. The organisation is told by notification. This cannot be undone.`, confirmLabel: 'Delete election' }))) return
    try {
      await api.delete(`/admin/elections/${e.id}`)
      toast.success('Election deleted', e.name)
      navigate(e.organisation ? `/admin/organisations/${e.organisation.id}` : '/admin/elections')
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader
        back={back}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {e.name} <StatusChip status={e.status} />
          </span>
        }
        subtitle={`${formatDateTime(e.startsAt)} to ${formatDateTime(e.endsAt)}`}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <RefreshButton onClick={load} busy={loading} />
            {started && (
              <LinkButton to={`/admin/results?election=${e.id}`} variant="secondary">
                <BarChart3 size={16} strokeWidth={1.8} aria-hidden="true" className="mr-2" />
                Live results
              </LinkButton>
            )}
            <LinkButton to={`/admin/elections/${e.id}/edit`} variant="secondary">
              <Pencil size={16} strokeWidth={1.8} aria-hidden="true" className="mr-2" />
              Edit
            </LinkButton>
            <Button type="button" variant="secondary" onClick={remove} className="text-danger">
              <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" className="mr-2" />
              Delete
            </Button>
          </div>
        }
      />

      <div role="tablist" aria-label="Election sections" className="flex gap-1 border-b border-line">
        {(['details', 'candidates', 'payments'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            id={`etab-${t}`}
            type="button"
            aria-selected={tab === t}
            aria-controls={`epanel-${t}`}
            onClick={() => setTab(t)}
            className={`-mb-px min-h-12 border-b-[3px] px-5 text-[15px] font-semibold ${tab === t ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {t === 'details' ? 'Details' : t === 'candidates' ? `Categories & candidates (${candidates})` : 'Payments'}
          </button>
        ))}
      </div>

      {tab === 'details' && (
        <section role="tabpanel" id="epanel-details" aria-labelledby="etab-details" className="flex flex-col gap-5">
          <section aria-label="Votes and money" className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
            {[
              { label: 'Votes', value: e.votes.toLocaleString(), note: 'Paid and confirmed', icon: Vote },
              { label: 'Revenue', value: ghs(e.revenue), note: 'What voters paid', icon: Coins },
              { label: `Commission (${Math.round(e.charges.commissionRate * 100)}%)`, value: ghs(e.charges.commission), note: 'Of everything voters paid', icon: Percent },
              { label: 'Hubtel charge', value: ghs(e.charges.hubtelFees), note: 'Paid by BallotPolls from its commission', icon: CreditCard },
              { label: 'BallotPolls keeps', value: ghs(e.charges.platform), note: 'Commission less the Hubtel charge', icon: Wallet },
              (() => {
                const { due, paidOut, remaining } = e.charges
                const paid = due > 0 && remaining <= 0
                return {
                  label: paid ? 'Paid to organiser' : 'Due to organiser',
                  value: ghs(paid ? paidOut : due),
                  note: paid ? 'Paid in full' : paidOut > 0 ? `${ghs(paidOut)} paid · ${ghs(remaining)} remaining` : e.status === 'closed' ? 'Awaiting withdrawal' : 'Locked until voting closes',
                  icon: paid ? Banknote : HandCoins,
                  hero: true,
                }
              })(),
            ].map((c: { label: string; value: string; note: string; icon: typeof Coins; hero?: boolean }) => (
              <div key={c.label} className={`rounded-[14px] border p-5 ${c.hero ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className={`text-sm ${c.hero ? 'text-[#b7c7bf]' : 'text-muted'}`}>{c.label}</div>
                  <StatIcon icon={c.icon} onDark={c.hero} />
                </div>
                <div className="mt-1 font-display text-2xl font-bold tracking-tight">{c.value}</div>
                <div className={`mt-1 text-[13px] ${c.hero ? 'text-accent' : 'text-muted'}`}>{c.note}</div>
              </div>
            ))}
          </section>
          <div className="grid items-start gap-5 lg:grid-cols-3">
            <div className="space-y-5 lg:col-span-2">
              <Card>
                <h2 className="mb-2 font-display text-xl font-bold">About</h2>
                {e.description ? <p className="whitespace-pre-line text-[15px] leading-relaxed">{e.description}</p> : <p className="text-sm text-muted">No description.</p>}
                <dl className="mt-4">
                  <Row k="Organisation">
                    {e.organisation ? (
                      <Link to={`/admin/organisations/${e.organisation.id}`} className="text-brand hover:underline">
                        {e.organisation.name}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </Row>
                  <Row k="Voting opens">{formatDateTime(e.startsAt)}</Row>
                  <Row k="Voting closes">{formatDateTime(e.endsAt)}</Row>
                  <Row k="Price per vote">{ghs(e.pricePerVote)}</Row>
                  <Row k="Event code">
                    <span className="font-mono">{e.eventCode}</span>
                  </Row>
                  <Row k="Categories">{groups.length}</Row>
                  <Row k="Candidates (nominations)">{candidates}</Row>
                </dl>
              </Card>
              <Card>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-bold">Offline payments</h2>
                  <Button type="button" variant="secondary" onClick={() => setRecording(true)}>
                    <Plus size={16} strokeWidth={1.8} aria-hidden="true" className="mr-2" />
                    Record payment
                  </Button>
                </div>
                {e.offlinePayments.length === 0 ? (
                  <p className="text-sm leading-relaxed text-muted">Nothing recorded. When BallotPolls pays the organiser directly, outside the system, record it here so the event's balance stays right.</p>
                ) : (
                  <ul>
                    {e.offlinePayments.map((p) => (
                      <li key={p.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line py-3 first:border-t-0">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold">
                            {p.method ?? 'Payment'} <span className="font-mono font-normal text-muted">{p.reference}</span>
                          </div>
                          <div className="text-xs text-muted">
                            {p.paidAt ? formatDateTime(p.paidAt) : ''}
                            {p.externalReference ? ` · ${p.externalReference}` : ''}
                            {p.note ? ` · ${p.note}` : ''}
                          </div>
                        </div>
                        <span className="text-sm font-semibold">{ghs(p.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card>
                <h2 className="mb-2 font-display text-xl font-bold">USSD voting code</h2>
                {e.ussd ? (
                  <>
                    <div className="font-display text-3xl font-bold tracking-tight">{e.ussd.shortcode}</div>
                    <div className="mt-1 text-sm text-muted">
                      "Welcome to {e.ussd.label}" · {e.ussd.active ? 'on' : 'switched off'}
                    </div>
                  </>
                ) : (
                  <p className="text-sm leading-relaxed text-muted">
                    No USSD code yet. Assign the one Hubtel gave for this election, and voters can start voting by phone. A disconnected code can be assigned again by typing it. To move a code straight from another election, use the{' '}
                    <Link to="/admin/ussd" className="font-semibold text-brand hover:underline">
                      USSD codes
                    </Link>{' '}
                    page.
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button type="button" variant="secondary" onClick={() => setEditingUssd(true)}>
                    {e.ussd ? 'Edit code and Hubtel addresses' : 'Assign a USSD code'}
                  </Button>
                  {e.ussd && (
                    <Button type="button" variant="secondary" onClick={async () => (await disconnectUssd(e.ussd!)) && load()} className="text-danger">
                      Disconnect code
                    </Button>
                  )}
                </div>
              </Card>
            </div>
            <div className="space-y-5">
              <ElectionCover src={e.coverImageUrl} name={e.name} className="aspect-video w-full rounded-[14px]" />
              <Card>
                <h2 className="mb-2 font-display text-xl font-bold">Voting on public pages</h2>
                <div className="flex items-center justify-between gap-4 py-2.5 text-sm font-semibold">
                  Online voting
                  <Switch label="Online voting on public pages" checked={e.publicVoting.online} onChange={(online) => setPublicVoting({ online })} />
                </div>
                {e.publicVoting.online && !e.onlineVotingAvailable && <p className="text-sm text-danger">Online voting is not set up on the server yet, so voters will not see it.</p>}
                <div className="flex items-center justify-between gap-4 border-t border-line py-2.5 text-sm font-semibold">
                  USSD voting
                  <Switch label="USSD voting on public pages" checked={e.publicVoting.ussd} onChange={(ussd) => setPublicVoting({ ussd })} />
                </div>
                <p className="text-sm leading-relaxed text-muted">Switching USSD off hides it from the public pages. Voters who already know the code can still dial it.</p>
                <div className="mt-2 flex items-center justify-between gap-4 border-t border-line py-2.5 text-sm font-semibold">
                  {e.status === 'closed' && !e.publicVoting.keepOnline ? 'Offline (hidden from public)' : 'Stay online after voting closes'}
                  <Switch label="Keep this event on public pages after voting closes" checked={e.publicVoting.keepOnline} onChange={(keepOnline) => setPublicVoting({ keepOnline })} />
                </div>
                <p className="text-sm leading-relaxed text-muted">Closed events are taken off the public pages automatically. Switch this on to keep one online, for example to show the winners.</p>
              </Card>
            </div>
          </div>
        </section>
      )}

      {tab === 'candidates' && (
        <section role="tabpanel" id="epanel-candidates" aria-labelledby="etab-candidates" className="flex flex-col gap-5">
          {e.status !== 'closed' && (
            <div className="flex justify-end">
              <Button type="button" onClick={() => setAdding({})}>
                <Plus size={16} strokeWidth={2} aria-hidden="true" className="mr-2" />
                Add candidates
              </Button>
            </div>
          )}
          {groups.length === 0 ? (
            <EmptyState icon={Vote} title="No candidates yet">
              This election has no nominations. Add candidates to a category, or the organiser can add them from their dashboard.
            </EmptyState>
          ) : (
            groups.map((g) => (
              <Card key={g.id} className="p-0">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-[14px] border-b border-l-[5px] border-line border-l-brand bg-brand-tint/60 px-5 py-3">
                  <h2 className="font-display text-xl font-bold">{g.name}</h2>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-[#0b5a43]">
                      {g.rows.length} candidate{g.rows.length === 1 ? '' : 's'} · {g.total.toLocaleString()} vote{g.total === 1 ? '' : 's'}
                    </span>
                    {e.status !== 'closed' && (
                      <IconButton label={`Add candidates to ${g.name}`} tone="brand" onClick={() => setAdding({ category: g.id })}>
                        <Plus size={16} strokeWidth={2} aria-hidden="true" />
                      </IconButton>
                    )}
                  </div>
                </div>
                <ol>
                  {g.rows.map((n, i) => {
                    const share = g.total ? (n.voteCount / g.total) * 100 : 0
                    const leading = i === 0 && n.voteCount > 0
                    return (
                      <li key={n.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#eef2f0] px-5 py-3 first:border-t-0">
                        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${leading ? 'bg-accent text-ink' : 'bg-ground text-muted'}`}>{i + 1}</span>
                        <Avatar name={n.candidate.name} src={n.candidate.imageUrl} size={36} />
                        <div className="min-w-[160px] flex-1">
                          <div className="truncate text-[15px] font-semibold">{n.candidate.name}</div>
                          <div className="text-xs text-muted">Code {n.code}</div>
                        </div>
                        <div className="flex min-w-[200px] flex-[2] items-center gap-3">
                          <div role="img" aria-label={`${Math.round(share)}% of the votes in ${g.name}`} className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#e6ede9]">
                            <div className={`h-full rounded-full ${leading ? 'bg-brand' : 'bg-brand/60'}`} style={{ width: `${share}%` }} />
                          </div>
                          <span className="w-12 text-right text-sm tabular-nums text-muted">{share.toFixed(share >= 10 || share === 0 ? 0 : 1)}%</span>
                        </div>
                        <div className="w-24 text-right font-display text-xl font-bold tabular-nums">{n.voteCount.toLocaleString()}</div>
                        <div className="flex gap-2">
                          <IconButton label={`Preview flyer for ${n.candidate.name}`} onClick={() => setFlyer({ n, category: g.name })}>
                            <ImageIcon size={16} strokeWidth={1.8} aria-hidden="true" />
                          </IconButton>
                          <IconButton label={`Download flyer for ${n.candidate.name}`} tone="brand" disabled={saving === n.id} onClick={() => saveFlyer(n, g.name)}>
                            {saving === n.id ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Download size={16} strokeWidth={1.8} aria-hidden="true" />}
                          </IconButton>
                          <IconButton label={`Remove ${n.candidate.name} from ${g.name}`} tone="danger" onClick={() => removeNomination(n)}>
                            <X size={16} strokeWidth={2} aria-hidden="true" />
                          </IconButton>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </Card>
            ))
          )}
        </section>
      )}
      {tab === 'payments' && (
        <section role="tabpanel" id="epanel-payments" aria-labelledby="etab-payments" className="flex flex-col gap-5">
          <PaymentsList electionId={e.id} />
        </section>
      )}
      {recording && (
        <OfflinePaymentModal
          event={{ id: e.id, name: e.name, organisation: e.organisation?.name, remaining: e.charges.remaining }}
          onClose={() => setRecording(false)}
          onSaved={() => {
            setRecording(false)
            load()
          }}
        />
      )}
      {editingUssd && <UssdServiceModal election={{ id: e.id, name: e.name }} service={e.ussd} onClose={() => setEditingUssd(false)} onSaved={load} />}
      {adding && <AddCandidatesModal electionId={e.id} categoryId={adding.category} onClose={() => setAdding(null)} onDone={load} />}
      {flyer && <FlyerModal election={e} nomination={flyer.n} categoryName={flyer.category} onClose={() => setFlyer(null)} />}
    </>
  )
}
