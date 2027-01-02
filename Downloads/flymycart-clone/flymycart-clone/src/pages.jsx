import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, getToken, setToken, isLoggedIn } from './lib/api.js'
import { motion } from 'framer-motion'
import { Plane, ShoppingBag, Truck, PackageSearch, Globe2, MapPin, CheckCircle2, ChevronDown, Gift, Play, Search, ShoppingCart, Star, Copy, ArrowRight, BadgeCheck, MessageCircle, FileText, Boxes, Home } from 'lucide-react'
import { Badge, Fade, Logo } from './components.jsx'
import { Go } from './homeParts.jsx'
import { OFFER, keep, startBooking } from './lib/draft.js'
import { placeText, usePlace } from './lib/pincode.js'
import { BRAND, SHOP, CONTENT, COUNTRIES, RATE_CATEGORIES, SITE, PHONE, EMAIL, page, waLink } from './data.js'

const Section = ({ eyebrow, title, sub, children, dark }) => (
  <section className={dark ? 'bg-navy text-white py-16' : 'py-16'}>
    <div className="max-w-7xl mx-auto px-4">
      <Fade><div className="text-center max-w-3xl mx-auto">
        {eyebrow && <Badge>{eyebrow}</Badge>}
        <h2 className={`text-3xl md:text-4xl font-black mt-3 ${dark ? 'text-white' : 'text-navy'}`}>{title}</h2>
        {sub && <p className={`mt-3 ${dark ? 'text-slate-300' : 'text-slate-500'}`}>{sub}</p>}
      </div></Fade>
      <div className="mt-10">{children}</div>
    </div>
  </section>
)

