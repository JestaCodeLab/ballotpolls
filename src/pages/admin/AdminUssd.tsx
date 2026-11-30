import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Smartphone, Trash2, Pencil, Unplug } from 'lucide-react'
import { api, errorMessage, type AdminUssdService } from '../../lib/api'
import { EmptyState, IconButton, PageHeader } from '../../components/ui'
import DataTable, { type Column } from '../../components/DataTable'
import { TableViewSkeleton } from '../../components/Loading'
import UssdServiceModal from '../../components/admin/UssdServiceModal'
import { disconnectUssd } from '../../components/admin/disconnectUssd'
import { RefreshButton } from '../../components/admin/parts'
import { confirmDelete } from '../../store/confirm'
import { toast } from '../../store/toast'

// Every USSD code on the platform and the election it votes in. New ones are assigned from an election's own page; here
// they can be looked up (with the addresses Hubtel needs), moved to another election, disconnected, switched off or
// removed.
export default function AdminUssd() {
  const [rows, setRows] = useState<AdminUssdService[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<AdminUssdService | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setRows((await api.get<AdminUssdService[]>('/admin/ussd-services')).data)
    } catch (e) {
      toast.fromError(e)
      setRows((r) => r ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const remove = async (s: AdminUssdService) => {
    if (!(await confirmDelete({ title: `Remove ${s.shortcode}?`, message: `Voters dialling ${s.shortcode} will not be able to vote until it is assigned again. ${s.election ? `${s.election} and its candidates are not touched. ` : ''}To keep the code for another election, disconnect it instead.`, confirmLabel: 'Remove code' }))) return
    try {
      await api.delete(`/admin/ussd-services/${s.id}`)
      toast.success('USSD code removed', s.shortcode)
      await load()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const columns: Column<AdminUssdService>[] = [
    { key: 'code', header: 'USSD code', mobileWide: true, className: 'font-display text-lg font-bold', cell: (s) => s.shortcode },
    { key: 'label', header: 'Welcome line', cell: (s) => `Welcome to ${s.label}` },
    {
      key: 'election',
      header: 'Election',
      cell: (s) =>
        !s.electionId ? (
          <span className="text-muted">Not assigned</span>
        ) : s.electionDeleted ? (
          <span className="text-danger">{s.election} (deleted)</span>
        ) : (
          <Link to={`/admin/elections/${s.electionId}`} className="font-semibold hover:underline">
            {s.election}
            {s.electionStatus === 'closed' && <span className="font-normal text-muted"> (closed)</span>}
          </Link>
        ),
    },
    { key: 'org', header: 'Organisation', cell: (s) => (s.organisation ? <Link to={`/admin/organisations/${s.orgId}`} className="font-semibold hover:underline">{s.organisation}</Link> : '—') },
    { key: 'status', header: 'Status', cell: (s) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.active ? 'bg-brand-tint text-[#0b5a43]' : 'bg-red-50 text-danger'}`}>{s.active ? 'On' : 'Off'}</span> },
    {
      key: 'actions',
      header: 'Actions',
      hideHeader: true,
      align: 'right',
      cell: (s) => (
        <div className="flex justify-end gap-2">
          <IconButton label={`Edit ${s.shortcode} and see its Hubtel addresses`} onClick={() => setEditing(s)}>
            <Pencil size={16} strokeWidth={1.8} aria-hidden="true" />
          </IconButton>
          {s.electionId && (
            <IconButton label={`Disconnect ${s.shortcode} from its election`} onClick={async () => (await disconnectUssd(s)) && load()}>
              <Unplug size={16} strokeWidth={1.8} aria-hidden="true" />
            </IconButton>
          )}
          <IconButton label={`Remove ${s.shortcode}`} tone="danger" onClick={() => remove(s)}>
            <Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />
          </IconButton>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="USSD codes" subtitle="The codes voters dial, one for each election. Assign a new one from the election's page." />
      <div className="flex justify-end">
        <RefreshButton onClick={load} busy={loading} />
      </div>
      {rows === null ? (
        <TableViewSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState icon={Smartphone} title="No USSD codes yet">
          Open an election and choose Assign a USSD code. Voting by phone starts working for that election as soon as it is saved and Hubtel has the addresses.
        </EmptyState>
      ) : (
        <DataTable columns={columns} rows={rows} rowKey={(s) => s.id} caption="USSD codes" noun="USSD codes" minWidth={940} />
      )}
      {editing && <UssdServiceModal service={editing} onClose={() => setEditing(null)} onSaved={load} />}
    </>
  )
}
