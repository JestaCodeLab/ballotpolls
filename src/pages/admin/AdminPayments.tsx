import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { toast } from '../../store/toast'
import { PageHeader, Select } from '../../components/ui'
import PaymentsList from '../../components/admin/PaymentsList'

export default function AdminPayments() {
  const [electionId, setElectionId] = useState('')
  const [elections, setElections] = useState<{ id: string; name: string; eventCode: string }[]>([])

  useEffect(() => {
    api
      .get<{ id: string; name: string; eventCode: string }[]>('/admin/payments/elections')
      .then((r) => setElections(r.data))
      .catch((e) => toast.fromError(e))
  }, [])

  const options = [{ value: '', label: 'All elections' }, ...elections.map((e) => ({ value: e.id, label: `${e.name} (${e.eventCode})` }))]

  return (
    <>
      <PageHeader title="Payments" subtitle="Every vote payment, newest first. Search to find a specific one." />
      <PaymentsList electionId={electionId} filtering={Boolean(electionId)} filter={<Select label="Election" hideLabel value={electionId} options={options} onChange={setElectionId} className="w-64" />} />
    </>
  )
}
