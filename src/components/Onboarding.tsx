import { ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../store/auth'
import { EVENT_TYPES } from '../lib/eventType'
import Modal from './Modal'

const CHOICES = [
  { type: 'award', title: 'Awards', body: 'Nominees, public voting and winners. For pageants, music awards and recognition programmes.', cta: 'Create an award', tint: 'bg-brand-tint' },
  { type: 'election', title: 'Elections', body: 'Candidates standing for positions. For student councils, associations and committees.', cta: 'Create an election', tint: 'bg-[#f6e2b8]' },
] as const

// The first thing a new organiser sees, as a window over the dashboard: what do you want to run? Choosing one goes straight
// to setting it up. It is shown once: the account remembers the answer (or "look around first", which closing it also means).
export default function Onboarding() {
  const navigate = useNavigate()
  const setUser = useAuth((s) => s.setUser)
  const name = useAuth((s) => s.user?.firstName || s.user?.name)
  const done = async (to: string) => {
    // Hide it straight away; remembering it on the account can happen in the background.
    const user = useAuth.getState().user
    if (user) setUser({ ...user, showTour: false })
    navigate(to)
    try {
      await api.post('/auth/tour-complete')
    } catch {
      /* worst case it shows once more on the next sign-in */
    }
  }

  return (
    <Modal
      size="xl"
      title={`Welcome${name ? `, ${name}` : ''}. What would you like to run first?`}
      description="Pick one and we will take you straight to setting it up. You can run both later from the same account."
      // Closing it is the same as choosing to look around first.
      onClose={() => void done('/dashboard')}
      footer={
        <p className="text-[15px] text-muted">
          Not sure yet?{' '}
          <button type="button" onClick={() => void done('/dashboard')} className="font-semibold text-brand hover:underline">
            Look around the dashboard first
          </button>
        </p>
      }
    >
      <div className="grid gap-5 pb-4 pt-2 md:grid-cols-2">
        {CHOICES.map((c) => {
          const t = EVENT_TYPES[c.type]
          return (
            <a
              key={c.type}
              href={`/elections/new?type=${c.type}`}
              onClick={(e) => {
                e.preventDefault()
                void done(`/elections/new?type=${c.type}`)
              }}
              className="group flex flex-col gap-3 rounded-[18px] border border-line bg-white p-6 text-ink hover:border-field hover:shadow-lg focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:outline-none"
            >
              <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-brand ${c.tint}`}>
                <t.Icon size={28} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="font-display text-2xl font-bold tracking-tight">{c.title}</span>
              <span className="text-base leading-relaxed text-muted">{c.body}</span>
              <span className="mt-auto inline-flex items-center gap-2 pt-1 text-base font-semibold text-brand">
                {c.cta}
                <ArrowRight size={18} strokeWidth={2} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </a>
          )
        })}
      </div>
    </Modal>
  )
}
