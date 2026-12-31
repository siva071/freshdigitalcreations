import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { isLoggedIn, setToken } from './lib/api.js'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { styled } from 'goober'
import { Phone, MessageCircle, Menu, X, Globe, ChevronDown, MapPin, Mail, Star, Truck, ShieldCheck, Zap, Headset, PackageSearch, Plane } from 'lucide-react'
import { PHONE, EMAIL, BRANCHES, COUNTRIES, CATEGORIES, waLink } from './data.js'

// goober (CSS-in-JS, as detected on the original site) used for small styled primitives
const Badge = styled('span')`
  display:inline-flex;align-items:center;gap:6px;background:#fdf100;color:#07122e;
  font-weight:800;font-size:12px;padding:5px 12px;border-radius:999px;letter-spacing:.02em;`
export { Badge }

export const Fade = ({ children, delay = 0, className }) => {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: .55, delay }}>{children}</motion.div>
}

// Counts up to a real number when it scrolls into view. Reduced motion shows the final number at once.
export function Counter({ value, suffix = '', className }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!inView) return
    if (reduce) { setN(value); return }
    let frame
    const start = performance.now()
    const tick = now => {
      const k = Math.min(1, (now - start) / 1100)
      setN(Math.round(value * (1 - Math.pow(1 - k, 3))))
      if (k < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [inView, value, reduce])
  return <span ref={ref} className={className}>{n}{suffix}</span>
}

// Sticky action bar on phones. Desktop keeps the header and the WhatsApp button.
export function MobileActionBar() {
  return (
    <nav aria-label="Quick actions" className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur border-t shadow-[0_-6px_24px_rgba(7,18,46,0.12)]">
      <div className="grid grid-cols-3 text-center text-[13px] font-extrabold text-navy">
        <Link to="/shipping_rate" className="py-3 active:bg-blue-50">Get a quote</Link>
        <Link to="/track" className="py-3 border-x active:bg-blue-50">Track</Link>
        <a href={waLink()} target="_blank" rel="noreferrer" className="py-3 text-wa active:bg-green-50">WhatsApp</a>
      </div>
    </nav>
  )
}

export function Header() {
  const [open, setOpen] = useState(false)
  const [loggedIn, setLoggedIn] = useState(isLoggedIn())
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => { setLoggedIn(isLoggedIn()) }, [location.pathname])
  const logout = () => { setToken(null); setLoggedIn(false); setOpen(false); navigate('/') }
  const [servicesOpen, setServicesOpen] = useState(false)
  const nav = [['Home','/'],['Shipping rate','/shipping_rate'],['Shopza','/shopza'],['Offers','/offers'],['Videos','/social'],['Blog','/blog']]
  return (
    <header className="sticky top-0 z-50 shadow-md">
      <div className="bg-amber-400 text-navy text-center text-xs sm:text-sm font-extrabold px-3 py-1.5">
        Demo site - features and rates are not live
      </div>
      <div className="bg-navy text-white text-[13px]">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap gap-x-5 gap-y-1 items-center justify-between">
          <div className="flex gap-5 flex-wrap"><span className="font-semibold">International and domestic courier from Bengaluru</span></div>
          <div className="flex gap-4 items-center">
            <a className="flex items-center gap-1 font-bold" href={`tel:${PHONE.replace(/\s/g,'')}`}><Phone size={14}/>{PHONE}</a>
            <Link to="/track" className="hidden md:inline hover:text-sun">Track a shipment</Link>
          </div>
        </div>
      </div>
      <div className="bg-white">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0" aria-label="Home">
            <span className="block text-navy text-xl sm:text-2xl font-black leading-none">
              Fly<span className="text-brand">My</span>Cart
            </span>
          </Link>
          <nav className="hidden lg:flex gap-7 font-semibold text-navy">
            {nav.map(([t, to]) => <NavLink key={t} to={to} className={({isActive}) => `pb-1 border-b-2 transition ${isActive ? 'text-brand border-brand' : 'border-transparent hover:text-brand'}`}>{t}</NavLink>)}
            <div className="relative">
              <button type="button" className="flex items-center gap-1 hover:text-brand" aria-expanded={servicesOpen} onClick={() => setServicesOpen(v => !v)}>Services<ChevronDown size={14}/></button>
              {servicesOpen && <div className="absolute right-0 mt-3 w-64 rounded-2xl border bg-white p-2 shadow-xl">
                <Link to="/shipping_rate" onClick={() => setServicesOpen(false)} className="block rounded-xl px-4 py-3 hover:bg-slate-50">International courier</Link>
                <Link to="/domestic-quote" onClick={() => setServicesOpen(false)} className="block rounded-xl px-4 py-3 hover:bg-slate-50">Domestic courier</Link>
                <Link to="/shopza" onClick={() => setServicesOpen(false)} className="block rounded-xl px-4 py-3 hover:bg-slate-50">Shopza shopping</Link>
              </div>}
            </div>
          </nav>
          <div className="hidden lg:flex gap-3">
            {loggedIn ? (<>
              <Link to="/profile" className="btn border-2 border-navy text-navy !py-2">My account</Link>
              <button type="button" onClick={logout} className="btn bg-sun text-navy !py-2">Logout</button>
            </>) : (<>
              <Link to="/signin" className="btn border-2 border-navy text-navy !py-2">Sign in</Link>
              <Link to="/signup" className="btn bg-sun text-navy !py-2">Create account</Link>
            </>)}
          </div>
          <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
        </div>
        {open && <nav className="lg:hidden px-4 pb-4 flex flex-col gap-3 font-semibold text-navy">
          {nav.map(([t,to]) => <Link key={t} to={to} onClick={() => setOpen(false)}>{t}</Link>)}
          <Link to="/shipping_rate" onClick={() => setOpen(false)}>International courier</Link>
          <Link to="/domestic-quote" onClick={() => setOpen(false)}>Domestic courier</Link>
          {loggedIn ? (<>
            <Link to="/profile" onClick={() => setOpen(false)}>My account</Link>
            <button type="button" onClick={logout} className="text-left">Logout</button>
          </>) : (<>
            <Link to="/signin" onClick={() => setOpen(false)}>Sign in</Link>
            <Link to="/signup" onClick={() => setOpen(false)}>Create account</Link>
          </>)}
        </nav>}
      </div>
    </header>
  )
}

