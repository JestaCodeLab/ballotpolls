import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { BarChart3, ChevronDown, LayoutGrid, LogOut, Mail, Menu, Settings, X } from 'lucide-react'
import WhatsAppIcon from './WhatsAppIcon'
import { FacebookIcon, InstagramIcon } from './SocialIcons'
import { Logo } from '../Layout'
import { useAuth } from '../../store/auth'
import { useNotifications } from '../../store/notifications'
import { Avatar } from '../ui'
import { useDismiss } from '../../lib/useDismiss'
import { FACEBOOK_URL, INSTAGRAM_URL, SUPPORT_EMAIL, WHATSAPP_URL } from '../../lib/site'
import { SOLUTIONS } from '../../lib/solutions'

const link = 'inline-flex min-h-11 items-center rounded-[10px] px-3.5 text-[15px] hover:bg-ground'
const mobileLink = ({ isActive }: { isActive: boolean }) => `flex min-h-12 items-center rounded-[10px] px-3 text-base ${isActive ? 'bg-brand-tint font-semibold text-[#0b5a43]' : 'text-ink'}`
const linkOn = ({ isActive }: { isActive: boolean }) => `${link} ${isActive ? 'bg-brand-tint font-semibold text-[#0b5a43] hover:bg-brand-tint' : 'text-ink'}`

