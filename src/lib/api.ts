import axios from 'axios'

export const api = axios.create({ baseURL: '/api', withCredentials: true })

export interface SessionTimes {
  sessionExpiresAt: string
  sessionMaxExpiresAt: string
}

// Sign-in is waiting for the code sent by SMS and email.
export interface TwoFactorChallenge {
  challenge: string
  phone: string
  email: string
  codeBy: { sms: boolean; email: boolean }
  expiresInMinutes: number
  trustDays: number
}

export const errorMessage = (e: unknown): string => {
  if (axios.isAxiosError(e)) {
    // Validation errors carry per-field messages: show the first one instead of "Validation failed".
    const fields = e.response?.data?.details as Record<string, string[]> | undefined
    const first = fields && Object.values(fields).flat()[0]
    return first ?? e.response?.data?.error ?? e.message
  }
  return 'Something went wrong'
}

export interface NotificationPrefs {
  payments: boolean
  reminders: boolean
  milestones: boolean
  dailyEmail: boolean
}

export interface AppNotification {
  id: string
  kind: 'success' | 'warning' | 'info'
  title: string
  createdAt: string
  read: boolean
}

export type Role = 'superadmin' | 'orgadmin' | 'results_checker' | 'electoral_commission'
export type TeamRole = 'results_checker' | 'electoral_commission'

// Which elections a team member sees, and whether they see money.
export interface MemberAccess {
  electionAccess: 'all' | 'selected'
  electionIds: string[]
  canSeeRevenue: boolean
}

export interface TeamMember extends MemberAccess {
  id: string
  firstName: string
  lastName: string
  name: string
  email: string
  phone: string
  role: Role
  status: 'invited' | 'active'
  createdAt?: string
}

export interface User {
  id: string
  firstName: string
  lastName: string
  name: string
  phone: string | null
  email: string
  role: Role
  phoneVerified: boolean
  // True for an invited team member until they have replaced the temporary password from their invitation.
  mustChangePassword?: boolean
  // True for a new account until it finishes or skips the first-time tour.
  showTour: boolean
  // 'selected' for a team member limited to certain elections.
  electionAccess?: 'all' | 'selected'
  canSeeRevenue?: boolean
  // Only in the answer to registering: false when the verification SMS could not be sent.
  phoneCodeSent?: boolean
  // Only in the answer to registering: which of the two ways the code went out (SMS, email) were accepted.
  codeBy?: { sms: boolean; email: boolean }
  // When the current session ends (ISO). The app warns shortly before.
  // When the session ends if nothing more happens, and the latest it can run to however active the person is.
  sessionExpiresAt?: string
  sessionMaxExpiresAt?: string
  notificationPrefs: NotificationPrefs
  organisation?: { id: string; name: string; logoUrl?: string; brand?: { primary: string | null; accent: string | null } | null } | null
}

export type WithdrawalStatus = 'awaiting_code' | 'pending' | 'approved' | 'released' | 'rejected'

export interface Withdrawal {
  id: string
  reference: string
  // GHS
  amount: number
  // Masked, e.g. 024 *** 4567
  payoutPhone: string
  status: WithdrawalStatus
  createdAt: string
  releasedAt?: string
  rejectedReason?: string
  codeExpiresAt?: string
  // Paid by BallotPolls outside the system and recorded by a super admin.
  offline?: boolean
  method?: string
  externalReference?: string
  note?: string
  paidAt?: string
}

// All amounts in GHS.
export interface WithdrawalBalance {
  // What voters paid.
  total: number
  commission: number
  // What is left for the organisation after it.
  net: number
  // The part of net from events still open.
  locked: number
  pending: number
  released: number
  available: number
  commissionRate: number
  events: { id: string; name: string; status: ElectionStatus; endsAt?: string; gross: number; commission: number; net: number }[]
}

export interface Category {
  _id: string
  name: string
  description?: string
  parentId: string | null
}

export type ElectionStatus = 'upcoming' | 'live' | 'closed'
// An award (nominees, winners) or an election (candidates, positions). Older records have no type and count as elections.
export type EventType = 'award' | 'election'