/* ---------------- SHIPPING RATE / DOMESTIC ---------------- */
// Estimate only. This table is not the real price list. Confirm the price on WhatsApp.
const ZONE = { 'United Arab Emirates':420,'Saudi Arabia':480,'Qatar':480,'Singapore':520,'Malaysia':520,'United Kingdom':680,'Germany':720,'France':720,'Netherlands':720,'Ireland':720,'United States':780,'Canada':820,'Australia':860,'New Zealand':920,'Italy':720 }
/** Under a pincode box: the city and state the team saved for it */
export function PinPlace({ pin }) { const text = placeText(usePlace(pin)); return <span role="status" className="mt-1 block min-h-5 text-sm font-bold text-green-700">{text}</span> }
export function RatePage({ domestic = false }) {
  const [params] = useSearchParams()
  const [tab, setTab] = useState(domestic ? 'Domestic' : 'International')
  const [country, setCountry] = useState(params.get('country') || '')
  const [cat, setCat] = useState(params.get('category') || '')
  const [weight, setWeight] = useState(params.get('weight') || '')
  const [phone, setPhone] = useState('')
  const [dims, setDims] = useState({ l:'', w:'', h:'' })
  const [fromPin, setFromPin] = useState(params.get('from') || ''); const [toPin, setToPin] = useState(params.get('to') || '')
  const [result, setResult] = useState(null); const [err, setErr] = useState('')
  const navigate = useNavigate()
  const localEstimate = w => {
    const dimW = (parseFloat(dims.l)||0)*(parseFloat(dims.w)||0)*(parseFloat(dims.h)||0)/5000
    const chargeable = Math.max(w, dimW, 0.5)
    const perKg = tab==='Domestic' ? 90 : (ZONE[country] || 750)
    const carriers = tab==='Domestic'
      ? [['Blue Dart','1 to 3 days',1.15],['Delhivery','2 to 4 days',1]]
      : [['DHL Express','2 to 4 days',1.18],['FedEx Priority','3 to 5 days',1.08],['UPS Worldwide','3 to 5 days',1],['Aramex Priority','2 to 4 days',0.94]]
    return { chargeable, dimW, source:'local estimate (backend offline)',
      rows: carriers.map(([n,t,m]) => ({ n, t, price: Math.round(chargeable*perKg*m) })) }
  }
  const submit = async e => {
    e.preventDefault(); setErr('')
    const w = parseFloat(weight)
    if (tab==='International' && !country) return setErr('Please select destination country.')
    if (!cat) return setErr('Please select package category.')
    if (!w || w <= 0) return setErr('Enter actual weight in kg.')
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\s/g,''))) return setErr('Enter a valid 10-digit Indian phone number.')
    if (tab==='Domestic' && (!/^\d{6}$/.test(fromPin) || !/^\d{6}$/.test(toPin))) return setErr('Enter valid 6-digit pickup and delivery pincodes.')
    try {
      const q = await api('/api/rates/quote', { method:'POST', auth:true, body: {
        shipment_type: tab.toLowerCase(), destination_country: country,
        pickup_pincode: fromPin, delivery_pincode: toPin, category: cat, weight_kg: w, phone,
        length_cm: parseFloat(dims.l)||null, width_cm: parseFloat(dims.w)||null, height_cm: parseFloat(dims.h)||null } })
      setResult({ chargeable: q.chargeable_weight_kg, dimW: q.dimensional_weight_kg,
        source:'current rate list', vendor: q.vendor_discount_percent, gst: q.gst_percent, rows: q.quotes.map(x => ({ n:x.carrier, t:x.transit, price:x.price })) })
    } catch (x) {
      if (x.status >= 400 && x.status < 500) { setResult(null); return setErr(x.message) }
      setResult(localEstimate(w)) } // backend down -> local estimate, labelled below
  }
  const book = row => {
    startBooking({ shipment_type: tab.toLowerCase(), carrier: row.n, category: cat, destination_country: tab === 'Domestic' ? '' : country, pickup_pincode: fromPin, delivery_pincode: toPin,
      weight_kg: parseFloat(weight), phone, length_cm: parseFloat(dims.l)||null, width_cm: parseFloat(dims.w)||null, height_cm: parseFloat(dims.h)||null })
    navigate(isLoggedIn() ? '/booking' : '/signin?next=/booking')
  }
  return (<>
    <section className="bg-navy text-white py-12"><div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-8 items-center">
      <div><h1 className="text-4xl font-black">{page('rate').title}</h1>
      <div className="flex gap-2 mt-5">{['International','Domestic'].map(t => (
        <button key={t} onClick={() => { setTab(t); setResult(null) }} className={`btn !py-2 ${tab===t ? 'bg-sun text-navy' : 'bg-white/10 text-white'}`}>{t}</button>))}</div>
      <p className="text-blue-100 mt-4">{page('rate').text}</p></div>
      <img src="/images/fedex-plane.webp" alt="Cargo aircraft taking off with courier boxes" loading="lazy" className="rounded-3xl h-52 w-full object-cover"/>
    </div></section>
    <section className="py-12 bg-slate-50"><div className="max-w-4xl mx-auto px-4">
      <form onSubmit={submit} className="card p-7">
        {tab==='International' ? <>
          <label className="font-bold text-navy">Destination country *</label>
          <select className="input mt-1" value={country} onChange={e => setCountry(e.target.value)}><option value="">Select country</option>{[...new Set([...COUNTRIES, country].filter(Boolean))].map(c => <option key={c}>{c}</option>)}</select>
        </> : <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="font-bold text-navy">Pickup Pincode *</label><input className="input mt-1" maxLength={6} value={fromPin} onChange={e => setFromPin(e.target.value.replace(/\D/g,''))} placeholder="560043" aria-label="Pickup pincode" inputMode="numeric"/><PinPlace pin={fromPin}/></div>
          <div><label className="font-bold text-navy">Delivery Pincode *</label><input className="input mt-1" maxLength={6} value={toPin} onChange={e => setToPin(e.target.value.replace(/\D/g,''))} placeholder="110001" aria-label="Delivery pincode" inputMode="numeric"/><PinPlace pin={toPin}/></div>
        </div>}
        <label className="font-bold text-navy block mt-5">Package category *</label>
        <select className="input mt-1" value={cat} onChange={e => setCat(e.target.value)}><option value="">Select category</option>{[...new Set([...RATE_CATEGORIES, cat].filter(Boolean))].map(c => <option key={c}>{c}</option>)}</select>
        <div className="grid sm:grid-cols-2 gap-4 mt-5">
          <div><label className="font-bold text-navy">Actual weight in kg *</label><input type="number" step="0.1" min="0.1" className="input mt-1" value={weight} onChange={e => setWeight(e.target.value)} placeholder="kg"/></div>
          <div><label className="font-bold text-navy">Phone number *</label>
            <div className="flex mt-1"><span className="input !w-auto rounded-r-none bg-slate-50 font-bold">+91</span>
            <input className="input rounded-l-none" maxLength={10} value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g,''))} placeholder="India"/></div>
            <p className="text-xs text-slate-500 mt-1">We share your quote on this number.</p></div>
        </div>
        <label className="font-bold text-navy block mt-5">Package size in cm</label>
        <div className="grid grid-cols-3 gap-3 mt-1">
          {[['l','Length'],['w','Width'],['h','Height']].map(([k,label]) => <input key={k} type="number" min="0" className="input" placeholder={label} value={dims[k]} onChange={e => setDims({...dims,[k]:e.target.value})}/>)}
        </div>
        <p className="text-sm text-slate-500 mt-2">Carriers bill the higher of actual weight and dimensional weight. The minimum billed weight is 0.5 kg.</p>
        {err && <p className="bg-red-50 text-red-600 font-semibold rounded-xl p-3 mt-4">{err}</p>}
        <button className="btn bg-brand text-white w-full mt-6">Get a quote</button>
        <details className="mt-4 text-sm text-slate-600"><summary className="font-bold text-navy cursor-pointer">How dimensional weight works</summary>
          <p className="mt-2">Multiply length, width and height in cm, then divide by {tab === 'Domestic' ? 'the number your domestic carrier uses' : '5000'}. That number is the dimensional weight in kg. Carriers bill the higher of actual weight and dimensional weight.</p></details>
      </form>
      {result && <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} className="card p-7 mt-6">
        <h3 className="font-black text-navy text-xl">Estimated carrier rates</h3>
        <p className="text-sm text-slate-500">Chargeable weight is <b>{result.chargeable.toFixed(2)} kg</b>{result.dimW>0 && <> · Dimensional weight: {result.dimW.toFixed(2)} kg</>} · These prices come from the <b>{result.source}</b></p>
        {result.vendor > 0 && <p className="bg-green-50 text-green-800 font-semibold rounded-xl p-3 mt-4">Your {result.vendor}% vendor discount is included in these prices.</p>}
        {!result.rows.length && <p className="bg-slate-50 rounded-xl p-4 mt-4">We have no online price for this parcel. Message us and we will send you one.</p>}
        <div className="mt-4 space-y-3">{result.rows.map(r => (
          <div key={r.n} className="flex flex-wrap justify-between items-center gap-3 border rounded-2xl p-4">
            <span><b className="text-navy">{r.n}</b><span className="block text-sm text-slate-500">{r.t} · Free pickup in Bengaluru</span></span>
            <span className="text-2xl font-black text-brand">₹{r.price.toLocaleString('en-IN')}{result.gst > 0 && <span className="block text-right text-sm font-semibold text-slate-500">+ {result.gst}% GST</span>}</span>
            <span className="flex gap-2">
            <button className="btn bg-brand text-white !py-2 text-sm" onClick={() => book(r)}>Book now</button>
            <a className="btn bg-wa text-white !py-2 text-sm" target="_blank" rel="noreferrer"
               href={waLink(`Hi ${BRAND}, I want to book ${r.n} ${tab} shipment${country?` to ${country}`:''}, ${result.chargeable.toFixed(2)} kg, category ${cat}. Estimated ₹${r.price}. Please confirm final price.`)}>Book on WhatsApp</a>
            </span>
          </div>))}</div>
        <p className="text-xs text-amber-700 bg-amber-50 rounded-xl p-3 mt-4"><b>Estimate only.</b> Live carrier rate systems are not connected yet. The {BRAND} team confirms the final price on WhatsApp ({PHONE}) after re-weighing your parcel at pickup. You need an account to book.</p>
      </motion.div>}
      <div className="grid md:grid-cols-3 gap-5 mt-10">
        {[[Globe2,'Shipping abroad','DHL, FedEx, UPS and Aramex carry the parcel after we dispatch it from India.'],
          [PackageSearch,'Shipment tracking','Enter your AWB number on the track page to see each scan.'],
          [Boxes,'Help with documents','Ask us about customs papers and packing before pickup.']].map(([Icon,t,d]) => (
          <div key={t} className="card p-6 hover:-translate-y-1 hover:shadow-xl"><Icon className="text-brand"/><h3 className="font-extrabold text-navy mt-3">{t}</h3><p className="text-sm text-slate-500 mt-1">{d}</p></div>))}
      </div>
      <div className="card p-6 mt-6 flex flex-wrap justify-between items-center gap-4">
        <span><b className="text-navy text-lg">Need help with a quote?</b><span className="block text-slate-500 text-sm">Message us with the destination and weight. We reply with the price and the papers you need.</span></span>
        <a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-navy text-white">Message us on WhatsApp</a>
      </div>
    </div></section>
  </>)
}

