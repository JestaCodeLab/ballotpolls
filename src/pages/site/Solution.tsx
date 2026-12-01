import { Link, useParams } from 'react-router-dom'
import { useSeo } from '../../lib/useSeo'
import { SITE_NAME, absoluteUrl, ogImage } from '../../lib/site'
import { solutionBySlug } from '../../lib/solutions'
import { Section } from '../../components/site/parts'
import SiteNotFound from './SiteNotFound'

// One marketing page per audience, all from the same template. The words live in lib/solutions.ts.
export default function Solution() {
  const { slug = '' } = useParams()
  const s = solutionBySlug(slug)

  useSeo(
    s
      ? {
          title: s.seoTitle,
          description: s.seoDescription,
          path: `/solutions/${s.slug}`,
          image: ogImage('home'),
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Solutions', item: absoluteUrl('/') },
              { '@type': 'ListItem', position: 2, name: s.name, item: absoluteUrl(`/solutions/${s.slug}`) },
            ],
          },
        }
      : { title: `Page not found | ${SITE_NAME}`, description: 'This page could not be found.', noindex: true },
  )

  if (!s) return <SiteNotFound />

  return (
    <>
      {/* The banner: the audience's photo fills the hero on wide screens, with white fading in from the left so the words stay
          easy to read. On phones the photo sits above the words. */}
      <div className="relative overflow-hidden border-b border-line bg-white">
        <img
          src={s.image}
          alt=""
          width={1600}
          height={900}
          fetchPriority="high"
          style={{ objectPosition: `${s.focus} center` }}
          className="h-[220px] w-full object-cover sm:h-[300px] md:absolute md:inset-0 md:h-full"
        />
        <div aria-hidden="true" className="absolute inset-0 hidden bg-[linear-gradient(90deg,#fff_0%,rgba(255,255,255,0.94)_34%,rgba(255,255,255,0)_62%)] md:block" />
        <Section className="relative py-12 md:py-24 lg:py-28">
          <div className="max-w-[540px]">
            <span className="inline-block rounded-full bg-brand-tint px-3 py-1.5 text-[13px] font-semibold text-[#0b5a43]">{s.eyebrow}</span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight md:text-[54px]">{s.headline}</h1>
            <p className="mt-5 text-lg leading-relaxed text-muted md:text-[19px]">{s.lead}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex min-h-[52px] items-center rounded-xl bg-brand px-7 text-base font-semibold text-white hover:bg-brand-dark">
                {s.cta}
              </Link>
              <Link to="/events" className="inline-flex min-h-[52px] items-center rounded-xl border border-field bg-white px-7 text-base font-semibold hover:bg-ground">
                See live events
              </Link>
            </div>
          </div>
        </Section>
      </div>

      <Section className="pb-6 pt-16">
        <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{s.usesTitle}</h2>
        <p className="mb-8 mt-2 max-w-[600px] text-[17px] leading-relaxed text-muted">{s.usesLead}</p>
        <div className="grid gap-5 md:grid-cols-3">
          {s.uses.map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-line bg-white p-7">
              <h3 className="font-display text-[22px] font-bold">{title}</h3>
              <p className="mt-2 text-base leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </Section>

      <div className="mt-10 border-y border-line bg-white">
        <Section className="py-16">
          <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{s.featuresTitle}</h2>
          <p className="mb-8 mt-2 max-w-[600px] text-[17px] leading-relaxed text-muted">{s.featuresLead}</p>
          <div className="grid gap-5 md:grid-cols-2">
            {s.features.map((f) => (
              <div key={f.title} className="flex gap-[18px] rounded-2xl border border-line bg-ground p-6">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
                  <f.icon size={24} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h3 className="flex flex-wrap items-center gap-2 font-display text-xl font-bold">
                    {f.title}
                    {f.soon && <span className="rounded-full bg-accent/25 px-2.5 py-0.5 font-sans text-xs font-semibold text-[#7a5200]">Coming soon</span>}
                  </h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{f.body}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <Section className="py-16">
        <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{s.stepsTitle}</h2>
        <p className="mb-8 mt-2 max-w-[600px] text-[17px] leading-relaxed text-muted">{s.stepsLead}</p>
        <ol className="grid gap-5 md:grid-cols-3">
          {s.steps.map(([title, body], i) => (
            <li key={title} className="rounded-2xl border border-line bg-white p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-ink font-display text-xl font-bold text-accent">{i + 1}</div>
              <h3 className="mt-[18px] font-display text-[22px] font-bold">{title}</h3>
              <p className="mt-2 text-base leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section className="pb-16">
        <div className="flex flex-wrap items-center justify-between gap-7 rounded-3xl bg-ink p-8 md:p-14">
          <div className="max-w-[600px]">
            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-white md:text-[40px]">{s.closing}</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-[#b7c7bf]">{s.closingLead}</p>
          </div>
          <Link to="/register" className="inline-flex min-h-[52px] items-center rounded-xl bg-accent px-7 text-base font-bold text-ink hover:brightness-95">
            {s.cta}
          </Link>
        </div>
      </Section>
    </>
  )
}

