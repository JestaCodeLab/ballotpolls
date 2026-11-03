import { Trophy, Vote, type LucideIcon } from 'lucide-react'
import type { EventType } from './api'

// The words the app uses for each kind of event. An award has nominees in categories and ends in winners; an election has
// candidates standing for positions. Anything without a type is an election, as older ones always were.
interface Wording {
  label: string
  plural: string
  Icon: LucideIcon
  person: string
  people: string
  group: string
  groups: string
}

export const EVENT_TYPES: Record<EventType, Wording> = {
  award: { label: 'Award', plural: 'Awards', Icon: Trophy, person: 'nominee', people: 'nominees', group: 'category', groups: 'categories' },
  election: { label: 'Election', plural: 'Elections', Icon: Vote, person: 'candidate', people: 'candidates', group: 'position', groups: 'positions' },
}

export const eventType = (t?: EventType | null): Wording => EVENT_TYPES[t ?? 'election']