// The public website's frame: header with Home, a Solutions menu, Events, Verify payment and a Contact menu, and a footer. Pages go in the middle.
export default function SiteLayout() {
  const user = useAuth((s) => s.user)
  const { pathname } = useLocation()

  const [menuOpen, setMenuOpen] = useState(false)

  // Each new page starts at the top, and the phone menu closes.
  useEffect(() => {
    window.scrollTo(0, 0)
    setMenuOpen(false)
  }, [pathname])
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <div className="flex min-h-screen flex-col bg-ground">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-white focus:px-4 focus:py-3 focus:font-semibold">
        Skip to content
      </a>
      <header className="relative border-b border-line bg-white">
        <div className="mx-auto flex min-h-16 max-w-[1320px] items-center justify-between gap-3 px-4 md:min-h-[76px] md:gap-6 md:px-8">
          <Link to="/" aria-label="BallotPolls home" className="text-ink">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden flex-wrap items-center gap-1 md:flex">
            <NavLink to="/" end className={linkOn}>
              Home
            </NavLink>
            <SolutionsMenu />
            <NavLink to="/events" className={linkOn}>
              Events
            </NavLink>
            <NavLink to="/verify" className={linkOn}>
              Verify payment
            </NavLink>
            <ContactMenu />
          </nav>
          <div className="flex items-center gap-1.5 md:gap-2">
            {user ? (
              <SiteProfileMenu />
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Link to="/login" className="inline-flex min-h-11 items-center rounded-[10px] px-4 text-[15px] font-semibold text-ink hover:bg-ground">
                  Sign in
                </Link>
                <Link to="/register" className="inline-flex min-h-11 items-center rounded-[10px] bg-brand px-5 text-[15px] font-semibold text-white hover:bg-brand-dark">
                  Register
                </Link>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              className="flex h-11 w-11 items-center justify-center rounded-[10px] text-ink hover:bg-ground md:hidden"
            >
              {menuOpen ? <X size={22} strokeWidth={1.8} aria-hidden="true" /> : <Menu size={22} strokeWidth={1.8} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Phones: the same links in a panel under the header. */}
        {menuOpen && (
          <div id="mobile-nav" className="absolute inset-x-0 top-full z-40 border-t border-line bg-white px-4 pb-5 pt-2 shadow-xl shadow-ink/10 md:hidden">
            <nav aria-label="Mobile" className="flex flex-col">
              <NavLink to="/" end className={mobileLink}>
                Home
              </NavLink>
              <div className="mt-1 border-t border-line pt-2">
                <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Solutions</div>
                {SOLUTIONS.map((s) => (
                  <NavLink key={s.slug} to={`/solutions/${s.slug}`} className={mobileLink}>
                    <s.icon size={18} strokeWidth={1.8} aria-hidden="true" className="mr-3 text-brand" />
                    {s.name}
                  </NavLink>
                ))}
              </div>
              <div className="mt-1 border-t border-line pt-2">
                <NavLink to="/events" className={mobileLink}>
                  Events
                </NavLink>
                <NavLink to="/verify" className={mobileLink}>
                  Verify payment
                </NavLink>
              </div>
              {(SUPPORT_EMAIL || WHATSAPP_URL) && (
                <div className="mt-2 border-t border-line pt-2">
                  <div className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Contact</div>
                  {SUPPORT_EMAIL && (
                    <a href={`mailto:${SUPPORT_EMAIL}`} className="flex min-h-12 items-center gap-3 rounded-[10px] px-3 text-base text-ink">
                      <Mail size={18} strokeWidth={1.8} aria-hidden="true" className="text-brand" />
                      Email
                    </a>
                  )}
                  {WHATSAPP_URL && (
                    <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center gap-3 rounded-[10px] px-3 text-base text-ink">
                      <WhatsAppIcon size={18} className="text-[#25D366]" />
                      WhatsApp
                    </a>
                  )}
                </div>
              )}
            </nav>
            {!user && (
              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-4">
                <Link to="/login" className="inline-flex min-h-12 items-center justify-center rounded-[10px] border border-field text-base font-semibold text-ink">
                  Sign in
                </Link>
                <Link to="/register" className="inline-flex min-h-12 items-center justify-center rounded-[10px] bg-brand text-base font-semibold text-white">
                  Register
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-ink text-[#b7c7bf]">
        <div className="mx-auto max-w-[1320px] px-5 pb-8 pt-12 md:px-8">
          <div className="flex flex-wrap justify-between gap-8">
            <div className="max-w-sm">
              <div className="text-white">
                <Logo />
              </div>
              <p className="mt-3.5 text-[15px] leading-relaxed">Create your event, add candidates or nominees, and let people vote online or by dialling a USSD shortcode on their mobile phones. Track votes and see results as your event progresses.</p>
            </div>
            <nav aria-label="Solutions" className="flex flex-col gap-2 text-[15px]">
              <span className="text-[13px] font-semibold uppercase tracking-wider text-[#a9bbb3]">Solutions</span>
              {SOLUTIONS.map((s) => (
                <Link key={s.slug} to={`/solutions/${s.slug}`} className="text-[#e8efeb] hover:underline">
                  {s.name}
                </Link>
              ))}
            </nav>
            <nav aria-label="Quick links" className="flex flex-col gap-2 text-[15px]">
              <span className="text-[13px] font-semibold uppercase tracking-wider text-[#a9bbb3]">Quick links</span>
              <Link to="/" className="text-[#e8efeb] hover:underline">Home</Link>
              <Link to="/events" className="text-[#e8efeb] hover:underline">Events</Link>
              <Link to="/verify" className="text-[#e8efeb] hover:underline">Verify payment</Link>
              <Link to="/login" className="text-[#e8efeb] hover:underline">Sign in</Link>
              <Link to="/register" className="text-[#e8efeb] hover:underline">Register</Link>
            </nav>
            {(SUPPORT_EMAIL || WHATSAPP_URL) && (
              <div className="flex flex-col gap-2 text-[15px]">
                <span className="text-[13px] font-semibold uppercase tracking-wider text-[#a9bbb3]">Connect with us</span>
                {SUPPORT_EMAIL && (
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex items-center gap-2.5 text-[#e8efeb] hover:underline">
                    <Mail size={18} strokeWidth={1.8} aria-hidden="true" />
                    Email us
                  </a>
                )}
                {WHATSAPP_URL && (
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 text-[#e8efeb] hover:underline">
                    <WhatsAppIcon size={18} />
                    WhatsApp
                  </a>
                )}
              </div>
            )}
          </div>
          <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5 text-[13px]">
            <div>
              Developed by{' '}
              <a href="https://jestadigitalsolutions.com" target="_blank" rel="noopener noreferrer" className="text-[#e8efeb] hover:underline">
                Jesta Digital Solutions
              </a>
            </div>
            <div className="flex items-center gap-1">
              <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" aria-label="BallotPolls on Facebook" className="flex h-11 w-11 items-center justify-center rounded-full text-[#e8efeb] hover:bg-white/10">
                <FacebookIcon size={20} />
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="BallotPolls on Instagram" className="flex h-11 w-11 items-center justify-center rounded-full text-[#e8efeb] hover:bg-white/10">
                <InstagramIcon size={20} />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

interface MenuItem {
  key: string
  // An in-app route, or an outside address.
  to?: string
  href?: string
  external?: boolean
  icon: ReactNode
  title: string
  body?: string
}

// A header link that opens a small menu: arrow keys move between items, Escape closes and returns to the trigger.
function NavDropdown({ label, items, active = false, width = 'w-56', align = 'left' }: { label: string; items: MenuItem[]; active?: boolean; width?: string; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, wrap, close)

  useEffect(() => {
    if (open) wrap.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
  }, [open])

  const onKey = (e: KeyboardEvent) => {
    const nodes = Array.from(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const i = nodes.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      nodes[(i + 1) % nodes.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      nodes[(i - 1 + nodes.length) % nodes.length]?.focus()
    } else if (e.key === 'Escape') {
      close()
      trigger.current?.focus()
    } else if (e.key === 'Tab') close()
  }

  const row = 'flex items-start gap-3 rounded-[10px] px-3 py-2.5 text-[15px] text-ink hover:bg-ground focus-visible:bg-ground focus-visible:outline-none'
  const inner = (it: MenuItem) => (
    <>
      <span className="mt-0.5 shrink-0 text-brand">{it.icon}</span>
      <span className="min-w-0">
        <span className="block font-semibold leading-snug">{it.title}</span>
        {it.body && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{it.body}</span>}
      </span>
    </>
  )
  return (
    <div ref={wrap} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${link} gap-1.5 ${active ? 'bg-brand-tint font-semibold text-[#0b5a43] hover:bg-brand-tint' : 'text-ink'}`}
      >
        {label}
        <ChevronDown size={16} strokeWidth={2} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div role="menu" aria-label={label} onKeyDown={onKey} className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} top-full z-40 mt-2 ${width} max-w-[80vw] rounded-[14px] border border-line bg-white p-1.5 shadow-xl shadow-ink/15`}>
          {items.map((it) =>
            it.to ? (
              <Link key={it.key} role="menuitem" to={it.to} onClick={close} className={row}>
                {inner(it)}
              </Link>
            ) : (
              <a key={it.key} role="menuitem" href={it.href} {...(it.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} onClick={close} className={row}>
                {inner(it)}
              </a>
            ),
          )}
        </div>
      )}
    </div>
  )
}

// "Solutions": one page for each kind of organiser.
function SolutionsMenu() {
  const { pathname } = useLocation()
  const items: MenuItem[] = SOLUTIONS.map((s) => ({ key: s.slug, to: `/solutions/${s.slug}`, icon: <s.icon size={20} strokeWidth={1.8} aria-hidden="true" />, title: s.name, body: s.blurb }))
  return <NavDropdown label="Solutions" items={items} active={pathname.startsWith('/solutions')} width="w-80" />
}

// "Contact" with a small menu: email and WhatsApp. An option only shows if its setting is filled in; with neither, the
// whole menu is left out rather than showing a dead button.
function ContactMenu() {
  const items: MenuItem[] = []
  if (SUPPORT_EMAIL) items.push({ key: 'email', href: `mailto:${SUPPORT_EMAIL}`, icon: <Mail size={18} strokeWidth={1.8} aria-hidden="true" />, title: 'Email' })
  if (WHATSAPP_URL) items.push({ key: 'whatsapp', href: WHATSAPP_URL, external: true, icon: <WhatsAppIcon size={18} className="text-[#25D366]" />, title: 'WhatsApp' })
  if (!items.length) return null
  return <NavDropdown label="Contact" items={items} width="w-56" align="right" />
}

// For someone who is signed in: their name and picture, opening a menu back into the account (dashboard, live results,
// settings) and a way to sign out, without leaving the public website.
function SiteProfileMenu() {
  const user = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const resetNotifications = useNotifications((s) => s.reset)
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, wrap, close)

  useEffect(() => {
    if (open) wrap.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
  }, [open])

  if (!user) return null

  const onKey = (e: KeyboardEvent) => {
    const items = Array.from(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const i = items.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(i + 1) % items.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(i - 1 + items.length) % items.length]?.focus()
    } else if (e.key === 'Escape') {
      close()
      trigger.current?.focus()
    } else if (e.key === 'Tab') close()
  }

  const row = 'flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left text-[15px] text-ink hover:bg-ground focus:bg-ground focus:outline-none'
  const icon = 'text-muted'
  const links = [
    { to: '/dashboard', label: 'Dashboard', Icon: LayoutGrid },
    { to: '/results', label: 'Live results', Icon: BarChart3 },
    { to: '/settings', label: 'Settings', Icon: Settings },
  ]

  return (
    <div ref={wrap} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${user.name}`}
        onClick={() => setOpen((o) => !o)}
        className={`flex min-h-11 items-center gap-2.5 rounded-[10px] py-0 pl-1.5 pr-2 text-left ${open ? 'bg-brand-tint' : 'hover:bg-ground'}`}
      >
        <Avatar name={user.name} size={34} />
        <span className="hidden text-sm font-semibold sm:block">{user.firstName || user.name}</span>
        <ChevronDown size={16} strokeWidth={2} aria-hidden="true" className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div role="menu" aria-label="Account" onKeyDown={onKey} className="absolute right-0 top-full z-40 mt-2 w-72 overflow-hidden rounded-[14px] border border-line bg-white shadow-xl shadow-ink/15">
          <div className="flex items-center gap-3 border-b border-[#eef2f0] px-[18px] py-4">
            <Avatar name={user.name} size={44} />
            <div className="min-w-0">
              <div className="truncate text-[15px] font-semibold">{user.name}</div>
              <div className="truncate text-[13px] text-muted">{user.email}</div>
            </div>
          </div>
          <div className="p-1.5">
            {links.map(({ to, label, Icon }) => (
              <Link key={to} role="menuitem" to={to} onClick={close} className={row}>
                <Icon size={18} strokeWidth={1.8} aria-hidden="true" className={icon} />
                {label}
              </Link>
            ))}
          </div>
          <div className="border-t border-[#eef2f0] p-1.5">
            <button
              role="menuitem"
              type="button"
              onClick={async () => {
                close()
                await logout()
                resetNotifications()
              }}
              className={`${row} font-semibold text-danger`}
            >
              <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
