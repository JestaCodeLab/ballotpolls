import { useState, type ReactNode } from 'react'
import { CreditCard, Download, RefreshCw } from 'lucide-react'
import { api, errorMessage, type AdminPayment, type PaymentStatus } from '../../lib/api'
import { toast } from '../../store/toast'
import { Button, EmptyState, IconButton, Select } from '../../components/ui'
import DatePicker from '../../components/DatePicker'
import { downloadCsv } from '../../lib/download'
import { todayISO } from '../../lib/datetime'
import DataTable, { type Column } from '../../components/DataTable'
import { TableViewSkeleton } from '../../components/Loading'
import { PaymentChip, SearchBox, useAdminList } from '../../components/admin/parts'
import { formatDateTime, ghs } from '../../lib/format'
import { formatPhone, toLocalPhone } from '../../lib/phone'

const baseColumns: Column<AdminPayment>[] = [
  { key: 'ref', header: 'Reference', className: 'whitespace-nowrap font-mono', cell: (p) => p.reference },
  { key: 'when', header: 'Date', sortValue: (p) => p.createdAt, className: 'whitespace-nowrap', cell: (p) => formatDateTime(p.createdAt) },
  { key: 'phone', header: 'Voter', className: 'whitespace-nowrap', cell: (p) => (p.phone.startsWith('+233') ? formatPhone(toLocalPhone(p.phone)) : p.phone) },
  {
    key: 'vote',
    header: 'Vote',
    mobileWide: true,
    cell: (p) => (
      <div>
        <div className="font-semibold">{p.candidate ?? '—'}</div>
        <div className="text-xs text-muted">{[p.category, p.election, p.organisation, p.channel === 'web' ? 'Online' : 'USSD'].filter(Boolean).join(' · ')}</div>
      </div>
    ),
  },
  { key: 'votes', header: 'Votes', align: 'right', sortValue: (p) => p.votes, cell: (p) => p.votes.toLocaleString() },
  { key: 'amount', header: 'Amount', align: 'right', sortValue: (p) => p.amount, cell: (p) => ghs(p.amount) },
  {
    key: 'status',
    header: 'Status',
    sortValue: (p) => p.status,
    cell: (p) => (
      <div>
        <PaymentChip status={p.status} />
        {p.failureReason && <div className="mt-1 max-w-[200px] text-xs text-muted">{p.failureReason}</div>}
      </div>
    ),
  },
]

const FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
]

// The payments table with its filters and export: every payment, or one election's.
export default function PaymentsList({ electionId, filter, filtering = false }: { electionId?: string; filter?: ReactNode; filtering?: boolean }) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  // Days written 2026-12-31, or '' for no limit. Both ends are included.
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const filters = { q: q.trim() || undefined, status: (status as PaymentStatus) || undefined, from: from || undefined, to: to || undefined, electionId: electionId || undefined }
  const { rows, total, loaded, reload, pagination } = useAdminList<AdminPayment>('payments', filters)
  const [checking, setChecking] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const filtered = Boolean(q || status || from || to || filtering)

  // Everything matching the filters, not just this page.
  const exportCsv = async () => {
    setExporting(true)
    try {
      const range = from || to ? `_${from || 'start'}_to_${to || todayISO()}` : `_${todayISO()}`
      await downloadCsv('/admin/payments/export', filters, `ballotpolls-payments${range}.csv`)
    } catch {
      toast.error('Could not export the payments', 'Please try again.')
    } finally {
      setExporting(false)
    }
  }

  // Asks Hubtel about a waiting payment now, or re-sends the "vote counted" message to Hubtel for a finished one.
  const check = async (p: AdminPayment) => {
    setChecking(p.id)
    try {
      const { data } = await api.post<{ ok: boolean; message: string }>(`/admin/payments/${p.id}/check-status`)
      if (data.ok) toast.success(p.reference, data.message)
      else toast.error(data.message)
      reload()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setChecking(null)
    }
  }

  const columns: Column<AdminPayment>[] = [
    ...baseColumns,
    {
      key: 'actions',
      header: 'Actions',
      hideHeader: true,
      align: 'right',
      cell: (p) =>
        p.status === 'pending' || p.callbackOwed ? (
          <IconButton label={p.status === 'pending' ? `Check ${p.reference} with Hubtel` : `Tell Hubtel ${p.reference} was counted`} tone="brand" disabled={checking === p.id} onClick={() => check(p)}>
            <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" className={checking === p.id ? 'animate-spin' : ''} />
          </IconButton>
        ) : null,
    },
  ]

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <SearchBox value={q} onChange={setQ} label="Search payments" placeholder="Reference (BPL-…) or voter phone" />
        <Select label="Status" hideLabel value={status} options={FILTERS} onChange={setStatus} className="w-44" />
        {filter}
        <div className="w-40">
          <DatePicker ariaLabel="From date" placeholder="From date" value={from} onChange={setFrom} max={to || todayISO()} />
        </div>
        <div className="w-40">
          <DatePicker ariaLabel="To date" placeholder="To date" value={to} onChange={setTo} min={from || undefined} max={todayISO()} />
        </div>
        {(from || to) && (
          <button
            type="button"
            onClick={() => {
              setFrom('')
              setTo('')
            }}
            className="min-h-[46px] rounded-[10px] px-3 text-sm font-semibold text-brand hover:bg-brand-tint"
          >
            Clear dates
          </button>
        )}
        <Button variant="secondary" onClick={exportCsv} disabled={exporting || !loaded || total === 0} className="ml-auto gap-2">
          <Download size={17} strokeWidth={1.8} aria-hidden="true" />
          {exporting ? 'Exporting…' : 'Export CSV'}
        </Button>
      </div>
      {!loaded ? (
        <TableViewSkeleton />
      ) : total === 0 ? (
        <EmptyState icon={CreditCard} title={filtered ? 'No match' : 'No payments yet'}>
          {filtered ? 'Try another reference, number, status or date range.' : 'Payments appear here as voters pay.'}
        </EmptyState>
      ) : (
        <DataTable columns={columns} rows={rows} rowKey={(p) => p.id} caption="Payments" serverPagination={pagination} noun="payments" minWidth={900} />
      )}
    </>
  )
}
