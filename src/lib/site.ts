// Settings for the public website. All are optional settings in client/.env.
//   VITE_SITE_URL:         the website's address, e.g. https://ballotpolls.example.com. Used in canonical links and share previews.
//   VITE_SUPPORT_EMAIL:    the address behind Contact > Email.
//   VITE_WHATSAPP_NUMBER:  the number behind Contact > WhatsApp, with country code, digits only (233241234567).
//   VITE_FACEBOOK_URL / VITE_INSTAGRAM_URL: the pages behind the footer's social icons.
//   VITE_USSD_SHORTCODE:   what voters dial, e.g. *713*55#.

export const SITE_NAME = 'BallotPolls'
export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '')
export const absoluteUrl = (path: string) => `${SITE_URL}${path}`

export const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL as string | undefined
const whatsappDigits = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(/\D/g, '')
export const WHATSAPP_URL = whatsappDigits ? `https://wa.me/${whatsappDigits}` : undefined
export const FACEBOOK_URL = (import.meta.env.VITE_FACEBOOK_URL as string | undefined) || 'https://www.facebook.com'
export const INSTAGRAM_URL = (import.meta.env.VITE_INSTAGRAM_URL as string | undefined) || 'https://www.instagram.com'
export const SHORTCODE = import.meta.env.VITE_USSD_SHORTCODE as string | undefined

// Share-preview pictures live in public/og (see the README there). Pages without their own picture use the default.
const OG_FILES = { default: 'banner.jpg', home: 'banner.jpg', events: 'banner.jpg' } as const
export const ogImage = (name: keyof typeof OG_FILES) => absoluteUrl(`/og/${OG_FILES[name]}`)

export const DEFAULT_DESCRIPTION =
  'Run elections, awards and competitions with BallotPolls, an online and USSD voting platform in Ghana. Manage candidates, collect votes and support mobile money payments for eligible events.'

// A candidate's short address, for the QR code on their flyer: /v/<nomination id>. It sends the visitor on to the candidate's
// full page, and stays short so the QR code stays easy to scan.
export const candidateShortUrl = (nominationId: string) => absoluteUrl(`/v/${nominationId}`)
