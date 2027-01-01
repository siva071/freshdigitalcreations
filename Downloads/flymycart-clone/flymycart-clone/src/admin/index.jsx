import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ALargeSmall, BadgePercent, Bell, Box, ChevronDown, ChevronLeft, ChevronRight, CreditCard, DollarSign, FileText, GalleryHorizontal, Globe, Hash, LayoutDashboard, LogOut, MapPin, MessageCircle, Package, PhoneCall, RotateCw, Search, Settings as Gear, Store, Tag, Truck, User, UserRound, Users as UsersIcon, Video } from 'lucide-react'
import { adminApi, AskHost, BusyBar, Button, getToken, input, PanelContext, setToken } from './ui.jsx'
import { Bookings, QuoteRequests } from './shipping.jsx'
import { Coupons, Offers, Payments, Wallets } from './money.jsx'
import { CountryRates, DomesticCarriers, DomesticLeads, DomesticPincodes, DomesticRates, DomesticSettings, Rates, VendorRates, Zones } from './rates.jsx'
import { BannersAdmin, BranchesAdmin, ContactNumbers, GoogleReviews, HeroSlider, ReservedTracking, SocialVideos, TestimonialsAdmin } from './content.jsx'
import { Website } from './website.jsx'
import { BRAND, SHOP } from '../data.js'
import { Dashboard, Settings, Shopza, Users, Vendors } from './people.jsx'
import { SeoPagesAdmin } from './seo.jsx'

const TABS = [
  ['shopza', 'Store', Store, Shopza], ['quotes', 'Quote Requests', MessageCircle, QuoteRequests], ['bookings', 'Bookings', Box, Bookings], ['coupons', 'Coupons', Tag, Coupons], ['offers', 'Offers', Tag, Offers], ['payments', 'Payments', CreditCard, Payments],
  ['wallet', 'Wallet Management', DollarSign, Wallets], ['country-rates', 'Country Rates', BadgePercent, CountryRates], ['rates', 'Rates', DollarSign, Rates], ['vendors', 'Vendors', UsersIcon, Vendors], ['vendor-rates', 'Vendor Rates', DollarSign, VendorRates], ['zones', 'Zone Management', Globe, Zones],
  ['domestic-carriers', 'Domestic Carriers', Truck, DomesticCarriers], ['domestic-rates', 'Domestic Rates', DollarSign, DomesticRates], ['domestic-settings', 'Domestic Settings', Gear, DomesticSettings], ['domestic-pincodes', 'Domestic Pincodes', MapPin, DomesticPincodes], ['domestic-leads', 'Domestic Leads', UserRound, DomesticLeads],
  ['users', 'Users', UsersIcon, Users], ['social-videos', 'Social Videos', Video, SocialVideos], ['seo', 'SEO Pages', FileText, null], ['reserved-tracking', 'Reserved Tracking', Hash, ReservedTracking], ['google-review', 'Google Review', Tag, GoogleReviews], ['testimonial', 'Testimonial', Tag, TestimonialsAdmin],
  ['settings', 'Settings', Gear, Settings], ['dashboard', 'Dashboard', LayoutDashboard, Dashboard], ['banner', 'Banner', LayoutDashboard, BannersAdmin], ['hero-slider', 'Hero Slider', GalleryHorizontal, HeroSlider], ['branches', 'Branches', MapPin, BranchesAdmin], ['contact-numbers', 'Contact Numbers', PhoneCall, ContactNumbers], ['website', 'Website', Globe, Website],
]
const Brand = () => <div className="flex items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-blue-600 text-white"><Package size={28} /></span><div className="leading-tight"><div className="whitespace-nowrap text-xl font-semibold text-slate-900 sm:text-2xl">{BRAND}</div><div className="text-blue-700">Admin Panel</div></div></div>

/** Small menu that closes on outside click or Escape */
function Menu({ open, onClose, children, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const click = e => { if (!ref.current?.parentElement.contains(e.target)) onClose() }
    const key = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', click); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', click); document.removeEventListener('keydown', key) }
  }, [open])
  return open ? <div ref={ref} className={`fade-in absolute top-full z-40 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl ${className}`}>{children}</div> : null
}
const item = 'flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 focus-visible:bg-blue-50 focus-visible:outline-none'