export function Footer() {
  const [branch, setBranch] = useState(0)
  return (
    <footer className="bg-navy text-slate-200 mt-0">
      <div className="max-w-7xl mx-auto px-4 py-14 grid md:grid-cols-4 gap-10">
        <div>
          <div className="text-white text-2xl font-black mb-4">Fly<span className="text-sun">My</span>Cart</div>
          <p className="text-sm leading-relaxed">We book courier shipments from Bengaluru on DHL, FedEx, UPS and Aramex. We have 7 branches in the city. Call {PHONE} for a price.</p>
          <div className="flex gap-2 mt-4 text-xs font-bold"><span className="bg-white/10 rounded-full px-3 py-1">DHL</span><span className="bg-white/10 rounded-full px-3 py-1">FedEx</span><span className="bg-white/10 rounded-full px-3 py-1">UPS</span><span className="bg-white/10 rounded-full px-3 py-1">Aramex</span></div>
        </div>
        <div><h4 className="text-white font-extrabold mb-4">Quick links</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/shipping_rate">Get a quote</Link></li><li><Link to="/track">Track a shipment</Link></li>
            <li><Link to="/profile">My account</Link></li><li><Link to="/blog">Courier guides</Link></li><li><Link to="/courier-from-bangalore-to-usa">Courier Bangalore to USA</Link></li><li><Link to="/courier-from-bangalore-to-uae">Courier Bangalore to UAE</Link></li><li><Link to="/terms">Terms and conditions</Link></li><li><Link to="/privacy">Privacy policy</Link></li>
          </ul></div>
        <div><h4 className="text-white font-extrabold mb-4">Services</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/shipping_rate">International courier</Link></li><li><Link to="/domestic-quote">Domestic courier</Link></li>
            <li><Link to="/shopza">Shopza shopping</Link></li><li><Link to="/offers">Offers</Link></li>
            <li><Link to="/track">Package tracking</Link></li>
          </ul></div>
        <div><h4 className="text-white font-extrabold mb-4">Contact us</h4>
          <p className="text-sm flex gap-2"><Mail size={16}/><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
          <p className="text-sm mt-2">India</p>
          <p className="text-sm flex gap-2 mt-1"><Phone size={16}/>{PHONE}</p>
          <a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-wa text-white mt-4 !py-2 text-sm"><MessageCircle size={16}/>WhatsApp</a>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-10">
          <h4 className="text-white font-extrabold text-xl">Our branches in Bengaluru <span className="text-sun text-sm align-middle">7 locations</span></h4>
          <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-8 mt-6 items-start">
            <div className="grid gap-2 lg:grid-cols-2 content-start">
              {BRANCHES.map(([name, addr], i) => (
                <button key={name} onClick={() => setBranch(i)} className={`w-full text-left rounded-xl p-3 border transition hover:-translate-y-0.5 hover:border-sun focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun ${branch===i ? 'bg-white text-navy border-sun' : 'bg-white/5 border-white/10'}`}>
                  <b className="flex items-center gap-1.5 text-sm"><MapPin size={14}/>{name}</b>
                  <span className="block text-xs mt-0.5 opacity-80 leading-snug">{addr}</span>
                  <span className="block text-xs mt-0.5">+91 9945786417 · {EMAIL}</span>
                  <span className="text-brand font-bold text-xs">{branch===i ? 'Shown on the map' : 'Show on the map'}</span>
                </button>))}
            </div>
            {/* Google Maps keyless embed for the selected branch */}
            <iframe title="Branch map" loading="lazy" className="w-full h-[420px] lg:h-full lg:min-h-[440px] rounded-3xl border-0 lg:sticky lg:top-24"
              src={`https://www.google.com/maps?q=${encodeURIComponent(BRANCHES[branch][1])}&output=embed`} />
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-sm">
        © 2026 GoViaFly Cargo and Logistics Pvt Ltd. All rights reserved. · <Link to="/terms" className="underline">Terms</Link> · <Link to="/privacy" className="underline">Privacy</Link> · <Link to="/admin" className="underline">Admin</Link>
      </div>
    </footer>
  )
}