/* ---------------- OFFERS ---------------- */
export function OffersPage() {
  const [copied, setCopied] = useState('')
  const [offers, setOffers] = useState(null), [failed, setFailed] = useState(false)
  useEffect(() => {
    api('/api/offers').then(list => setOffers(Array.isArray(list) ? list : [])).catch(() => { setOffers([]); setFailed(true) })
  }, [])
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const list = (offers || []).filter(o => !o.valid_to || o.valid_to >= today) // an ended code does not work, so do not show it
  const fmt = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN') : ''
  return (<section className="py-14 bg-slate-50 min-h-[60vh]"><div className="max-w-6xl mx-auto px-4">
    <div className="text-center"><Badge>Active offers</Badge><h1 className="text-4xl font-black text-navy mt-3">{page('offers').title}</h1>
    <p className="text-slate-500 mt-2">{page('offers').text}</p></div>
    {offers === null ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10" aria-label="Loading offers">{[0,1,2].map(i => <div key={i} className="card overflow-hidden"><div className="skeleton h-36"/><div className="p-4 space-y-3"><div className="skeleton h-5 rounded"/><div className="skeleton h-4 rounded w-2/3"/><div className="skeleton h-10 rounded-xl w-1/2"/></div></div>)}</div> : !list.length ? <p role="status" className="card mt-10 p-8 text-center text-lg text-slate-600">{failed ? 'The offers did not load. Refresh the page to try again.' : 'There are no offers right now. Look again soon.'}</p> : (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
      {list.map(o => (
        <Fade key={o.id}><div className="card overflow-hidden h-full flex flex-col hover:-translate-y-1 hover:shadow-xl">
          {o.image_url
            ? <img src={o.image_url} alt={o.title} loading="lazy" className="w-full h-36 object-cover"/>
            : <div className="w-full h-36 bg-gradient-to-br from-navy via-brand to-sky-400 text-white grid place-items-center">
                <div className="text-center"><p className="text-4xl font-black">{o.discount_percent}% OFF</p>
                <p className="font-bold mt-1 text-sky-100">{o.title}</p></div>
              </div>}
          <div className="p-4 flex flex-col flex-1"><h2 className="text-xl font-black text-navy">{o.title}</h2>{o.image_url && o.discount_percent > 0 && <p className="mt-1 font-black text-brand">{o.discount_percent}% off</p>}
          {o.description && <p className="text-slate-600 mt-2">{o.description}</p>}
          <p className="mt-5 font-bold text-navy">Use this code</p>
          <button onClick={() => { navigator.clipboard?.writeText(o.code); setCopied(o.code) }}
            className="border-2 border-dashed border-brand text-brand font-black text-lg rounded-xl px-4 py-2 mt-1 flex items-center gap-2 self-start transition hover:bg-blue-50 active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{o.code} <Copy size={18}/></button>
          {copied === o.code && <p className="text-wa font-bold text-sm mt-2">Code copied. Paste it at the checkout.</p>}
          {(o.valid_from || o.valid_to) && <p className="text-sm text-slate-500 mt-3">Valid {o.valid_from ? `from ${fmt(o.valid_from)}` : ''}{o.valid_to ? ` to ${fmt(o.valid_to)}` : ''}</p>}
          {o.valid_from > today ? <p className="mt-5 font-bold text-amber-800">Starts on {fmt(o.valid_from)}</p> : <div className="mt-5 flex flex-wrap gap-3"><Link to="/shipping_rate" onClick={() => keep(OFFER, o.code)} className="btn bg-brand !px-5 text-white">Book a courier</Link><Link to="/shopza" onClick={() => keep(OFFER, o.code)} className="btn border border-brand !px-5 text-brand">Shop at {SHOP}</Link></div>}</div>
        </div></Fade>
      ))}
    </div>)}
    <div className="bg-navy text-white rounded-3xl p-8 mt-8 text-center">
      <h2 className="text-2xl font-black">Ready to send a parcel?</h2>
      <p className="text-slate-300 mt-1">Enter the destination and weight to see carrier prices.</p>
      <Link to="/shipping_rate" className="btn bg-sun text-navy mt-5">Get a quote</Link>
    </div>
  </div></section>)
}

