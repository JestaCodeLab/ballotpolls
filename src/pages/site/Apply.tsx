import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { Camera, Check, Clock, Loader2, TriangleAlert } from 'lucide-react'
import { api, errorMessage, type ApplyInfo } from '../../lib/api'
import { useSeo } from '../../lib/useSeo'
import { uploadApplicantPhoto } from '../../lib/upload'
import { cleanPhoneInput, formatPhone, isGhanaPhone } from '../../lib/phone'
import { formatDateTime, ghs } from '../../lib/format'
import { Section } from '../../components/site/parts'
import ElectionCover from '../../components/ElectionCover'
import ImageCropper from '../../components/ImageCropper'
import { toast } from '../../store/toast'

type Step = 'details' | 'verify' | 'pay' | 'done'

// 16px text keeps phones from zooming in when a field is focused.
const field = 'min-h-[52px] w-full rounded-xl border border-field bg-white px-4 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20'
const primary = 'inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 text-base font-semibold text-white hover:bg-brand-dark disabled:opacity-60 sm:w-auto'
const secondary = 'inline-flex min-h-[52px] w-full items-center justify-center rounded-xl border border-field bg-white px-6 text-base font-semibold hover:bg-ground sm:w-auto'

function Label({ text, hint, children }: { text: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[15px] font-medium">
        {text} {hint && <span className="font-normal text-muted">{hint}</span>}
      </span>
      {children}
    </label>
  )
}

