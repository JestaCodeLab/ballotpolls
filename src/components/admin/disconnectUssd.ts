import { api, errorMessage, type AdminUssdService } from '../../lib/api'
import { confirmDelete } from '../../store/confirm'
import { toast } from '../../store/toast'

// Asks, then takes a USSD code off its election. The code and its Hubtel addresses are kept for another election.
// Resolves true once it is disconnected.
export const disconnectUssd = async (s: AdminUssdService) => {
  const live = s.electionStatus === 'live' && !s.electionDeleted
  const ok = await confirmDelete({
    title: `Disconnect ${s.shortcode}?`,
    message: `${live ? `Voting for ${s.election} is open: voters will no longer be able to vote by phone. ` : ''}Dialling ${s.shortcode} will not take votes until it is assigned to an election again. The code and its Hubtel addresses are kept.`,
    confirmLabel: 'Disconnect code',
  })
  if (!ok) return false
  try {
    await api.post(`/admin/ussd-services/${s.id}/disconnect`)
    toast.success('USSD code disconnected', s.shortcode)
    return true
  } catch (e) {
    toast.error(errorMessage(e))
    return false
  }
}