/* ---------------- SOCIAL / BLOG ---------------- */
export function SocialPage() {
  const [feedPages, setFeedPages] = useState([])
  useEffect(() => {
    api('/api/seo-pages?social=true').then(list => setFeedPages(Array.isArray(list) ? list : [])).catch(() => setFeedPages([]))
  }, [])
  return (<section className="py-14 bg-slate-50"><div className="max-w-7xl mx-auto px-4">
    <div className="text-center"><h1 className="text-4xl font-black text-navy">{page('videos').title}</h1>
    <p className="text-slate-500 mt-2">{page('videos').text}</p></div>
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
      {CONTENT.video.map(v => (
        <Fade key={v.id}><Go to={v.url} className="card overflow-hidden block group h-full">
          <div className="relative bg-navy">{v.image ? <img src={v.image} alt="" loading="lazy" className="h-52 w-full object-cover group-hover:scale-105 transition duration-500"/> : <div className="h-52"/>}
          <span className="absolute inset-0 grid place-items-center"><span className="bg-navy/80 text-sun rounded-full p-4"><Play fill="currentColor"/></span></span></div>
          <div className="p-5"><p className="font-bold text-navy">{v.title}</p>{v.description && <p className="text-slate-500 text-sm mt-1">{v.description}</p>}</div></Go></Fade>))}
    </div>
    {!CONTENT.video.length && <p className="text-center text-slate-500">New videos will show here.</p>}
    {feedPages.length > 0 && (<>
      <h2 className="text-3xl font-black text-navy text-center mt-14">Guides from {BRAND}</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        {feedPages.map(p => (
          <Fade key={p.id}><a href={`/seo/${p.slug}`} className="card overflow-hidden block h-full hover:-translate-y-1 hover:shadow-xl transition">
            {p.featured_image_url && <img src={p.featured_image_url} alt={p.image_alt || p.title} loading="lazy" className="h-40 w-full object-cover"/>}
            <div className="p-5"><span className="text-xs font-extrabold text-brand uppercase tracking-wide">{p.category}</span>
            <h3 className="font-black text-navy mt-1">{p.title}</h3>
            {p.meta_description && <p className="text-slate-500 text-sm mt-1">{p.meta_description}</p>}</div>
          </a></Fade>))}
      </div>
    </>)}
    {SITE.instagram && <p className="text-center mt-8 text-slate-500">More videos on <a className="text-brand font-bold" href={SITE.instagram} target="_blank" rel="noreferrer">Instagram</a></p>}
  </div></section>)
}

