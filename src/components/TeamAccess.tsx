import { useState, type FormEvent } from 'react'
import { api, type Election, type MemberAccess, type TeamMember } from '../lib/api'
import { toast } from '../store/toast'
import { Button, Switch } from './ui'
import Modal from './Modal'

export const NO_LIMIT: MemberAccess = { electionAccess: 'all', electionIds: [], canSeeRevenue: false }

// A short description for the team table, e.g. "2 elections · revenue". Deleted elections are not counted.
export const accessSummary = (m: MemberAccess, elections: Election[] | null) => {
  const n = elections ? m.electionIds.filter((id) => elections.some((e) => e.id === id)).length : m.electionIds.length
  const which = m.electionAccess === 'all' ? 'All elections' : n === 0 ? 'No elections' : `${n} election${n === 1 ? '' : 's'}`
  return `${which}${m.canSeeRevenue ? ' · revenue' : ''}`
}

// Chooses which elections a member sees and whether they see money. `elections` is null while loading.
export function AccessFields({ value, onChange, elections }: { value: MemberAccess; onChange: (next: MemberAccess) => void; elections: Election[] | null }) {
  const toggle = (id: string) =>
    onChange({ ...value, electionIds: value.electionIds.includes(id) ? value.electionIds.filter((x) => x !== id) : [...value.electionIds, id] })

  return (
    <div className="flex flex-col gap-4">
      <fieldset>
        <legend className="text-sm font-semibold">Elections they can access</legend>
        <div className="mt-2 flex flex-col gap-1">
          {(['all', 'selected'] as const).map((mode) => (
            <label key={mode} className="flex min-h-10 items-center gap-3 text-[15px]">
              <input type="radio" name="election-access" className="h-4 w-4 accent-brand" checked={value.electionAccess === mode} onChange={() => onChange({ ...value, electionAccess: mode })} />
              {mode === 'all' ? 'All elections, including new ones' : 'Only the elections I choose'}
            </label>
          ))}
        </div>
        {value.electionAccess === 'selected' && (
          <>
            <div className="mt-2 max-h-48 overflow-y-auto rounded-[10px] border border-field px-3">
              {elections === null && <p className="py-3 text-sm text-muted">Loading elections…</p>}
              {elections?.length === 0 && <p className="py-3 text-sm text-muted">You have no elections yet.</p>}
              {elections?.map((e) => (
                <label key={e.id} className="flex min-h-11 items-center gap-3 border-t border-[#eef2f0] text-[15px] first:border-t-0">
                  <input type="checkbox" className="h-4 w-4 shrink-0 accent-brand" checked={value.electionIds.includes(e.id)} onChange={() => toggle(e.id)} />
                  <span className="min-w-0 flex-1 truncate">{e.name}</span>
                  <span className="text-xs capitalize text-muted">{e.status}</span>
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-[13px] text-muted">They cannot create elections, or change candidates and categories that other elections use. With nothing ticked they see no elections.</p>
          </>
        )}
      </fieldset>
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-semibold">Can see revenue</div>
          <p className="mt-0.5 text-[13px] text-muted">The money paid in the elections they can access. Withdrawals stay yours alone.</p>
        </div>
        <Switch label="Can see revenue" checked={value.canSeeRevenue} onChange={(canSeeRevenue) => onChange({ ...value, canSeeRevenue })} />
      </div>
    </div>
  )
}

export function EditAccessModal({ member, elections, onClose, onSaved }: { member: TeamMember; elections: Election[] | null; onClose: () => void; onSaved: (m: TeamMember) => void }) {
  const [access, setAccess] = useState<MemberAccess>({ electionAccess: member.electionAccess, electionIds: member.electionIds, canSeeRevenue: member.canSeeRevenue })
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      onSaved((await api.patch<TeamMember>(`/team/${member.id}`, access)).data)
      toast.success('Access updated', member.name)
      onClose()
    } catch (err) {
      toast.fromError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title={`Access for ${member.name}`}
      description="Changes apply the next time they open or refresh a page."
      onClose={onClose}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} className="min-h-[46px] px-5">
            Cancel
          </Button>
          <Button type="submit" form="access-form" disabled={busy} className="min-h-[46px] px-6">
            {busy ? 'Saving…' : 'Save access'}
          </Button>
        </>
      }
    >
      <form id="access-form" onSubmit={submit} className="pb-2">
        <AccessFields value={access} onChange={setAccess} elections={elections} />
      </form>
    </Modal>
  )
}
