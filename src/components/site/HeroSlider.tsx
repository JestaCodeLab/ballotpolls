import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { SOLUTIONS } from '../../lib/solutions'
import { Section } from './parts'

interface Slide {
  key: string
  image: string
  alt: string
  focus: string
  eyebrow: string
  title: string
  body: string
  // The button: every slide leads to registration.
  cta: string
}

// The first slide is the product itself; the rest are one for each solution, each leading to its page.
const SLIDES: Slide[] = [
  {
    key: 'home',
    image: '/assets/vote_slider.jpg',
    alt: 'A hand holding a basic phone that shows a voting menu for Artiste of the Year, in front of an awards stage',
    focus: '78%',
    eyebrow: 'Online & USSD Voting in Ghana',
    title: 'Online and USSD Voting for Elections, Awards & Competitions',
    body: 'Create your event, add candidates or nominees, and let people vote online or by dialling a USSD shortcode on their mobile phones. Track votes and see results as your event progresses.',
    cta: 'Create your event',
  },
  ...SOLUTIONS.map(
    (s): Slide => ({
      key: s.slug,
      image: s.image,
      alt: '',
      focus: s.focus,
      eyebrow: s.eyebrow,
      title: s.headline,
      body: s.lead,
      cta: s.cta,
    }),
  ),
]

const INTERVAL = 7000
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The homepage banner: a slide for the product and one for each solution. It moves on by itself every few seconds, even
// while the pointer is over it. For anyone who asks their device for less motion it stays on the first slide. Only the
// slide in view can be tabbed to.
export default function HeroSlider() {
  const [index, setIndex] = useState(0)
  const [still] = useState(() => reduceMotion())

  useEffect(() => {
    if (still) return
    const t = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL)
    return () => clearInterval(t)
  }, [still])

  return (
    <section
      aria-roledescription="carousel"
      aria-label="BallotPolls solutions"
      className="relative overflow-hidden border-b border-line bg-white"
    >
      {/* All slides share one grid cell, so the banner keeps the height of the tallest and slides cross-fade in place. */}
      <div className="grid" aria-live={still ? 'polite' : 'off'}>
        {SLIDES.map((s, i) => {
          const on = i === index
          return (
            <div
              key={s.key}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${SLIDES.length}`}
              aria-hidden={!on}
              inert={!on}
              style={{ gridArea: '1 / 1' }}
              className={`relative transition-opacity duration-500 motion-reduce:transition-none ${on ? 'z-10 opacity-100' : 'z-0 opacity-0'}`}
            >
              <img
                src={s.image}
                alt={s.alt}
                width={1600}
                height={900}
                fetchPriority={i === 0 ? 'high' : 'low'}
                loading={i === 0 ? 'eager' : 'lazy'}
                style={{ objectPosition: `${s.focus} center` }}
                className="h-[240px] w-full object-cover sm:h-[320px] md:absolute md:inset-0 md:h-full"
              />
              <div aria-hidden="true" className="absolute inset-0 hidden bg-[linear-gradient(90deg,#fff_0%,rgba(255,255,255,0.94)_36%,rgba(255,255,255,0)_62%)] md:block" />
              <Section className="relative pb-10 pt-8 md:pb-14 md:pt-14 lg:pb-16 lg:pt-16">
                <div className="max-w-[540px]">
                  <span className="inline-block rounded-full bg-brand-tint px-3 py-1.5 text-[13px] font-semibold text-[#0b5a43]">{s.eyebrow}</span>
                  {i === 0 ? (
                    <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight md:text-[50px]">{s.title}</h1>
                  ) : (
                    <h2 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight md:text-[50px]">{s.title}</h2>
                  )}
                  <p className="mt-4 text-lg leading-relaxed text-muted md:text-[18px]">{s.body}</p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <Link to="/register" className="inline-flex min-h-[52px] items-center gap-2 rounded-xl bg-brand px-7 text-base font-semibold text-white hover:bg-brand-dark">
                      {s.cta}
                      <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Section>
            </div>
          )
        })}
      </div>
    </section>
  )
}