export interface Election {
  id: string
  name: string
  type: EventType
  description?: string
  startsAt: string
  endsAt: string
  pricePerVote: number
  // Shown on the dashboard and, later, the public pages.
  coverImageUrl?: string
  coverImagePublicId?: string
  // The categories this election uses. null means an older election that uses every category.
  categoryIds: string[] | null
  // How people may vote. rulesSet is false until the organiser has chosen; the defaults are the old behaviour.
  voterLimit?: 'once' | 'multiple'
  votesPerPayment?: 'one' | 'many'
  rulesSet?: boolean
  // Voting on the public pages. Available is false while the server is not set up for it.
  onlineVoting?: boolean
  onlineVotingAvailable?: boolean
  // Candidate registration: enabled once the organiser has generated the link. The link is /apply/<eventCode>.
  registration?: RegistrationInfo
  eventCode: string
  status: ElectionStatus
  categoryCount?: number
  candidateCount?: number
  totalVotes?: number
  // GHS actually paid by voters. Only sent to people allowed to see money.
  revenue?: number
  // Only in the super admin's list: whose election it is.
  organisation?: string
}

export interface Candidate {
  _id: string
  name: string
  bio?: string
  imageUrl?: string
  imagePublicId?: string
  categories?: string[]
}

export interface Nomination {
  id: string
  code: number
  voteCount: number
  categoryId: string
  candidate: { id: string; name: string; imageUrl?: string }
}

// What every bulk-delete endpoint answers: how many went, and which ones could not and why.
export interface BulkDeleteResult {
  deleted: number
  skipped: { id: string; name: string; reason: string }[]
}

/* ---------- The public website (no sign-in) ---------- */

export interface PublicElection {
  slug: string
  name: string
  type: EventType
  description?: string
  startsAt: string
  endsAt: string
  status: ElectionStatus
  pricePerVote: number
  eventCode: string
  coverImageUrl?: string
  organisation?: string
  // What voters dial for this election, once a BallotPolls admin has assigned a code.
  shortcode?: string
  // Whether votes can be bought on the website, and the voting rules that shape the form.
  onlineVoting?: boolean
  // false when the public pages should not offer voting by phone.
  ussdVoting?: boolean
  voterLimit?: 'once' | 'multiple'
  votesPerPayment?: 'one' | 'many'
  updatedAt?: string
}

export interface PublicCandidate {
  slug: string
  name: string
  imageUrl?: string
  code: number
  votes: number
}

export interface PublicCategory {
  id: string
  name: string
  parentName?: string
  candidates: PublicCandidate[]
}

export interface PublicElectionDetail extends PublicElection {
  categories: PublicCategory[]
}

export interface PublicCandidateDetail {
  election: PublicElection
  candidate: { slug: string; name: string; bio?: string; imageUrl?: string; totalVotes: number }
  standingIn: { categoryId: string; name: string; parentName?: string; code: number; votes: number }[]
  // The other candidates in each category the candidate stands in, keyed by category id.
  othersByCategory: Record<string, PublicCandidate[]>
}

export type PaymentStatus = 'pending' | 'confirmed' | 'failed'

// One vote payment as the public verification page shows it. Never says who was voted for.
export interface PublicPayment {
  reference: string
  createdAt: string
  status: PaymentStatus
  // GHS
  amount: number
  votes: number
  electionName: string
  electionSlug?: string
  categoryName: string
  failureReason?: string
}

/* ---------- Super admin (the BallotPolls team) ---------- */

export interface AdminStats {
  organisations: number
  suspendedOrganisations: number
  organisers: number
  elections: number
  liveElections: number
  votes: number
  // GHS
  revenue: number
  confirmedPayments: number
  pendingWithdrawals: number
  pendingWithdrawalsAmount: number
  series: { date: string; votes: number; revenue: number }[]
  recentPayments: { id: string; reference: string; status: PaymentStatus; amount: number; election?: string; createdAt: string }[]
}

export interface AdminOrganisation {
  id: string
  name: string
  status: 'active' | 'suspended'
  createdAt: string
  owner?: { name: string; email: string; phone: string }
  elections: number
  revenue: number
  paidOut: number
}

export interface AdminUser {
  id: string
  name: string
  email: string
  phone: string
  phoneVerified: boolean
  createdAt?: string
  lastLoginAt?: string
  organisation?: { id: string; name: string; status: 'active' | 'suspended' }
}

