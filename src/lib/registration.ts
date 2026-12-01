import { absoluteUrl } from './site'

// Application fees are collected through online checkout, which comes after registration itself. Until then a registration
// can only be free. The server enforces the same rule.
export const APPLICATION_FEES_ENABLED = false

// One category aspirants may apply for. `parent` is set for a sub-category.
export interface CategoryChoice {
  name: string
  parent?: string
}

// The settings the creation stages collect for a registration link; the link itself is made when the event is saved.
export interface RegistrationDraft {
  categories: CategoryChoice[]
  feeGhs: number
  // A local date and time ("2026-10-30T18:00"), or empty for no earlier deadline.
  closesAt: string
}

export const registrationLink = (eventCode: string) => absoluteUrl(`/apply/${eventCode}`)