/* ---------------- TRACK ---------------- */
export function TrackPage() {
  const [params] = useSearchParams()
  const [awb, setAwb] = useState(params.get('awb') || ''); const [res, setRes] = useState(null); const [err, setErr] = useState('')
  const submit = async e => { e?.preventDefault(); setErr(''); setRes(null)
    if (awb.trim().length < 6) return setErr('Enter a valid AWB / tracking number (min 6 characters).')
    try { setRes(await api(`/api/track/${encodeURIComponent(awb.trim().toUpperCase())}`)) }
    catch (e2) { setErr(e2.status === 404 ? e2.message
      : `Tracking backend not reachable right now. Confirm live status on WhatsApp ${PHONE}.`) } }
  useEffect(() => { if (params.get('awb')) submit() }, [])
  const label = s => s.replaceAll('_',' ').replace(/\b\w/g, c => c.toUpperCase())
  return (<section className="py-14 bg-slate-50 min-h-[65vh]"><div className="max-w-3xl mx-auto px-4">
    <div className="text-center"><Badge>Shipment tracking</Badge><h1 className="text-4xl font-black text-navy mt-3">{page('track').title}</h1>
    <p className="text-slate-500 mt-2">{page('track').text}</p></div>
    <form onSubmit={submit} className="card p-7 mt-8 flex flex-col sm:flex-row gap-3">
      <input className="input grow" placeholder="Enter your AWB number" value={awb} onChange={e => setAwb(e.target.value)}/>
      <button className="btn bg-brand text-white"><PackageSearch size={18}/>Track</button>
    </form>
    {err && <p className="bg-red-50 text-red-600 font-semibold rounded-xl p-3 mt-4">{err}</p>}
    {res && <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} className="card p-7 mt-6">
      <h3 className="font-black text-navy">AWB: {res.awb}</h3>
      <p className="text-sm text-slate-500 mt-1">Status: <b className="text-brand">{label(res.status)}</b>
        {res.carrier && <> · Carrier: {res.carrier}</>}
        {res.destination_country && <> · Destination: {res.destination_country}</>}</p>
      <ol className="mt-6 space-y-0">{res.events.map((ev,i) => (
        <li key={i} className="flex gap-4">
          <div className="flex flex-col items-center"><span className="rounded-full p-1.5 bg-wa text-white"><CheckCircle2 size={18}/></span>
          {i<res.events.length-1 && <span className="w-0.5 h-10 bg-wa"/>}</div>
          <div className="pb-6"><b className="text-navy">{label(ev.status)}</b>
          <p className="text-sm text-slate-500">{ev.description}{ev.location && <> · {ev.location}</>}</p>
          <p className="text-xs text-slate-400">{new Date(ev.created_at).toLocaleString('en-IN')}</p></div>
        </li>))}</ol>
      <a className="btn bg-wa text-white" target="_blank" rel="noreferrer" href={waLink(`Hi ${BRAND}, please share live status for AWB ${res.awb}.`)}>Ask us on WhatsApp</a>
    </motion.div>}
  </div></section>)
}