export interface AdminElection {
  id: string
  name: string
  type: EventType
  eventCode: string
  status: ElectionStatus
  startsAt: string
  endsAt: string
  pricePerVote: number
  organisation?: string
  votes: number
  revenue: number
  // Set when an organiser deleted it; a super admin can restore it.
  deletedAt?: string
}

export interface AdminPayment {
  id: string
  reference: string
  phone: string
  status: PaymentStatus
  amount: number
  votes: number
  callbackOwed?: boolean
  operator?: string
  channel?: 'ussd' | 'web'
  election?: string
  organisation?: string
  category?: string
  candidate?: string
  failureReason?: string
  createdAt: string
  confirmedAt?: string
}

export interface AdminWithdrawal extends Withdrawal {
  organisation?: string
  // The full number the money is sent to (the regular `payoutPhone` is masked).
  payoutPhoneFull: string
  // The event an offline payment was for.
  election?: string
}

export interface AdminElectionRow {
  id: string
  name: string
  type: EventType
  eventCode: string
  status: ElectionStatus
  startsAt: string
  endsAt: string
  pricePerVote: number
  votes: number
  revenue: number
  // Money has changed hands: the price and opening time are fixed and the election cannot be deleted.
  locked: boolean
}

// An election in its organisation's list, with the USSD code voters dial for it, if one is on.
export interface AdminOrganisationElectionRow extends AdminElectionRow {
  shortcode: string | null
}

export interface AdminOrganisationDetail {
  id: string
  name: string
  status: 'active' | 'suspended'
  createdAt: string
  revenue: number
  paidOut: number
  // Every account in the organisation: the organiser and the team they invited.
  organisers: { id: string; role: Role; name: string; email: string; phone: string; phoneVerified: boolean; lastLoginAt?: string }[]
  elections: AdminOrganisationElectionRow[]
  // Everything deleting the organisation would remove.
  counts: { organisers: number; elections: number; candidates: number; categories: number; payments: number; withdrawals: number }
}

export interface AdminOrganiserDetail {
  id: string
  firstName: string
  lastName: string
  name: string
  role: Role
  elections: string[] | null
  canSeeRevenue: boolean
  email: string
  phone: string
  phoneVerified: boolean
  phoneVerifiedAt?: string
  passwordChangedAt?: string
  createdAt?: string
  lastLoginAt?: string
  organisation?: { id: string; name: string; status: 'active' | 'suspended' }
  onlyOrganiser: boolean
}

export interface OfflinePayment {
  id: string
  reference: string
  amount: number
  method?: string
  externalReference?: string
  note?: string
  paidAt?: string
}

export interface AdminElectionDetail extends AdminElectionRow {
  offlinePayments: OfflinePayment[]
  description: string
  coverImageUrl?: string
  organisation?: { id: string; name: string }
  // The organisation's flyer colours and the election's USSD code, for making candidate flyers.
  brand?: { primary: string | null; accent: string | null } | null
  // What voters dial, only while the code is on.
  shortcode?: string | null
  // The election's USSD code even when switched off, or null until one is assigned.
  ussd: AdminUssdService | null
  publicVoting: { online: boolean; ussd: boolean; keepOnline: boolean }
  onlineVotingAvailable: boolean
  // In GHS: what comes off the revenue, and what is due to the organisation.
  charges: { hubtelFees: number; commission: number; platform: number; due: number; paidOut: number; remaining: number; hubtelRate: number; commissionRate: number }
}

/* ---------- Super admin SMS ---------- */

export interface SmsBalance {
  credits: number
  fetchedAt: string
}

export interface SmsPackage {
  id: string
  name: string
  credits: number
  // GHS
  price: number
  // FlockText's own tag, e.g. "Most popular". Empty for most.
  badge: string
}

export interface SmsSenderId {
  id: string
  senderId: string
  isPrimary: boolean
  purpose: string
}

export type SmsStatus = 'sent' | 'delivered' | 'failed'

export interface SmsRow {
  id: string
  sentAt: string
  name: string | null
  organisation: string | null
  phone: string
  text: string
  credits: number
  status: SmsStatus
  deliveredAt?: string
  senderId?: string
  providerRef?: string
  // The status FlockText gave the message, word for word.
  providerStatus?: string
  providerReply?: string
  failureReason?: string
}

export interface SmsReportMeta {
  stats: { total: number; delivered: number; sent: number; failed: number }
}

/* ---------- Super admin activity log ---------- */