export function WhatsAppFloat() {
  return <a href={waLink()} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
    className="fixed bottom-20 lg:bottom-4 right-4 z-50 bg-wa text-white rounded-full shadow-lg p-3 sm:px-4 sm:py-3 flex items-center justify-center gap-2 font-extrabold">
    <MessageCircle size={18}/><span className="hidden sm:inline text-sm">WhatsApp</span></a>
}

export function QuoteWidget({ compact = false }) {
  const [country, setCountry] = useState('United States')
  const [cat, setCat] = useState(CATEGORIES[0])
  const [weight, setWeight] = useState(2)
  const nav = useNavigate()
  return (
    <form className="card p-6 text-navy" onSubmit={e => { e.preventDefault(); nav(`/shipping_rate?country=${encodeURIComponent(country)}&category=${encodeURIComponent(cat)}&weight=${weight}`) }}>
      <div className="flex items-center justify-between"><h3 className="font-extrabold text-lg flex gap-2 items-center"><Plane className="text-brand"/>Compare DHL, FedEx, UPS and Aramex rates</h3></div>
      <label className="block mt-4 text-sm font-bold">Pickup from</label>
      <div className="input flex justify-between"><span>India. Bengaluru has 7 branches.</span><span className="text-wa font-bold text-sm">Free pickup in Bengaluru</span></div>
      <label className="block mt-4 text-sm font-bold">Destination country</label>
      <select className="input" value={country} onChange={e => setCountry(e.target.value)}>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select>
      <p className="text-xs text-slate-500 mt-1">The carrier flies the parcel after we dispatch it.</p>
      <label className="block mt-4 text-sm font-bold">What are you shipping?</label>
      <div className="flex flex-wrap gap-2 mt-1">{CATEGORIES.map(c => (
        <button type="button" key={c} onClick={() => setCat(c)} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold border transition hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${cat===c ? 'bg-navy text-white' : 'bg-slate-50'}`}>{c}</button>))}</div>
      <p className="text-xs text-slate-500 mt-1">We check the category against customs rules before pickup.</p>
      <label className="block mt-4 text-sm font-bold">Weight in kg, about</label>
      <div className="flex items-center gap-3">
        <button type="button" className="w-10 h-10 rounded-full bg-slate-100 font-black" onClick={() => setWeight(Math.max(0.5, +(weight-0.5).toFixed(1)))}>−</button>
        <input type="number" step="0.5" min="0.5" className="input text-center font-extrabold" value={weight} onChange={e => setWeight(+e.target.value || 0.5)} />
        <button type="button" className="w-10 h-10 rounded-full bg-slate-100 font-black" onClick={() => setWeight(+(weight+0.5).toFixed(1))}>+</button>
      </div>
      <p className="text-xs text-slate-500 mt-1">We re-weigh the parcel at pickup, in front of you.</p>
      {!compact && <div className="flex flex-wrap gap-2 mt-2 items-center text-sm"><span className="text-slate-500">Popular weights:</span>
        {[1,2,5,10,15,20].map(w => <button type="button" key={w} onClick={() => setWeight(w)} className="rounded-full bg-blue-50 text-brand font-bold px-3 py-1">{w} kg</button>)}</div>}
      <button className="btn bg-brand text-white w-full mt-5 text-base">Compare carrier rates</button>
    </form>
  )
}

export const TrustRow = () => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
    {[[Zap,'Express options','2 to 5 working days on many routes'],[ShieldCheck,'Packed and weighed','We re-weigh at pickup'],[Truck,'Prices by weight','Each carrier price on one page'],[Headset,'Help on WhatsApp','Message us for a price']].map(([Icon,t,s]) => (
      <div key={t} className="card p-5 flex gap-3 items-center hover:-translate-y-1 hover:shadow-xl transition"><span className="bg-blue-50 text-brand rounded-2xl p-3"><Icon/></span><span><b className="block text-navy">{t}</b><span className="text-sm text-slate-500">{s}</span></span></div>))}
  </div>
)

export const Stars = ({ n = 5 }) => <span className="flex text-amber-400">{Array.from({length:n}).map((_,i) => <Star key={i} size={16} fill="currentColor"/>)}</span>
export { PackageSearch }