/* ---------------- AUTH / VENDOR / PROFILE (FastAPI backend) ---------------- */
function AuthShell({ title, sub, children }) {
  return (<section className="py-14 bg-slate-50 min-h-[65vh]"><div className="max-w-md mx-auto px-4">
    <div className="card p-8"><div className="flex justify-center"><Logo/></div>
    <h1 className="text-3xl font-black text-navy text-center mt-4">{title}</h1><p className="text-slate-500 text-center mt-1">{sub}</p>
    <div className="mt-6">{children}</div>
    </div></div></section>)
}
const ErrBox = ({ msg }) => msg
  ? <p className="text-sm font-semibold text-red-600 bg-red-50 rounded-xl p-3">{msg}</p> : null

/** The page that sent the visitor to sign in. Only pages of this website. */
const useNext = () => { const n = useSearchParams()[0].get('next') || ''; return /^\/[a-z]/i.test(n) ? n : '' }
export function SignInPage() {
  const [form, setForm] = useState({ email:'', password:'' })
  const [err, setErr] = useState(''); const navigate = useNavigate(); const next = useNext()
  const submit = async e => { e.preventDefault(); setErr('')
    try { const r = await api('/api/auth/login', { method:'POST', body: form })
      setToken(r.access_token); navigate(next || '/profile') }
    catch (e2) { setErr(e2.message) } }
  return <AuthShell title="Sign in" sub="Use the email and password you signed up with.">
    <form onSubmit={submit} className="space-y-4">
      <input className="input" type="email" required placeholder="Email address" value={form.email} onChange={e => setForm({...form, email:e.target.value})}/>
      <input className="input" type="password" required minLength={6} placeholder="Password" value={form.password} onChange={e => setForm({...form, password:e.target.value})}/>
      <ErrBox msg={err}/>
      <button className="btn bg-brand text-white w-full">Sign in</button>
      <p className="text-center text-sm">New here? <Link className="text-brand font-bold" to={`/signup${next && `?next=${encodeURIComponent(next)}`}`}>Create an account</Link></p>
    </form></AuthShell>
}
export function SignUpPage() {
  const [form, setForm] = useState({ name:'', email:'', phone:'', password:'' })
  const [err, setErr] = useState('')
  const navigate = useNavigate()
  const next = useNext()
  const set = key => event => setForm({ ...form, [key]: event.target.value })
  const submit = async event => {
    event.preventDefault()
    setErr('')
    try {
      const response = await api('/api/auth/signup', { method:'POST', body: form })
      setToken(response.access_token)
      navigate(next || '/profile')
    } catch (error) {
      setErr(error.message)
    }
  }
  return <AuthShell title="Create an account" sub={`You need an account to book a courier and save ${SHOP} orders.`}>
    <form onSubmit={submit} className="space-y-4">
      <input className="input" required placeholder="Full name" value={form.name} onChange={set('name')}/>
      <input className="input" type="email" required placeholder="Email address" value={form.email} onChange={set('email')}/>
      <input className="input" required pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number" value={form.phone} onChange={set('phone')}/>
      <input className="input" type="password" required minLength={6} placeholder="Create password" value={form.password} onChange={set('password')}/>
      <ErrBox msg={err}/>
      <button className="btn bg-sun text-navy w-full">Create account</button>
      <p className="text-center text-sm">Already have an account? <Link className="text-brand font-bold" to="/signin">Sign in</Link></p>
    </form>
  </AuthShell>
}
export function VendorPage() {
  const [form, setForm] = useState({ business_name:'', contact_name:'', email:'', phone:'', city:'', message:'' })
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  const set = k => e => setForm({ ...form, [k]: e.target.value })
  const submit = async e => { e.preventDefault(); setErr(''); setMsg('')
    try { const r = await api('/api/vendor/apply', { method:'POST', body: form }); setMsg(r.message) }
    catch (e2) { setErr(e2.message) } }
  return <AuthShell title={`Sell through ${SHOP}`} sub="Tell us what you sell. We reply with the next step.">
    <form onSubmit={submit} className="space-y-4">
      <input className="input" required placeholder="Business name" value={form.business_name} onChange={set('business_name')}/>
      <input className="input" required placeholder="Your name" value={form.contact_name} onChange={set('contact_name')}/>
      <input className="input" type="email" required placeholder="Email address" value={form.email} onChange={set('email')}/>
      <input className="input" placeholder="10-digit mobile number" value={form.phone} onChange={set('phone')}/>
      <input className="input" placeholder="City" value={form.city} onChange={set('city')}/>
      <textarea className="input" rows={3} placeholder="What do you sell? (optional)" value={form.message} onChange={set('message')}/>
      <ErrBox msg={err}/>
      {msg && <p className="text-sm font-semibold text-navy bg-blue-50 rounded-xl p-3">{msg}</p>}
      <button className="btn bg-navy text-white w-full">Send the application</button>
      <p className="text-center text-sm">Prefer to chat? <a className="text-brand font-bold" href={waLink(`Hi, I want to become a ${BRAND} vendor.`)} target="_blank" rel="noreferrer">Chat on WhatsApp</a></p>
    </form></AuthShell>
}
export function ProfilePage() {
  const [me, setMe] = useState(null); const [bookings, setBookings] = useState([])
  const [orders, setOrders] = useState([]); const [err, setErr] = useState(''); const [wallet, setWallet] = useState(null)
  const [note, setNote] = useState(''); const [paying, setPaying] = useState(0)
  const navigate = useNavigate()
  const due = b => b.payment_status === 'unpaid' && !['cancelled', 'returned', 'delivered'].includes(b.status) ? b.estimated_price - b.wallet_paid : 0
  const payNow = async (b, amount) => {
    setPaying(b.id); setErr(''); setNote('')
    try { await api(`/api/bookings/${b.id}/wallet`, { method: 'POST', auth: true, body: { amount } }); setNote(`₹${amount.toLocaleString('en-IN')} is paid from your wallet for ${b.awb}.`) } catch (e) { setErr(e.status ? e.message : 'We cannot reach the server. Refresh the page before you try again.') }
    await Promise.all([api('/api/bookings', { auth:true }).then(setBookings), api('/api/wallet', { auth:true }).then(setWallet)]).catch(() => {})
    setPaying(0)
  }
  useEffect(() => {
    if (!isLoggedIn()) return
    api('/api/auth/me', { auth:true }).then(setMe).catch(e => {
      if (e.status === 401) setToken(null); setErr(e.message) })
    api('/api/bookings', { auth:true }).then(setBookings).catch(() => {})
    api('/api/shopza/orders', { auth:true }).then(setOrders).catch(() => {})
    api('/api/wallet', { auth:true }).then(setWallet).catch(() => {})
  }, [])
  if (!isLoggedIn()) return (<section className="py-14 bg-slate-50 min-h-[65vh]"><div className="max-w-md mx-auto px-4 text-center">
    <div className="card p-8"><h1 className="text-3xl font-black text-navy">My account</h1>
    <p className="text-slate-500 mt-2">Sign in to see your bookings, {SHOP} orders and AWB numbers.</p>
    <div className="flex gap-3 justify-center mt-6"><Link to="/signin" className="btn bg-brand text-white">Sign in</Link>
    <Link to="/signup" className="btn bg-sun text-navy">Create an account</Link></div></div></div></section>)
  return (<section className="py-14 bg-slate-50 min-h-[65vh]"><div className="max-w-5xl mx-auto px-4">
    <div className="flex flex-wrap justify-between items-center gap-4">
      <div><h1 className="text-4xl font-black text-navy">My account</h1>
      <p className="text-slate-500 mt-1">{me ? `${me.name} · ${me.email}${me.phone ? ` · ${me.phone}` : ''}` : 'Loading…'}</p></div>
      <button className="btn border border-navy text-navy !py-2" onClick={() => { setToken(null); navigate('/signin') }}>Sign out</button>
    </div>
    <ErrBox msg={err}/>
    {note && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 font-semibold text-green-900">{note}</p>}
    {wallet && <details className="card mt-6 p-5"><summary className="cursor-pointer font-bold text-navy">Wallet balance ₹{wallet.balance.toLocaleString('en-IN')}</summary>{wallet.items.length ? <ul className="mt-3 divide-y divide-slate-200">{wallet.items.map(t => <li key={t.id} className="flex justify-between gap-4 py-2 text-slate-600"><span>{t.note}<span className="block text-sm text-slate-500">{new Date(t.created_at).toLocaleDateString('en-IN')}</span></span><b className={t.amount > 0 ? 'text-green-700' : 'text-navy'}>{t.amount > 0 ? '+' : '−'}₹{Math.abs(t.amount).toLocaleString('en-IN')}</b></li>)}</ul> : <p className="mt-3 text-slate-500">You can use it for courier bookings and {SHOP} orders. To add money, contact us.</p>}</details>}
    <h2 className="text-2xl font-black text-navy mt-10">My bookings</h2>
    {bookings.length === 0 ? <p className="text-slate-500 mt-2">No bookings yet. <Link className="text-brand font-bold" to="/shipping_rate">Get a quote and book</Link></p>
    : <div className="space-y-3 mt-4">{bookings.map(b => (
      <div key={b.id} className="card p-5 flex flex-wrap justify-between gap-3">
        <span><b className="text-navy">AWB {b.awb}</b><span className="block text-sm text-slate-500">
          {b.carrier || b.shipment_type}{b.destination_country && ` to ${b.destination_country}`} · {b.chargeable_weight_kg} kg, ₹{b.estimated_price.toLocaleString('en-IN')}{b.gst > 0 && ' with GST'}</span></span>
        <span className="flex items-center gap-3"><span className="bg-blue-50 text-brand font-bold text-sm rounded-full px-3 py-1">{b.status.replaceAll('_',' ')}</span>
        <Link className="text-brand font-bold text-sm" to={`/track?awb=${b.awb}`}>Track it</Link></span>
        {(b.wallet_paid > 0 || b.price_was > 0 || due(b) > 0) && <div className="flex w-full flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 pt-3 text-slate-600">
          {b.price_was > 0 && b.price_was !== b.estimated_price && <b className="text-amber-800">The price changed from ₹{b.price_was.toLocaleString('en-IN')} to ₹{b.estimated_price.toLocaleString('en-IN')}</b>}
          {b.wallet_paid > 0 && <span>₹{b.wallet_paid.toLocaleString('en-IN')} paid from your wallet</span>}{due(b) > 0 && <b className="text-navy">₹{due(b).toLocaleString('en-IN')} to pay</b>}
          {due(b) > 0 && wallet?.on && wallet.balance > 0 && <button type="button" disabled={Boolean(paying)} onClick={() => payNow(b, Math.min(due(b), wallet.balance))} className="btn ml-auto bg-brand !px-5 !py-2 text-white disabled:opacity-60">{paying === b.id ? 'Please wait' : `Pay ₹${Math.min(due(b), wallet.balance).toLocaleString('en-IN')} from my wallet`}</button>}</div>}
      </div>))}</div>}
    <h2 className="text-2xl font-black text-navy mt-10">My {SHOP} orders</h2>
    {orders.length === 0 ? <p className="text-slate-500 mt-2">No {SHOP} orders yet. <Link className="text-brand font-bold" to="/shopza">Shop now</Link></p>
    : <div className="space-y-3 mt-4">{orders.map(o => (
      <Link to={`/shopza/order/${o.id}`} key={o.id} className="card p-5 flex flex-wrap justify-between gap-3">
        <span><b className="text-navy">Order #{o.id}</b><span className="block text-sm text-slate-500">
          {o.items.map(i => `${i.product_name} x${i.quantity}`).join(', ')}</span></span>
        <span className="text-right"><b className="text-navy">₹{o.total.toLocaleString('en-IN')}</b>
        <span className="block text-sm text-slate-500">{o.status.replaceAll('_', ' ')}, payment {o.payment_status}</span></span>
      </Link>))}</div>}
  </div></section>)
}

/* Legal pages. The text is a placeholder. */
export function LegalPage({ kind }) {
  const terms = kind === 'terms', own = page(kind)
  return (<section className="py-14"><div className="max-w-3xl mx-auto px-4">
    <h1 className="text-4xl font-black text-navy">{own.title}</h1>
    {!own.text && <p className="text-xs text-amber-700 bg-amber-50 rounded-xl p-3 mt-4"><b>Placeholder.</b> This page has no official legal text yet. Add the official text before you take real orders.</p>}
    <div className="prose mt-6 space-y-4 text-slate-600 leading-relaxed">
      {own.text ? <div className="whitespace-pre-line">{own.text}</div> : terms ? <>
        <p>{BRAND}{SITE.legal_name && ` is run by ${SITE.legal_name}`}{SITE.legal_name ? '. We book' : ' books'} international and domestic courier shipments from Bengaluru, India.</p>
        <p>Quotes on this website are estimates. The final charge uses the chargeable weight we measure at pickup. Chargeable weight is the higher of actual weight and dimensional weight. The minimum billed weight is 0.5 kg. The destination, category and carrier also change the price.</p>
        <p>You must declare the contents of your parcel accurately. We will not ship items that Indian export law or destination customs rules prohibit or restrict. The receiver pays customs duty and tax at the destination unless we state otherwise in writing.</p>
        <p>For support, email {EMAIL} or call {PHONE}.</p>
      </> : <>
        <p>We collect the details you give us for quotes, bookings and support. The details include your name, phone number, email, pickup address, delivery address and shipment contents. We use them to provide courier and shop-and-ship services.</p>
        <p>Google Analytics, Google Tag Manager and Microsoft Clarity run only when the site owner turns them on. We do not sell personal data.</p>
        <p>For a privacy request, email {EMAIL} or call {PHONE}.</p>
      </>}
    </div>
  </div></section>)
}
export function NotFound() {
  return <section className="py-24 text-center px-4"><h1 className="text-6xl font-black text-navy">404</h1>
  <p className="text-slate-500 mt-2">This page does not exist. Check the address, or go to the home page.</p><Link to="/" className="btn bg-brand text-white mt-6">Go to the home page</Link></section>
}