// What an aspirant sees at the registration link: the event, a short form, a code sent to their phone and email, and a
// reference once the application is in. Built for phones first, since that is where most people will open the link.
export default function Apply() {
  const { code = '' } = useParams()
  const [info, setInfo] = useState<ApplyInfo | null | undefined>(undefined)
  const [step, setStep] = useState<Step>('details')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [bio, setBio] = useState('')
  const [photo, setPhoto] = useState<{ blob: Blob; preview: string } | null>(null)
  const [cropSrc, setCropSrc] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [appId, setAppId] = useState('')
  const [sentTo, setSentTo] = useState<{ phone: string; email: string } | null>(null)
  const [digits, setDigits] = useState('')
  const [wait, setWait] = useState(0)
  const [reference, setReference] = useState('')
  const top = useRef<HTMLDivElement>(null)

  useSeo({ title: `Apply to be a candidate${info ? ` | ${info.name}` : ''} | BallotPolls`, description: 'Apply to stand as a candidate.', noindex: true })

  useEffect(() => {
    api
      .get<ApplyInfo>(`/apply/${encodeURIComponent(code)}`)
      .then((r) => setInfo(r.data))
      .catch(() => setInfo(null))
  }, [code])

  // The "send a new code" button comes back a minute after a code goes out.
  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.preview)
      if (cropSrc) URL.revokeObjectURL(cropSrc)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const go = (s: Step) => {
    setStep(s)
    setError(null)
    top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }

  const pickPhoto = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file')
    if (file.size > 10 * 1024 * 1024) return toast.error('Image must be under 10 MB')
    setCropSrc(URL.createObjectURL(file))
  }

  const submitDetails = async (e: FormEvent) => {
    e.preventDefault()
    if (!info) return
    if (name.trim().length < 2) return setError('Enter your full name')
    if (!isGhanaPhone(phone)) return setError('Enter a 10-digit phone number starting with 0, e.g. 024 123 4567')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address')
    if (!categoryId) return setError('Choose the category you are applying for')
    setError(null)
    setBusy(true)
    try {
      const image = photo && info.photoUploads ? await uploadApplicantPhoto(code, photo.blob) : undefined
      const { data } = await api.post<{ id: string; phone: string; email: string }>(`/apply/${encodeURIComponent(code)}/start`, {
        name: name.trim(),
        phone,
        email: email.trim(),
        categoryId,
        bio: bio.trim() || undefined,
        ...image,
      })
      setAppId(data.id)
      setSentTo({ phone: data.phone, email: data.email })
      setDigits('')
      setWait(60)
      go('verify')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const verify = async (e: FormEvent) => {
    e.preventDefault()
    if (digits.length !== 6) return setError('Enter the 6-digit code')
    setError(null)
    setBusy(true)
    try {
      const { data } = await api.post<{ reference: string; needsPayment: boolean }>(`/apply/${encodeURIComponent(code)}/verify`, { id: appId, code: digits })
      setReference(data.reference)
      go(data.needsPayment ? 'pay' : 'done')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    try {
      await api.post(`/apply/${encodeURIComponent(code)}/resend`, { id: appId })
      setWait(60)
      toast.success('A new code is on its way')
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  if (info === undefined) {
    return (
      <Section className="flex justify-center py-24" aria-busy="true">
        <Loader2 size={28} className="animate-spin text-brand" aria-label="Loading" />
      </Section>
    )
  }
  if (info === null) {
    return (
      <Notice icon={<TriangleAlert size={28} strokeWidth={1.8} aria-hidden="true" />} title="This registration link is not valid" body="Check the link you were given, or ask the organiser to send it again." />
    )
  }

  const steps = ['Your details', 'Confirm phone', 'Done']
  const at = step === 'details' ? 0 : step === 'verify' ? 1 : 2

  return (
    <div ref={top}>
      {/* The event's cover runs edge to edge on a phone and sits in the page on a wider screen. */}
      <div className="bg-white">
        <div className="mx-auto max-w-[760px] sm:px-8 sm:pt-8">
          <ElectionCover src={info.coverImageUrl ?? undefined} name={info.name} className="aspect-[80/27] min-h-[110px] w-full sm:rounded-2xl" />
        </div>
        <div className="mx-auto max-w-[760px] px-4 pb-6 pt-5 sm:px-8 sm:pb-8">
          <span className="inline-block rounded-full bg-brand-tint px-3 py-1.5 text-[13px] font-semibold text-[#0b5a43]">Candidate registration</span>
          <h1 className="mt-3 font-display text-[28px] font-bold leading-tight tracking-tight sm:text-4xl">Apply to be a candidate</h1>
          <p className="mt-2 text-base leading-relaxed text-muted sm:text-lg">
            <strong className="font-semibold text-ink">{info.name}</strong>
            {info.organisation ? ` · ${info.organisation}` : ''}
          </p>
          {info.open && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted">
              <Clock size={15} strokeWidth={1.8} aria-hidden="true" />
              Registration closes {formatDateTime(info.closesAt)}
            </p>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-[760px] px-4 pb-16 pt-6 sm:px-8 sm:pt-8">
        {!info.open ? (
          <div className="rounded-2xl border border-line bg-white p-6 text-center sm:p-8">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#fff0c7] text-[#7a5200]">
              <Clock size={26} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-bold">Registration is closed</h2>
            <p className="mx-auto mt-2 max-w-md text-base leading-relaxed text-muted">
              {info.reason === 'voting_started' ? 'Voting has started, so new candidates can no longer apply.' : 'This event is not taking applications right now. Contact the organiser if you think this is a mistake.'}
            </p>
          </div>
        ) : (
          <>
            {/* On a phone: one line and a bar. From a tablet up: the three steps as labels. */}
            <div className="mb-5" aria-label="Application steps">
              <div className="flex items-center justify-between text-sm font-semibold sm:hidden">
                <span>
                  Step {at + 1} of {steps.length}
                </span>
                <span className="text-muted">{steps[at]}</span>
              </div>
              <div className="mt-2 flex gap-1.5 sm:hidden" aria-hidden="true">
                {steps.map((s, i) => (
                  <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= at ? 'bg-brand' : 'bg-[#dfe7e2]'}`} />
                ))}
              </div>
              <ol className="hidden gap-2.5 sm:flex">
                {steps.map((s, i) => (
                  <li key={s} aria-current={i === at ? 'step' : undefined} className={`flex items-center gap-2 rounded-full border py-2 pl-2 pr-4 text-sm font-semibold ${i === at ? 'border-brand bg-brand-tint text-[#0b5a43]' : 'border-line bg-white text-muted'}`}>
                    <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${i < at ? 'bg-brand text-white' : i === at ? 'bg-ink text-accent' : 'bg-ground'}`}>{i < at ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>

            {step === 'details' && (
              <form noValidate onSubmit={submitDetails} className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-7">
                <h2 className="font-display text-2xl font-bold">Your details</h2>
                <Label text="Full name">
                  <input className={field} type="text" autoComplete="name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
                </Label>
                <Label text="Phone number">
                  <input className={field} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="024 123 4567" value={formatPhone(phone)} onChange={(e) => setPhone(cleanPhoneInput(e.target.value))} />
                  <span className="mt-1.5 block text-[13px] text-muted">We will text you a code to confirm it.</span>
                </Label>
                <Label text="Email">
                  <input className={field} type="email" inputMode="email" autoComplete="email" value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} />
                  <span className="mt-1.5 block text-[13px] text-muted">The code is emailed too.</span>
                </Label>
                <Label text="Category you are applying for">
                  <select className={`${field} appearance-none bg-[length:18px] bg-[right_1rem_center] bg-no-repeat pr-10`} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235b6b65' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")" }} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                    <option value="">Choose a category</option>
                    {info.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.parent ? `${c.name} (${c.parent})` : c.name}
                      </option>
                    ))}
                  </select>
                </Label>
                <Label text="Short bio" hint="(optional)">
                  <textarea className={`${field} min-h-[110px] py-3`} rows={4} maxLength={500} placeholder="Tell voters a little about you" value={bio} onChange={(e) => setBio(e.target.value)} />
                </Label>
                {info.photoUploads && (
                  <div>
                    <div className="mb-1.5 text-[15px] font-medium">
                      Photo <span className="font-normal text-muted">(optional)</span>
                    </div>
                    <label className="flex cursor-pointer items-center gap-3.5 rounded-2xl border-2 border-dashed border-field bg-[#fbfcfb] p-3.5 focus-within:ring-2 focus-within:ring-brand">
                      <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#eef2f0] text-muted">
                        {photo ? <img src={photo.preview} alt="Your photo" className="absolute inset-0 h-full w-full object-cover" /> : <Camera size={24} strokeWidth={1.8} aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 text-sm leading-snug">
                        <strong className="block text-[15px] font-semibold">{photo ? 'Change photo' : 'Add a photo'}</strong>
                        <span className="text-muted">JPG, PNG or WebP, up to 10 MB. You can crop it after choosing.</span>
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          e.target.value = ''
                          pickPhoto(f)
                        }}
                      />
                    </label>
                  </div>
                )}
                {info.fee > 0 && (
                  <div className="flex items-start gap-3 rounded-xl border border-[#f0dfa8] bg-[#fff6e0] p-3.5 text-sm leading-relaxed">
                    <span className="mt-0.5 shrink-0 text-[#7a5200]" aria-hidden="true">
                      <TriangleAlert size={18} strokeWidth={1.8} />
                    </span>
                    <span>
                      <strong className="font-semibold">Application fee: {ghs(info.fee)}.</strong> You pay it after confirming your phone number. Your application is sent once the payment goes through.
                    </span>
                  </div>
                )}
                {error && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-3 text-sm font-medium text-danger">
                    {error}
                  </p>
                )}
                <div className="flex justify-end pt-1">
                  <button type="submit" disabled={busy} className={primary}>
                    {busy ? 'Sending code…' : 'Continue'}
                  </button>
                </div>
              </form>
            )}

            {step === 'verify' && (
              <form noValidate onSubmit={verify} className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-7">
                <div>
                  <h2 className="font-display text-2xl font-bold">Confirm your phone number</h2>
                  <p className="mt-2 text-base leading-relaxed text-muted">
                    We sent a 6-digit code by SMS to <strong className="text-ink">{sentTo?.phone}</strong> and by email to <strong className="break-all text-ink">{sentTo?.email}</strong>. Either one works.
                  </p>
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-[15px] font-medium">Confirmation code</span>
                  <input
                    className={`${field} min-h-[60px] max-w-[320px] text-center font-display text-3xl font-semibold tracking-[0.4em]`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={digits}
                    onChange={(e) => setDigits(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    aria-label="6-digit code"
                    autoFocus
                  />
                </label>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                  <button type="button" disabled={wait > 0} onClick={resend} className="min-h-11 font-semibold text-brand disabled:text-muted">
                    {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
                  </button>
                  <button type="button" onClick={() => go('details')} className="min-h-11 font-semibold text-brand">
                    Change number
                  </button>
                </div>
                {error && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-3 text-sm font-medium text-danger">
                    {error}
                  </p>
                )}
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button type="button" onClick={() => go('details')} className={secondary}>
                    Back
                  </button>
                  <button type="submit" disabled={busy || digits.length !== 6} className={primary}>
                    {busy ? 'Checking…' : 'Confirm and submit'}
                  </button>
                </div>
              </form>
            )}

            {step === 'pay' && (
              <div className="space-y-3 rounded-2xl border border-line bg-white p-6 text-center sm:p-8">
                <h2 className="font-display text-2xl font-bold">Your phone is confirmed</h2>
                <p className="mx-auto max-w-md text-base leading-relaxed text-muted">This event charges an application fee of {ghs(info.fee)}. Payment is not available yet, so your application is saved and the organiser will contact you. Your reference is {reference}.</p>
              </div>
            )}

            {step === 'done' && (
              <div className="flex flex-col items-center gap-3.5 rounded-2xl border border-line bg-white px-5 py-9 text-center sm:px-8">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand text-white">
                  <Check size={32} strokeWidth={3} aria-hidden="true" />
                </span>
                <h2 className="font-display text-[28px] font-bold">Application sent</h2>
                <p className="max-w-md text-base leading-relaxed text-muted">
                  Thank you, {name.trim().split(/\s+/)[0]}. The organiser will review your application. We will text you on <strong className="text-ink">{sentTo?.phone}</strong> as soon as there is a decision.
                </p>
                <div className="mt-1 rounded-xl bg-ground px-5 py-3">
                  <div className="text-xs text-muted">Your reference</div>
                  <div className="font-display text-2xl font-bold tracking-wider">{reference}</div>
                </div>
                <p className="text-[13px] text-muted">Keep this reference in case you need to contact the organiser.</p>
              </div>
            )}
          </>
        )}
      </div>

      {cropSrc && (
        <ImageCropper
          src={cropSrc}
          aspect={1}
          output={{ width: 600, height: 600 }}
          title="Crop photo"
          onCancel={() => {
            URL.revokeObjectURL(cropSrc)
            setCropSrc(null)
          }}
          onDone={(blob) => {
            URL.revokeObjectURL(cropSrc)
            setCropSrc(null)
            if (photo) URL.revokeObjectURL(photo.preview)
            setPhoto({ blob, preview: URL.createObjectURL(blob) })
          }}
        />
      )}
    </div>
  )
}

function Notice({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="mx-auto max-w-[560px] px-4 py-16 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#fff0c7] text-[#7a5200]">{icon}</span>
      <h1 className="mt-4 font-display text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-base leading-relaxed text-muted">{body}</p>
    </div>
  )
}