export interface ActivityEntry {
  id: string
  type: string
  at: string
  actor: string | null
  role: string | null
  organisation: string | null
  orgId: string | null
  summary: string
}

/* ---------- Super admin USSD services ---------- */

export interface AdminUssdService {
  id: string
  slug: string
  // What voters dial, e.g. *713*2861#.
  shortcode: string
  // The name in the welcome line.
  label: string
  active: boolean
  // The election this code votes in. null when its election was erased and no other has been chosen.
  electionId: string | null
  election?: string
  electionStatus?: ElectionStatus
  electionDeleted: boolean
  orgId?: string
  organisation?: string
  // The two addresses to give Hubtel for this service. They carry the secret, so only super admins ever see them.
  interactionUrl: string
  fulfilmentUrl: string
}

export interface CreatedOrganisation {
  id: string
  organiserId: string
  // The organiser's first password, shown once.
  password: string
}

// What the dashboard's overview shows, from GET /overview, which only the organiser may call.
export interface OverviewEvent {
  id: string
  name: string
  type: EventType
  status: ElectionStatus
  startsAt: string
  endsAt: string
  eventCode: string
  coverImageUrl?: string
  votes: number
  categoryCount: number
  rulesSet: boolean
  pricePerVote?: number
  revenue?: number
}

export interface Overview {
  totals: { votes: number; events: number; live: number; upcoming: number; candidates: number; categories: number; revenue?: number }
  balance: WithdrawalBalance | null
  live: (OverviewEvent & { today: number; series: { date: string; votes: number }[]; voterLimit: 'once' | 'multiple'; votesPerPayment: 'one' | 'many' }) | null
  leaders: { category: string; parent?: string; name: string; imageUrl?: string | null; votes: number }[]
  daily: { date: string; votes: number }[]
  events: OverviewEvent[]
}

export type RegistrationInfo =
  | { enabled: false }
  | { enabled: true; open: boolean; reason: 'not_started' | 'voting_started' | 'closed' | null; feePerApplication: number; closesAt: string | null; generatedAt: string }

export type ApplicationStatus = 'pending' | 'approved' | 'rejected'

export interface ApplicationRow {
  id: string
  name: string
  phone: string
  email: string
  bio: string
  imageUrl: string | null
  status: ApplicationStatus
  reference?: string
  appliedAt: string
  fee: number
  category: string
  election: { id: string; name: string }
  decidedAt?: string
  rejectReason?: string
  votingCode?: number
}

// A candidate who already has an applicant's name, sent back when an approval needs the reviewer to say which it is.
export interface NameMatch {
  id: string
  name: string
  bio: string
  imageUrl: string | null
}

export interface ApplicationList {
  items: ApplicationRow[]
  total: number
  page: number
  pageSize: number
  counts: Record<ApplicationStatus, number>
  elections: { id: string; name: string }[]
}

// What the public registration page needs: the event, whether it is taking applications, and the categories to choose from.
export interface ApplyInfo {
  name: string
  organisation: string
  coverImageUrl: string | null
  open: boolean
  reason: 'not_started' | 'voting_started' | 'closed' | null
  closesAt: string
  fee: number
  categories: { id: string; name: string; parent?: string }[]
  photoUploads: boolean
}

/* ---------- Super admin revenue ---------- */

export type RevenueRange = '7d' | '30d' | '90d' | '12m' | 'all'

// All amounts in GHS.
export interface AdminRevenue {
  range: RevenueRange
  rates: { commission: number; hubtel: number }
  totals: { gross: number; hubtel: number; commission: number; platform: number; organisers: number; payments: number; votes: number; estimatedFees: number }
  change: { gross: number | null; platform: number | null } | null
  payouts: { owedToOrganisers: number; paidOnline: number; paidOffline: number; inReview: number; outstanding: number }
  series: { date: string; gross: number; hubtel: number; commission: number; platform: number; payments: number }[]
  byChannel: { label: string; gross: number; hubtel: number; payments: number }[]
  byMethod: { label: string; gross: number; hubtel: number; payments: number }[]
  topEvents: { id: string; name: string; gross: number; hubtel: number; commission: number; platform: number; payments: number }[]
  recentPayouts: { id: string; reference: string; amount: number; offline: boolean; method?: string; organisation?: string; election?: string; at?: string }[]
}
