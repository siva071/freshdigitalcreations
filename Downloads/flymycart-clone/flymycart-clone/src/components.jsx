import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { styled } from 'goober'
import { Phone, MessageCircle, Menu, X, Globe, ChevronDown, MapPin, Mail, Star, Truck, ShieldCheck, Zap, Headset, PackageSearch, Plane } from 'lucide-react'
import { PHONE, EMAIL, BRANCHES, COUNTRIES, CATEGORIES, waLink } from './data.js'

// goober (CSS-in-JS, as detected on the original site) used for small styled primitives
const Badge = styled('span')`
  display:inline-flex;align-items:center;gap:6px;background:#fdf100;color:#07122e;
  font-weight:800;font-size:12px;padding:5px 12px;border-radius:999px;letter-spacing:.02em;`
export { Badge }

export const Fade = ({ children, delay = 0, className }) => (
  <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .55, delay }}>{children}</motion.div>
)

export function Header() {
  const [open, setOpen] = useState(false)
  const nav = [['Home','/'],['Shipping Rate','/shipping_rate'],['Shopza','/shopza'],['Services','/#services'],['Offers','/offers'],['Blog','/social']]
  return (
    <header className="sticky top-0 z-50 shadow-md">
      <div className="bg-navy text-white text-[13px]">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap gap-x-5 gap-y-1 items-center justify-between">
          <div className="flex gap-5 flex-wrap"><span className="font-semibold">International &amp; Domestic Courier</span><span className="hidden sm:inline">Ship to 240+ Countries</span><span className="hidden md:inline">Trusted by 15,000+ Customers</span></div>
          <div className="flex gap-4 items-center">
            <a className="flex items-center gap-1 font-bold" href={`tel:${PHONE.replace(/\s/g,'')}`}><Phone size={14}/>{PHONE}</a>
            <a className="hidden sm:flex items-center gap-1 text-green-300 font-semibold" href={waLink()} target="_blank" rel="noreferrer"><MessageCircle size={14}/>Chat on WhatsApp</a>
            <Link to="/track" className="hidden md:inline">Help &amp; Support</Link>
            <Link to="/vendor" className="hidden md:inline">Vendor Login</Link>
            <span className="hidden md:flex items-center gap-1"><Globe size={14}/>English<ChevronDown size={12}/></span>
          </div>
        </div>
      </div>
      <div className="bg-white">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <img src="/images/logo.webp" alt="Fly My Cart International Courier" className="h-11 w-auto rounded-lg bg-navy object-contain" fetchPriority="high" />
            <span className="leading-tight"><b className="text-navy text-lg block">Fly My Cart</b><span className="text-xs text-slate-500 font-semibold">INTERNATIONAL COURIER</span></span>
          </Link>
          <nav className="hidden lg:flex gap-7 font-semibold text-navy">
            {nav.map(([t, to]) => <NavLink key={t} to={to} className={({isActive}) => isActive ? 'text-brand' : 'hover:text-brand'}>{t}</NavLink>)}
          </nav>
          <div className="hidden lg:flex gap-3">
            <Link to="/signin" className="btn border-2 border-navy text-navy !py-2">Sign In</Link>
            <Link to="/signup" className="btn bg-sun text-navy !py-2">Sign Up</Link>
          </div>
          <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
        </div>
        {open && <nav className="lg:hidden px-4 pb-4 flex flex-col gap-3 font-semibold text-navy">
          {nav.map(([t,to]) => <Link key={t} to={to} onClick={() => setOpen(false)}>{t}</Link>)}
          <Link to="/signin" onClick={() => setOpen(false)}>Sign In</Link>
          <Link to="/signup" onClick={() => setOpen(false)}>Sign Up</Link>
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
          <img src="/images/logo.webp" alt="Fly My Cart International Courier" className="h-12 rounded-lg mb-4" loading="lazy" />
          <p className="text-sm leading-relaxed">Your trusted partner for international shipping. Fast, secure, and reliable delivery worldwide since 2020.</p>
          <div className="flex gap-2 mt-4 text-xs font-bold"><span className="bg-white/10 rounded-full px-3 py-1">DHL</span><span className="bg-white/10 rounded-full px-3 py-1">FedEx</span><span className="bg-white/10 rounded-full px-3 py-1">UPS</span><span className="bg-white/10 rounded-full px-3 py-1">Aramex</span></div>
        </div>
        <div><h4 className="text-white font-extrabold mb-4">Quick Links</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/shipping_rate">Get Quote</Link></li><li><Link to="/track">Track Shipment</Link></li>
            <li><Link to="/profile">My Account</Link></li><li><Link to="/terms">Terms &amp; Conditions</Link></li><li><Link to="/privacy">Privacy Policy</Link></li>
          </ul></div>
        <div><h4 className="text-white font-extrabold mb-4">Services</h4>
          <ul className="space-y-2 text-sm">
            <li><Link to="/shipping_rate">Express Delivery</Link></li><li><Link to="/shipping_rate">Standard Shipping</Link></li>
            <li><Link to="/shipping_rate">International Courier</Link></li><li><Link to="/domestic-quote">Domestic Courier</Link></li>
            <li><Link to="/track">Package Tracking</Link></li>
          </ul></div>
        <div><h4 className="text-white font-extrabold mb-4">Contact Us</h4>
          <p className="text-sm flex gap-2"><Mail size={16}/><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
          <p className="text-sm mt-2">India</p>
          <p className="text-sm flex gap-2 mt-1"><Phone size={16}/>{PHONE}</p>
          <a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-wa text-white mt-4 !py-2 text-sm"><MessageCircle size={16}/>WhatsApp</a>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-10">
          <h4 className="text-white font-extrabold text-xl">Our Branches <span className="text-sun text-sm align-middle">7 locations</span></h4>
          <div className="grid lg:grid-cols-2 gap-8 mt-6">
            <div className="space-y-3 max-h-[420px] overflow-auto pr-2">
              {BRANCHES.map(([name, addr], i) => (
                <button key={name} onClick={() => setBranch(i)} className={`w-full text-left rounded-2xl p-4 border ${branch===i ? 'bg-white text-navy border-sun' : 'bg-white/5 border-white/10'}`}>
                  <b className="flex items-center gap-2"><MapPin size={16}/>{name}</b>
                  <span className="block text-sm mt-1 opacity-80">{addr}</span>
                  <span className="block text-sm mt-1">+91 9945786417 · {EMAIL}</span>
                  <span className="text-brand font-bold text-sm">Show on map · Directions</span>
                </button>))}
            </div>
            {/* Google Maps keyless embed for the selected branch */}
            <iframe title="Branch map" loading="lazy" className="w-full h-[420px] rounded-3xl border-0"
              src={`https://www.google.com/maps?q=${encodeURIComponent(BRANCHES[branch][1])}&output=embed`} />
          </div>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 text-center text-sm">
        © 2026 GoViaFly Cargo and Logistics Pvt Ltd. All rights reserved. · <Link to="/terms" className="underline">Terms</Link> · <Link to="/privacy" className="underline">Privacy</Link>
      </div>
    </footer>
  )
}

export function WhatsAppFloat() {
  return <a href={waLink()} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
    className="fixed bottom-5 right-5 z-50 bg-wa text-white rounded-full shadow-2xl px-5 py-3.5 flex items-center gap-2 font-extrabold hover:scale-105 transition">
    <MessageCircle/> WhatsApp</a>
}

export function QuoteWidget({ compact = false }) {
  const [country, setCountry] = useState('United States')
  const [cat, setCat] = useState(CATEGORIES[0])
  const [weight, setWeight] = useState(2)
  const nav = useNavigate()
  return (
    <form className="card p-6 text-navy" onSubmit={e => { e.preventDefault(); nav(`/shipping_rate?country=${encodeURIComponent(country)}&category=${encodeURIComponent(cat)}&weight=${weight}`) }}>
      <div className="flex items-center justify-between"><h3 className="font-extrabold text-lg flex gap-2 items-center"><Plane className="text-brand"/>Official DHL, FedEx, UPS &amp; Aramex Partner Rates</h3></div>
      <label className="block mt-4 text-sm font-bold">Pickup From</label>
      <div className="input flex justify-between"><span>India (Bangalore &amp; Pan-India)</span><span className="text-wa font-bold text-sm">✓ Free Doorstep Pickup Included</span></div>
      <label className="block mt-4 text-sm font-bold">Destination Country</label>
      <select className="input" value={country} onChange={e => setCountry(e.target.value)}>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select>
      <p className="text-xs text-slate-500 mt-1">Direct commercial air routes</p>
      <label className="block mt-4 text-sm font-bold">What Are You Shipping?</label>
      <div className="flex flex-wrap gap-2 mt-1">{CATEGORIES.map(c => (
        <button type="button" key={c} onClick={() => setCat(c)} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold border ${cat===c ? 'bg-navy text-white' : 'bg-slate-50'}`}>{c}</button>))}</div>
      <p className="text-xs text-slate-500 mt-1">Customs compliant packaging</p>
      <label className="block mt-4 text-sm font-bold">Approx. Weight (kg)</label>
      <div className="flex items-center gap-3">
        <button type="button" className="w-10 h-10 rounded-full bg-slate-100 font-black" onClick={() => setWeight(Math.max(0.5, +(weight-0.5).toFixed(1)))}>−</button>
        <input type="number" step="0.5" min="0.5" className="input text-center font-extrabold" value={weight} onChange={e => setWeight(+e.target.value || 0.5)} />
        <button type="button" className="w-10 h-10 rounded-full bg-slate-100 font-black" onClick={() => setWeight(+(weight+0.5).toFixed(1))}>+</button>
      </div>
      <p className="text-xs text-slate-500 mt-1">Re-weighed accurately at pickup</p>
      {!compact && <div className="flex flex-wrap gap-2 mt-2 items-center text-sm"><span className="text-slate-500">Popular weights:</span>
        {[1,2,5,10,15,20].map(w => <button type="button" key={w} onClick={() => setWeight(w)} className="rounded-full bg-blue-50 text-brand font-bold px-3 py-1">{w} kg</button>)}</div>}
      <button className="btn bg-brand text-white w-full mt-5 text-base">Compare Instant Carrier Rates</button>
    </form>
  )
}

export const TrustRow = () => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
    {[[Zap,'Express Delivery','3–5 Days*'],[ShieldCheck,'Safe & Secure','Handling'],[Truck,'Competitive','Shipping Rates'],[Headset,'Dedicated','Customer Support']].map(([Icon,t,s]) => (
      <div key={t} className="card p-5 flex gap-3 items-center"><span className="bg-blue-50 text-brand rounded-2xl p-3"><Icon/></span><span><b className="block text-navy">{t}</b><span className="text-sm text-slate-500">{s}</span></span></div>))}
  </div>
)

export const Stars = ({ n = 5 }) => <span className="flex text-amber-400">{Array.from({length:n}).map((_,i) => <Star key={i} size={16} fill="currentColor"/>)}</span>
export { PackageSearch }