function Login({ onDone }) {
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const login = async e => {
    e.preventDefault(); setBusy(true); setErr('')
    try { setToken((await adminApi('/api/admin/login', { method: 'POST', body: { password } })).access_token); onDone() } catch (x) { setErr(x.message); setBusy(false) }
  }
  return <main className="grid min-h-screen place-items-center bg-slate-50 p-4"><form onSubmit={login} className="w-full max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-lg"><Brand /><label className="block"><span className="mb-1.5 block font-medium text-slate-900">Admin password</span><input type="password" autoComplete="current-password" autoFocus required className={input} value={password} onChange={e => setPassword(e.target.value)} /></label>{err && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{err}</p>}<Button type="submit" busy={busy} className="w-full">Sign in</Button></form></main>
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(Boolean(getToken()))
  useEffect(() => { document.title = `Admin | ${BRAND}`; const out = () => setAuthed(false); window.addEventListener('fmc-admin-signout', out); return () => window.removeEventListener('fmc-admin-signout', out) }, [])
  return authed ? <Shell signOut={() => { setToken(null); setAuthed(false) }} /> : <Login onDone={() => setAuthed(true)} />
}

function Shell({ signOut }) {
  const { section = 'dashboard' } = useParams()
  const navigate = useNavigate()
  const [refresh, setRefresh] = useState(0)
  const [query, setQuery] = useState('')
  const [note, setNote] = useState(null)
  const [me, setMe] = useState({ email: '' })
  const [stats, setStats] = useState(null)
  const [menu, setMenu] = useState('')
  const [q, setQ] = useState('')
  const [found, setFound] = useState(null)
  const nav = useRef(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { let t; const change = e => { clearTimeout(t); if (e.detail) setBusy(true); else t = setTimeout(() => setBusy(false), 400) }; window.addEventListener('fmc-busy', change); return () => { clearTimeout(t); window.removeEventListener('fmc-busy', change) } }, [])
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [section])
  const tab = TABS.find(t => t[0] === section) || TABS.find(t => t[0] === 'dashboard')
  const Page = tab[3]
  const go = (key, text = '') => { setQuery(text); setMenu(''); navigate(`/admin/${key}`) }

  const timer = useRef()
  const toast = useCallback((text, bad = false) => { clearTimeout(timer.current); setNote({ text, bad }); timer.current = setTimeout(() => setNote(null), bad ? 7000 : 3000) }, [])
  useEffect(() => { adminApi('/api/admin/me', { quiet: true }).then(setMe).catch(() => {}) }, [])
  useEffect(() => {
    const load = () => adminApi('/api/admin/stats', { quiet: true }).then(setStats).catch(() => {})
    load()
    const t = setInterval(() => { if (!document.hidden) load() }, 30000)
    return () => clearInterval(t)
  }, [refresh, section])
  useEffect(() => { nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [section])
  useEffect(() => {
    if (q.trim().length < 2) { setFound(null); return }
    let live = true
    const t = setTimeout(() => adminApi(`/api/admin/search?q=${encodeURIComponent(q)}`, { quiet: true }).then(r => { if (live) { setFound(r); setMenu('search') } }).catch(() => {}), 300)
    return () => { live = false; clearTimeout(t) }
  }, [q])

  const alerts = stats ? [['bookings', 'New bookings to confirm', stats.bookings_pending], ['quotes', 'Messages waiting for a reply', stats.enquiries_unhandled], ['vendors', 'Vendors to review', stats.vendor_pending]].filter(a => a[2] > 0) : []
  const panel = useMemo(() => ({ refresh, query, toast }), [refresh, query, toast])
  const slide = d => nav.current?.scrollBy({ left: d * 400, behavior: 'smooth' })
  return <PanelContext.Provider value={panel}><div className="min-h-screen bg-slate-50 text-slate-700">
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3 lg:px-9"><Brand />
        <div className="relative order-last w-full md:order-none md:w-80"><Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" aria-label="Search anything" placeholder="Search anything..." value={q} onChange={e => setQ(e.target.value)} onFocus={() => found && setMenu('search')} className={`${input} bg-slate-50 py-3 pl-12 text-lg`} />
          <Menu open={menu === 'search' && Boolean(found)} onClose={() => setMenu('')} className="left-0 right-0 max-h-96 overflow-y-auto">{found?.length ? found.map((r, i) => <button key={i} type="button" className={item} onClick={() => { go(r.tab, r.q); setQ('') }}><span className="min-w-0"><span className="block truncate text-slate-900">{r.title}</span><span className="block truncate text-sm text-slate-500">{r.sub}</span></span><span className="text-sm text-blue-700">{TABS.find(t => t[0] === r.tab)?.[1]}</span></button>) : <p className="p-4">Nothing found for “{q}”.</p>}</Menu></div>
        <div className="ml-auto flex items-center gap-2 sm:gap-4"><button type="button" aria-label="Refresh" title="Refresh" onClick={() => { setRefresh(r => r + 1) }} className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 sm:block"><RotateCw size={24} className={busy ? 'animate-spin' : ''} /></button>
          <div className="relative"><button type="button" aria-label={`Notifications, ${alerts.length} waiting`} onClick={() => setMenu(menu === 'bell' ? '' : 'bell')} className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100"><Bell size={24} />{alerts.length > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-red-500" />}</button><Menu open={menu === 'bell'} onClose={() => setMenu('')} className="right-0 w-80 max-w-[85vw]">{alerts.length ? alerts.map(([k, t, n]) => <button key={k} type="button" className={item} onClick={() => go(k)}><span>{t}</span><b className="rounded-full bg-red-100 px-2.5 text-red-800">{n}</b></button>) : <p className="p-4">Nothing waiting for you.</p>}</Menu></div>
          <div className="relative"><button type="button" aria-label="Account menu" onClick={() => setMenu(menu === 'me' ? '' : 'me')} className="flex items-center gap-3 rounded-lg p-1 hover:bg-slate-50"><span className="hidden text-right leading-tight lg:block"><span className="block text-lg text-slate-900">Admin</span><span className="block text-slate-600">{me.email}</span></span><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white"><User size={20} /></span><ChevronDown size={18} className="text-slate-400" /></button><Menu open={menu === 'me'} onClose={() => setMenu('')} className="right-0 w-52"><button type="button" className={item} onClick={() => go('settings')}>Settings<Gear size={18} /></button><button type="button" className={`${item} hidden md:flex`} onClick={() => { const small = document.documentElement.classList.toggle('admin-small'); try { localStorage.setItem('admin_size', small ? 'small' : 'normal') } catch { /* storage blocked */ } setMenu('') }}>Change text size<ALargeSmall size={18} /></button><button type="button" className={`${item} text-red-700`} onClick={signOut}>Sign out<LogOut size={18} /></button></Menu></div></div></div>
      <div className="flex items-center border-t border-slate-200 px-1 lg:px-2"><button type="button" aria-label="Earlier tabs" onClick={() => slide(-1)} className="p-2 text-slate-400 hover:text-slate-700"><ChevronLeft size={20} /></button>
        <nav ref={nav} aria-label="Admin sections" className="no-scrollbar flex flex-1 gap-2 overflow-x-auto py-2.5" style={{ scrollbarWidth: 'none' }}>{TABS.map(([k, t, Icon]) => <button key={k} type="button" aria-current={k === tab[0] ? 'page' : undefined} onClick={() => go(k)} className={`flex shrink-0 items-center gap-2.5 rounded-lg px-4 py-2.5 text-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${k === tab[0] ? 'bg-blue-100 text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}><Icon size={20} />{k === 'shopza' ? `${SHOP} Store` : t}</button>)}</nav>
        <button type="button" aria-label="More tabs" onClick={() => slide(1)} className="p-2 text-slate-400 hover:text-slate-700"><ChevronRight size={20} /></button></div>
    </header>
    <main className="admin-main space-y-7 p-4 lg:p-8">{me.reset_mode && <p className="rounded-lg bg-amber-100 p-4 text-amber-900">Password reset mode is on. Remove ADMIN_PASSWORD_RESET in Vercel and redeploy, then choose a new password in Settings.</p>}{Page ? <Page key={`${tab[0]}|${query}`} go={go} email={me.email} /> : <SeoPagesAdmin key={refresh} adminApi={adminApi} />}</main>
    <AskHost /><BusyBar />
    {note && <div role="status" key={note.text} className={`toast-in fixed bottom-6 left-1/2 z-[60] max-w-[90vw] -translate-x-1/2 whitespace-pre-line rounded-xl px-6 py-3.5 font-medium text-white shadow-xl ${note.bad ? 'bg-red-700' : 'bg-slate-900'}`}>{note.text}</div>}
  </div></PanelContext.Provider>
}
