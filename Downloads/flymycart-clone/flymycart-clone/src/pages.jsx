import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, getToken, setToken, isLoggedIn } from './lib/api.js'
import { motion } from 'framer-motion'
import { Plane, ShoppingBag, Truck, PackageSearch, Globe2, MapPin, CheckCircle2, ChevronDown, Gift, Play, Search, ShoppingCart, Star, Copy, ArrowRight, BadgeCheck, MessageCircle, FileText, Boxes, Home } from 'lucide-react'
import { Badge, Counter, Fade, QuoteWidget, TrustRow, Stars } from './components.jsx'
import { COUNTRIES, RATE_CATEGORIES, CARRIERS, REVIEWS, FAQS, PRODUCTS, BRANDS, VIDEOS, PHONE, EMAIL, waLink } from './data.js'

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

/* ---------------- HOME ---------------- */
export function HomePage() {
  const [faq, setFaq] = useState(0)
  return (<>
    <section className="bg-gradient-to-br from-navy via-navy2 to-brand text-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 py-14 grid lg:grid-cols-2 gap-12 items-center">
        <motion.div initial={{opacity:0,x:-30}} animate={{opacity:1,x:0}} transition={{duration:.6}}>
          <Badge>International and domestic courier</Badge>
          <h1 className="text-5xl md:text-6xl font-black leading-[1.05] mt-4">Courier at a<br/><span className="text-sun">low rate</span></h1>
          <p className="text-xl mt-4 text-blue-100">We send documents and parcels from India to addresses abroad.</p>
          <div className="flex flex-wrap gap-3 mt-6 font-bold text-sm">
            <span className="bg-white/10 rounded-full px-4 py-2">Doorstep pickup in Bengaluru</span>
            <span className="bg-white/10 rounded-full px-4 py-2">Rate quote online</span>
          </div>
          <div className="flex gap-3 mt-8 flex-wrap">
            <Link to="/shipping_rate" className="btn bg-sun text-navy">Get a shipping rate</Link>
            <Link to="/track" className="btn bg-white/10 text-white border border-white/30"><PackageSearch size={18}/>Track a package</Link>
          </div>
          <img src="/images/hero-courier.webp" alt="FlyMyCart courier with parcel" fetchPriority="high" className="rounded-3xl mt-10 w-full max-w-md shadow-2xl" />
        </motion.div>
        <motion.div initial={{opacity:0,y:30}} animate={{opacity:1,y:0}} transition={{duration:.6,delay:.15}}>
          <QuoteWidget />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 text-center text-sm font-bold">
            <div className="bg-white/10 rounded-2xl p-3">International courier<br/><span className="text-sun">DHL, FedEx, UPS, Aramex</span></div>
            <div className="bg-white/10 rounded-2xl p-3">Domestic courier<br/><span className="text-sun">Across India</span></div>
            <div className="bg-white/10 rounded-2xl p-3">Track a package<br/><span className="text-sun">By AWB number</span></div>
          </div>
        </motion.div>
      </div>
    </section>

    <section id="services" className="py-14"><div className="max-w-7xl mx-auto px-4">
      <div className="grid md:grid-cols-3 gap-6">
        {[
          [Plane,'International Courier','Send parcels and documents abroad. The rate page shows carrier prices by weight.','FedEx · DHL · UPS · Aramex','/shipping_rate','/images/fedex-plane.webp'],
          [ShoppingBag,'Shopza','Buy from Indian brands and stores. We pack the order and ship it to you.','Amazon · Flipkart · eBay & more','/shopza','/images/shopza-hero.webp'],
          [Truck,'Domestic Courier','Send a parcel to an address in India. Enter both pincodes to see the price.','Blue Dart · Delhivery','/domestic-quote','/images/team.webp'],
        ].map(([Icon,t,d,brands,to,img]) => (
          <Fade key={t}><Link to={to} className="card overflow-hidden block hover:-translate-y-1 hover:shadow-xl transition group">
            <img src={img} alt={t} loading="lazy" className="h-44 w-full object-cover group-hover:scale-105 transition duration-500" />
            <div className="p-6"><span className="bg-blue-50 text-brand rounded-2xl p-3 inline-block"><Icon/></span>
            <h3 className="font-black text-xl text-navy mt-3">{t}</h3><p className="text-slate-500 mt-1">{d}</p>
            <p className="font-extrabold text-navy mt-3">{brands}</p></div></Link></Fade>))}
      </div>
      <div className="mt-8"><TrustRow/></div>
      <Fade><div className="grid grid-cols-3 gap-3 mt-8 text-center">
        {[[7,'branches in Bengaluru'],[4,'carriers to compare'],[15,'destination countries in the quote form']].map(([n,label]) => (
          <div key={label} className="card p-5"><Counter value={n} className="block text-3xl md:text-4xl font-black text-brand"/><span className="text-sm font-semibold text-slate-500">{label}</span></div>))}
      </div></Fade>
    </div></section>

    <section id="about" className="py-14 bg-slate-50"><div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-10 items-center">
      <Fade><img src="/images/team.webp" alt="FlyMyCart team packing parcels in Bengaluru" loading="lazy" className="rounded-3xl shadow-xl w-full h-full object-cover"/></Fade>
      <Fade><Badge>About FlyMyCart</Badge>
        <h2 className="text-3xl md:text-4xl font-black text-navy mt-3">A Bengaluru courier team for parcels going abroad</h2>
        <p className="text-slate-600 mt-4">FlyMyCart runs 7 branches in Bengaluru. You can drop a parcel at a branch. Our team can also collect it from your door in Bengaluru.</p>
        <p className="text-slate-600 mt-3">We book your shipment with DHL, FedEx, UPS or Aramex. The rate page shows the price from each carrier for your weight. You pick the carrier. We pack the parcel, prepare the invoice and the airway bill, and share the tracking number with you.</p>
        <p className="text-slate-600 mt-3">People send documents, medicines with a prescription, homemade food, clothes and student luggage with us. Shopza covers the other direction. You order from Indian stores. We buy the items, pack them in India and ship them to your address abroad.</p>
        <div className="grid sm:grid-cols-2 gap-3 mt-6">
          {[['7 branches','Drop your parcel at any Bengaluru branch.'],['Doorstep pickup','Free pickup inside Bengaluru.'],['4 carriers','Compare DHL, FedEx, UPS and Aramex prices.'],['Tracking by AWB','Check your parcel status with the AWB number.']].map(([t,d]) => (
            <div key={t} className="card p-4 hover:-translate-y-1 hover:shadow-xl transition"><h3 className="font-extrabold text-navy">{t}</h3><p className="text-slate-500 text-sm mt-1">{d}</p></div>))}
        </div>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link to="/shipping_rate" className="btn bg-brand text-white">Get a shipping rate</Link>
          <a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-wa text-white"><MessageCircle size={18}/>Ask on WhatsApp</a>
        </div>
      </Fade>
    </div></section>

    <Section eyebrow="Shop and ship" title={<>Your orders and shipments in <span className="text-brand">one account</span></>}
      sub="Your account holds your bookings, Shopza orders, invoices and AWB numbers.">
      <div className="grid md:grid-cols-4 gap-5">
        {[['Seller price','You pay the price the seller charges.'],['No product commission','We add no commission on the product price.'],['Carrier rates by weight','The quote shows each carrier price for your chargeable weight.'],['Invoice and AWB','We prepare the invoice and the airway bill for your shipment.']].map(([t,d]) => (
          <Fade key={t}><div className="card p-6 h-full hover:-translate-y-1 hover:shadow-xl"><BadgeCheck className="text-wa"/><h3 className="font-extrabold text-navy mt-3">{t}</h3><p className="text-slate-500 text-sm mt-1">{d}</p></div></Fade>))}
      </div>
      <div className="flex flex-wrap justify-center gap-3 mt-10 font-bold text-navy">
        {['Choose products or book a courier','Confirm the product and shipping cost','We buy or collect the parcel','We pack it and prepare the invoice and AWB','We dispatch it and share tracking','The carrier delivers it to your door'].map((s,i) => (
          <span key={s} className="flex items-center gap-3"><span className="bg-navy text-white rounded-full w-8 h-8 grid place-items-center">{i+1}</span>{s}{i<5 && <ArrowRight className="text-slate-300"/>}</span>))}
      </div>
      <p className="text-center text-slate-500 mt-6">Sign in to see your orders, shipping quotes, invoices and AWB numbers in one place.</p>
    </Section>

    <Section eyebrow="Carriers" title="Compare DHL, FedEx, UPS and Aramex"
      sub="Each carrier sets its own transit time and price. The table below lists the transit range and coverage for each one.">
      <div className="overflow-x-auto card"><table className="w-full text-left min-w-[820px]">
        <thead className="bg-navy text-white"><tr>{['Carrier','Typical transit','Doorstep pickup','Tracking','Coverage','Note'].map(h => <th key={h} className="p-4">{h}</th>)}</tr></thead>
        <tbody>{CARRIERS.map(c => (
          <tr key={c.name} className="border-t hover:bg-blue-50/50">
            <td className="p-4"><div className="flex gap-3 items-center"><img src={c.img} alt={c.name} loading="lazy" className="w-16 h-11 object-cover rounded-xl"/><span><b className="text-navy">{c.name}</b><span className="block text-sm text-slate-500">{c.desc}</span></span></div></td>
            <td className="p-4 font-bold">{c.transit}</td><td className="p-4 text-wa font-bold">Free in Bengaluru</td>
            <td className="p-4">{c.tracking}</td><td className="p-4">{c.coverage}</td>
            <td className="p-4"><span className="rounded-full px-3 py-1 text-xs font-extrabold text-white" style={{background:c.color}}>{c.badge}</span></td>
          </tr>))}</tbody></table></div>
    </Section>

    <section className="bg-amber-50 py-14"><div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-10 items-center">
      <Fade><img src="/images/shop-ship.webp" alt="Shop & ship with Shopza" loading="lazy" className="rounded-3xl shadow-xl w-full"/></Fade>
      <Fade><Badge>Shopza by FlyMyCart</Badge>
        <h2 className="text-3xl md:text-4xl font-black text-navy mt-3">Indian sweets, clothes and pooja items</h2>
        <p className="text-slate-600 mt-3">Shopza sells Indian sweets, ethnic wear and brass pooja items. FlyMyCart packs your order in India and ships it to your address.</p>
        <div className="flex gap-3 mt-6"><Link to="/shopza" className="btn bg-navy text-white">Shop the collection</Link>
        <Link to="/offers" className="btn bg-white text-navy border"><Gift size={18}/>See offers</Link></div>
        <p className="text-sm text-slate-500 mt-4">FlyMyCart ships every Shopza order from India.</p></Fade>
    </div></section>

    <Section eyebrow="Questions" title="Questions people ask before they ship"
      sub="The answers cover food, weight, pickup, medicines, tracking and charges.">
      <div className="max-w-3xl mx-auto space-y-3">
        {FAQS.map(([q,a],i) => (
          <div key={q} className="card overflow-hidden">
            <button aria-expanded={faq===i} className="w-full flex justify-between items-center gap-4 p-5 font-extrabold text-navy text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={() => setFaq(faq===i?-1:i)}>{q}<ChevronDown className={faq===i?'rotate-180 transition shrink-0':'transition shrink-0'}/></button>
            {faq===i && <motion.p initial={{opacity:0,height:0}} animate={{opacity:1,height:'auto'}} className="px-5 pb-5 text-slate-600 overflow-hidden">{a}</motion.p>}
          </div>))}
      </div>
    </Section>

    <section className="bg-gradient-to-r from-brand to-navy text-white py-16"><div className="max-w-5xl mx-auto px-4 text-center">
      <Badge>Book a pickup</Badge>
      <h2 className="text-3xl md:text-4xl font-black mt-3">Ready to send your parcel?</h2>
      <p className="text-blue-100 mt-3">Enter the destination and weight to see carrier prices. Pickup in Bengaluru is free, and we re-weigh the parcel in front of you.</p>
      <div className="flex flex-wrap justify-center gap-3 mt-7">
        <Link to="/shipping_rate" className="btn bg-sun text-navy">Calculate your shipping rate</Link>
        <a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-wa text-white">Chat on WhatsApp</a>
        <a href="tel:+919945786417" className="btn bg-white/10 border border-white/30 text-white">Call +91 9945786417</a>
      </div>
    </div></section>
  </>)
}

/* ---------------- SHIPPING RATE / DOMESTIC ---------------- */
// Estimate only. This table is not the real price list. Confirm the price on WhatsApp.
const ZONE = { 'United Arab Emirates':420,'Saudi Arabia':480,'Qatar':480,'Singapore':520,'Malaysia':520,'United Kingdom':680,'Germany':720,'France':720,'Netherlands':720,'Ireland':720,'United States':780,'Canada':820,'Australia':860,'New Zealand':920,'Italy':720 }
export function RatePage({ domestic = false }) {
  const [params] = useSearchParams()
  const [tab, setTab] = useState(domestic ? 'Domestic' : 'International')
  const [country, setCountry] = useState(params.get('country') || '')
  const [cat, setCat] = useState(params.get('category') || '')
  const [weight, setWeight] = useState(params.get('weight') || '')
  const [phone, setPhone] = useState('')
  const [dims, setDims] = useState({ l:'', w:'', h:'' })
  const [fromPin, setFromPin] = useState(''); const [toPin, setToPin] = useState('')
  const [result, setResult] = useState(null); const [err, setErr] = useState('')
  const [bookMsg, setBookMsg] = useState('')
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
    e.preventDefault(); setErr(''); setBookMsg('')
    const w = parseFloat(weight)
    if (tab==='International' && !country) return setErr('Please select destination country.')
    if (!cat) return setErr('Please select package category.')
    if (!w || w <= 0) return setErr('Enter actual weight in kg.')
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\s/g,''))) return setErr('Enter a valid 10-digit Indian phone number.')
    if (tab==='Domestic' && (!/^\d{6}$/.test(fromPin) || !/^\d{6}$/.test(toPin))) return setErr('Enter valid 6-digit pickup and delivery pincodes.')
    try {
      const q = await api('/api/rates/quote', { method:'POST', body: {
        shipment_type: tab.toLowerCase(), destination_country: country,
        pickup_pincode: fromPin, delivery_pincode: toPin, category: cat, weight_kg: w, phone,
        length_cm: parseFloat(dims.l)||null, width_cm: parseFloat(dims.w)||null, height_cm: parseFloat(dims.h)||null } })
      setResult({ chargeable: q.chargeable_weight_kg, dimW: q.dimensional_weight_kg,
        source:'backend estimate', rows: q.quotes.map(x => ({ n:x.carrier, t:x.transit, price:x.price })) })
    } catch { setResult(localEstimate(w)) } // backend down -> local estimate, labelled below
  }
  const book = async row => {
    if (!isLoggedIn()) return navigate('/signin')
    setBookMsg('')
    try {
      const b = await api('/api/bookings', { method:'POST', auth:true, body: {
        shipment_type: tab.toLowerCase(), carrier: row.n, category: cat,
        destination_country: country, pickup_pincode: fromPin, delivery_pincode: toPin,
        weight_kg: parseFloat(weight), phone,
        length_cm: parseFloat(dims.l)||null, width_cm: parseFloat(dims.w)||null, height_cm: parseFloat(dims.h)||null } })
      setBookMsg(`Booked. Your AWB is ${b.awb}. Track it on the track page. The estimate is ₹${b.estimated_price.toLocaleString('en-IN')}. We confirm the final price after we re-weigh the parcel at pickup.`)
    } catch (e2) { setBookMsg(e2.message) }
  }
  return (<>
    <section className="bg-navy text-white py-12"><div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-8 items-center">
      <div><h1 className="text-4xl font-black">Shipping rate calculator</h1>
      <div className="flex gap-2 mt-5">{['International','Domestic'].map(t => (
        <button key={t} onClick={() => { setTab(t); setResult(null) }} className={`btn !py-2 ${tab===t ? 'bg-sun text-navy' : 'bg-white/10 text-white'}`}>{t}</button>))}</div>
      <p className="text-blue-100 mt-4">Enter the destination, category and weight. {tab==='International' ? 'We show carrier prices for shipments from India.' : 'We show carrier prices for shipments inside India.'}</p></div>
      <img src="/images/fedex-plane.webp" alt="Cargo aircraft taking off with courier boxes" loading="lazy" className="rounded-3xl h-52 w-full object-cover"/>
    </div></section>
    <section className="py-12 bg-slate-50"><div className="max-w-4xl mx-auto px-4">
      <form onSubmit={submit} className="card p-7">
        {tab==='International' ? <>
          <label className="font-bold text-navy">Destination country *</label>
          <select className="input mt-1" value={country} onChange={e => setCountry(e.target.value)}><option value="">Select country</option>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select>
        </> : <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="font-bold text-navy">Pickup Pincode *</label><input className="input mt-1" maxLength={6} value={fromPin} onChange={e => setFromPin(e.target.value.replace(/\D/g,''))} placeholder="560043"/></div>
          <div><label className="font-bold text-navy">Delivery Pincode *</label><input className="input mt-1" maxLength={6} value={toPin} onChange={e => setToPin(e.target.value.replace(/\D/g,''))} placeholder="110001"/></div>
        </div>}
        <label className="font-bold text-navy block mt-5">Package category *</label>
        <select className="input mt-1" value={cat} onChange={e => setCat(e.target.value)}><option value="">Select category</option>{RATE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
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
          <p className="mt-2">Multiply length, width and height in cm, then divide by 5000. That number is the dimensional weight in kg. Carriers bill the higher of actual weight and dimensional weight.</p></details>
      </form>
      {result && <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} className="card p-7 mt-6">
        <h3 className="font-black text-navy text-xl">Estimated carrier rates</h3>
        <p className="text-sm text-slate-500">Chargeable weight is <b>{result.chargeable.toFixed(2)} kg</b>{result.dimW>0 && <> · Dimensional weight: {result.dimW.toFixed(2)} kg</>} · These prices come from the <b>{result.source}</b></p>
        <div className="mt-4 space-y-3">{result.rows.map(r => (
          <div key={r.n} className="flex flex-wrap justify-between items-center gap-3 border rounded-2xl p-4">
            <span><b className="text-navy">{r.n}</b><span className="block text-sm text-slate-500">{r.t} · Free pickup in Bengaluru</span></span>
            <span className="text-2xl font-black text-brand">₹{r.price.toLocaleString('en-IN')}</span>
            <span className="flex gap-2">
            <button className="btn bg-brand text-white !py-2 text-sm" onClick={() => book(r)}>Book</button>
            <a className="btn bg-wa text-white !py-2 text-sm" target="_blank" rel="noreferrer"
               href={waLink(`Hi FlyMyCart, I want to book ${r.n} ${tab} shipment${country?` to ${country}`:''}, ${result.chargeable.toFixed(2)} kg, category ${cat}. Estimated ₹${r.price}. Please confirm final price.`)}>Book on WhatsApp</a>
            </span>
          </div>))}</div>
        {bookMsg && <p className="text-sm font-semibold text-navy bg-blue-50 rounded-xl p-3 mt-4">{bookMsg}</p>}
        <p className="text-xs text-amber-700 bg-amber-50 rounded-xl p-3 mt-4"><b>Estimate only.</b> Live carrier rate systems are not connected yet. The FlyMyCart team confirms the final price on WhatsApp ({PHONE}) after re-weighing your parcel at pickup. You need an account to book.</p>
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

/* ---------------- SHOPZA ---------------- */
export function ShopzaPage() {
  const [cart, setCart] = useState({})
  const [q, setQ] = useState('')
  const [products, setProducts] = useState(PRODUCTS) // fallback if backend offline
  const [orderMsg, setOrderMsg] = useState('')
  useEffect(() => { // load real products (with ids) from backend when available
    api('/api/shopza/products').then(list => {
      if (list.length) setProducts(list.map(p => ({ ...p, desc: p.description, img: p.image,
        off: p.mrp > p.price ? `${Math.round((1 - p.price/p.mrp) * 100)}% off` : '',
        per: '', sizes: [] })))
    }).catch(() => {})
  }, [])
  const count = Object.values(cart).reduce((a,b) => a+b, 0)
  const total = products.reduce((s,p) => s + (cart[p.name]||0)*p.price, 0)
  const checkout = async () => {
    const lines = Object.entries(cart).map(([n,c]) => `${n} x${c}`).join(', ')
    if (isLoggedIn() && products.every(p => p.id)) {
      try {
        const order = await api('/api/shopza/orders', { method:'POST', auth:true, body: {
          items: products.filter(p => cart[p.name]).map(p => ({ product_id: p.id, quantity: cart[p.name] })),
          payment_method: 'whatsapp' } })
        setOrderMsg(`Order #${order.id} is placed. The total is ₹${order.total.toLocaleString('en-IN')}. Payment is pending. Confirm it on WhatsApp.`)
        window.open(waLink(`Hi Shopza, I placed order #${order.id}: ${lines}. Total ₹${order.total}. Please confirm price, shipping & payment.`), '_blank')
        return
      } catch (e) { setOrderMsg(e.message) }
    }
    window.open(waLink(`Hi Shopza, I want to order: ${lines}. Total ₹${total}. Please confirm price & shipping.`), '_blank')
  }
  const cats = [['Sweets & Snacks','Mithai, namkeen and festive treats','/images/snacks.webp'],['Ethnic Wear','Sarees, kurtas and festive outfits','/images/ethnic.webp'],['Gifts & Decor','Hampers, gift boxes and festive décor','/images/decor.webp'],['Pooja Essentials','Diyas, incense, kumkum and pooja kits','/images/pooja.webp'],['Handicrafts','Handmade crafts from Indian artisans','/images/golu.webp'],['Home & Kitchen','Brassware, cookware and home textiles','/images/kitchen.webp'],['Spices & Staples','Masalas, ready mixes, tea and staples','/images/spices.webp'],['Diwali gifting','Shop the edit','/images/diwali.webp']]
  const shown = products.filter(p => p.name.toLowerCase().includes(q.toLowerCase()))
  return (<>
    <div className="bg-amber-50 border-b"><div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center gap-4 justify-between">
      <div className="leading-none"><b className="text-3xl font-black text-navy">Shopza</b><span className="block text-sm font-bold text-amber-700">by FlyMyCart</span></div>
      <div className="flex items-center gap-2 flex-1 max-w-md"><Search className="text-slate-400"/><input className="input" placeholder="Search sweets, brands…" value={q} onChange={e => setQ(e.target.value)}/></div>
      <div className="flex gap-3 items-center"><Link to="/signin" className="btn border border-navy text-navy !py-2">Sign in</Link>
      <span className="btn bg-navy text-white !py-2"><ShoppingCart size={18}/>Cart {count}</span></div>
    </div>
    <div className="max-w-7xl mx-auto px-4 py-2 flex gap-5 overflow-x-auto no-scrollbar text-sm font-bold text-navy whitespace-nowrap">
      {['All categories','Sweets & Snacks','Ethnic Wear','Gifts & Decor','Pooja Essentials','Spices & Staples','Famous brands','Diwali gifting'].map(c => <span key={c}>{c}</span>)}
    </div></div>

    <section className="bg-gradient-to-r from-amber-100 to-rose-50"><div className="max-w-7xl mx-auto px-4 py-12 grid lg:grid-cols-2 gap-10 items-center">
      <div><div className="flex flex-wrap gap-2 text-xs font-extrabold">{['Packed in India','Named brands','Delivery abroad','Shipped by FlyMyCart'].map(t => <span key={t} className="bg-white rounded-full px-3 py-1">{t}</span>)}</div>
      <p className="font-bold text-amber-700 mt-5">Festive season</p>
      <h1 className="text-5xl font-black text-navy mt-1">Indian products,<br/>shipped to you</h1>
      <p className="text-slate-600 mt-4 text-lg">Buy Indian sweets, ethnic wear and brass pooja items here. We pack your order in India and ship it to your address.</p>
      <a href="#products" className="btn bg-navy text-white mt-6">Shop the collection</a>
      <p className="text-sm text-slate-500 mt-3">FlyMyCart ships every Shopza order from India.</p></div>
      <img src="/images/shopza-hero.webp" alt="Welcome to Shopza" fetchPriority="high" className="rounded-3xl shadow-2xl w-full"/>
    </div></section>

    <Section eyebrow="Categories" title="Shop by category">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">{cats.map(([t,d,img]) => (
        <Fade key={t}><div className="card overflow-hidden h-full hover:-translate-y-1 hover:shadow-xl group"><img src={img} alt={t} loading="lazy" className="h-36 w-full object-cover group-hover:scale-105 transition duration-500"/>
        <div className="p-4"><b className="text-navy">{t}</b><p className="text-sm text-slate-500">{d}</p></div></div></Fade>))}</div>
    </Section>

    <section className="bg-navy text-white py-14"><div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-10">
      <div><Badge>Shop and ship</Badge><h2 className="text-3xl font-black mt-3">Shop from any brand. We ship it to you.</h2>
      <p className="text-slate-300 mt-3">Buy from an Indian brand yourself. Send the order to our address in India. We pack it and ship it to you.</p>
      <ol className="mt-6 space-y-4">{[['Shop from a brand','Order on the brand website or app, or buy it in a store.'],['Send it to our address in India','Use the address on this page as the delivery address.'],['We pack and ship it','We pack the items and ship them to your address.']].map(([t,d],i) => (
        <li key={t} className="flex gap-3"><span className="bg-sun text-navy font-black rounded-full w-8 h-8 grid place-items-center shrink-0">{i+1}</span><span><b>{t}</b><span className="block text-slate-300 text-sm">{d}</span></span></li>))}</ol></div>
      <div className="bg-white text-navy rounded-3xl p-6 self-start"><b>Send your orders to</b>
        <p className="mt-2 font-extrabold">Fly My Cart</p>
        <p className="text-slate-600">Basement, 28, RHB Pearl, 5th D Main Rd, HRBR Layout 2nd Block, Kalyan Nagar, Bengaluru, Karnataka 560043</p>
        <p className="font-bold mt-2">{PHONE}</p>
        <button className="btn bg-navy text-white mt-4 !py-2" onClick={() => navigator.clipboard?.writeText('Fly My Cart, Basement, 28, RHB Pearl, 5th D Main Rd, HRBR Layout 2nd Block, Kalyan Nagar, Bengaluru, Karnataka 560043, +91 99457 86417')}><Copy size={16}/>Copy address</button>
        <img src="/images/taste-india.webp" alt="Taste of India delivered worldwide" loading="lazy" className="rounded-2xl mt-5 w-full"/></div>
    </div></section>

    <section id="products" className="py-14"><div className="max-w-7xl mx-auto px-4">
      <h2 className="text-3xl font-black text-navy">Kanti Sweets</h2>
      <p className="text-slate-500">Kanti Sweets makes these sweets with ghee and nuts. Prices are in rupees.</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-7">
        {shown.map(p => (
          <div key={p.name} className="card overflow-hidden flex flex-col hover:-translate-y-1 hover:shadow-xl group">
            <div className="relative"><img src={p.img} alt={p.name} loading="lazy" className="h-52 w-full object-cover group-hover:scale-105 transition duration-500"/>
            <span className="absolute top-3 left-3 bg-sun text-navy text-xs font-black rounded-full px-3 py-1">{p.tag}</span></div>
            <div className="p-5 flex flex-col grow"><b className="text-navy text-lg">{p.name}</b>
            <p className="text-sm text-slate-500 mt-1">{p.desc}</p>
            {p.rating && <p className="flex items-center gap-1 text-sm font-bold mt-2"><Star size={15} className="text-amber-400" fill="currentColor"/>{p.rating}</p>}
            <div className="flex flex-wrap gap-1.5 mt-3">{p.sizes.map(s => <span key={s} className="text-xs bg-slate-100 rounded-full px-2 py-1 font-semibold">{s}</span>)}</div>
            <p className="mt-3"><b className="text-xl text-navy">₹{p.price.toLocaleString('en-IN')}</b> <s className="text-slate-400">₹{p.mrp.toLocaleString('en-IN')}</s> <span className="text-wa font-bold text-sm">{p.off}</span></p>
            <p className="text-xs text-slate-500">{p.per}</p>
            <button className="btn bg-brand text-white w-full mt-4 !py-2.5" onClick={() => setCart({...cart,[p.name]:(cart[p.name]||0)+1})}>
              Add to cart{cart[p.name] ? ` (${cart[p.name]})` : ''}</button></div>
          </div>))}
      </div>
      {count>0 && <div className="card p-5 mt-6 flex flex-wrap justify-between items-center gap-4">
        <b className="text-navy">Cart total: ₹{total.toLocaleString('en-IN')} <span className="text-slate-500 font-semibold text-sm">(prices in Indian rupees; international shipping quoted separately{isLoggedIn() ? '; order is saved to your account' : '; sign in to save the order'})</span></b>
        <button className="btn bg-wa text-white" onClick={checkout}>Checkout on WhatsApp</button></div>}
      {orderMsg && <p className="text-sm font-semibold text-navy bg-blue-50 rounded-xl p-3 mt-4">{orderMsg}</p>}
      <p className="text-center text-slate-500 mt-8">Gift boxes, sweet hampers and celebration packs are in the list above.</p>
    </div></section>

    <Section eyebrow="Brands" title="Brands you can order from" sub="Tell us the brand and the product. We buy it in India and ship it to you.">
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">{BRANDS.map(([t,d,cta]) => (
        <div key={t} className="card p-5 hover:-translate-y-1 hover:shadow-xl"><b className="text-navy">{t}</b><p className="text-sm text-slate-500 mt-1">{d}</p>
        <a className="text-brand font-bold text-sm inline-block mt-3" target="_blank" rel="noreferrer" href={waLink(`Hi Shopza, I want to shop from ${t}.`)}>{cta}</a></div>))}</div>
    </Section>

    <section className="bg-amber-50 py-14"><div className="max-w-7xl mx-auto px-4">
      <h2 className="text-3xl font-black text-navy">Festival products from India</h2>
      <p className="text-slate-500">Pick a festival. We buy the items in India and ship them to you.</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-7">
        {[['Dussehra','Golu dolls, puja essentials, sweets and festive décor','/images/golu.webp'],['Diwali Collection','Diyas, sweets, rangoli, puja essentials and festive wear','/images/diwali.webp'],['Christmas','Cakes, decorations, gifts and festive outfits','/images/christmas.webp'],['New Year','Party props, treats, gifts and gadgets','/images/newyear.webp'],['Holi Specials','Holi colours and festive treats','/images/holi.webp']].map(([t,d,img]) => (
          <div key={t} className="card overflow-hidden hover:-translate-y-1 hover:shadow-xl group"><img src={img} alt={t} loading="lazy" className="h-32 w-full object-cover group-hover:scale-105 transition duration-500"/>
          <div className="p-4"><b className="text-navy">{t}</b><p className="text-sm text-slate-500">{d}</p>
          <a className="text-brand font-bold text-sm" target="_blank" rel="noreferrer" href={waLink(`Hi Shopza, I want ${t} products shipped.`)}>Shop these products</a></div></div>))}
      </div>
      <div className="card p-7 mt-10">
        <h3 className="font-black text-navy text-2xl">Cannot find it? We buy it in India for you</h3>
        <p className="text-slate-500 mt-1">Tell us what you need from a shop in India. We buy it, pack it and ship it to your address.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
          {[['Spices & Staples','Masalas, ready mixes, tea and staples'],['Food Items','Pickles, flours, local snacks'],['Electronics','Mixer grinders, 110V appliances'],['Fashion & Sarees','Kanchipuram sarees, kurtas, sets'],['Kitchen & Brass','Brass idli pots, cast iron'],['Decoration Items','Torans, urli, brass diyas']].map(([t,d]) => (
            <div key={t} className="border rounded-2xl p-4"><b className="text-navy">{t}</b><p className="text-sm text-slate-500">{d}</p>
            <a className="text-brand font-bold text-sm" target="_blank" rel="noreferrer" href={waLink(`Hi Shopza, please source ${t} for me.`)}>Send an enquiry</a></div>))}
        </div>
      </div>
      <h3 className="font-black text-navy text-2xl mt-12 text-center">How Shopza works</h3>
      <div className="grid md:grid-cols-3 gap-5 mt-6">
        {[['Add to cart or enquire','Pick a priced item, or ask us about a product you cannot find.'],['We confirm the price and shipping','Our team in India checks stock and sends your quote on WhatsApp or email.'],['FlyMyCart ships it','We pack the order in India. The carrier delivers it to your address.']].map(([t,d],i) => (
          <div key={t} className="card p-6 text-center"><span className="bg-navy text-sun font-black rounded-full w-10 h-10 grid place-items-center mx-auto">{i+1}</span>
          <b className="block text-navy mt-3">{t}</b><p className="text-sm text-slate-500 mt-1">{d}</p></div>))}
      </div>
    </div></section>
  </>)
}

/* ---------------- OFFERS ---------------- */
export function OffersPage() {
  const [copied, setCopied] = useState('')
  const [offers, setOffers] = useState(null)
  useEffect(() => {
    api('/api/offers').then(list => setOffers(Array.isArray(list) ? list : [])).catch(() => setOffers([]))
  }, [])
  const fallback = [{ id: 'xmas15', code: 'XMAS15', title: 'Christmas Special', discount_percent: 15,
    description: 'Get 15% off your courier booking. Pickup in Bengaluru is free.',
    valid_from: '2026-12-01', valid_to: '2026-12-31', image_url: '/offers/christmas-special.svg' }]
  const list = offers === null ? [] : (offers.length ? offers : fallback)
  const fmt = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN') : ''
  return (<section className="py-14 bg-slate-50 min-h-[60vh]"><div className="max-w-6xl mx-auto px-4">
    <div className="text-center"><Badge>Active offers</Badge><h1 className="text-4xl font-black text-navy mt-3">Courier offers</h1>
    <p className="text-slate-500 mt-2">Copy a code and use it when you book. Each card shows the discount and the last date.</p></div>
    {offers === null ? <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10" aria-label="Loading offers">{[0,1,2].map(i => <div key={i} className="card overflow-hidden"><div className="skeleton h-36"/><div className="p-4 space-y-3"><div className="skeleton h-5 rounded"/><div className="skeleton h-4 rounded w-2/3"/><div className="skeleton h-10 rounded-xl w-1/2"/></div></div>)}</div> : (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
      {list.map(o => (
        <Fade key={o.id}><div className="card overflow-hidden h-full flex flex-col hover:-translate-y-1 hover:shadow-xl">
          {o.image_url
            ? <img src={o.image_url} alt={o.title} loading="lazy" className="w-full h-36 object-cover"/>
            : <div className="w-full h-36 bg-gradient-to-br from-navy via-brand to-sky-400 text-white grid place-items-center">
                <div className="text-center"><p className="text-4xl font-black">{o.discount_percent}% OFF</p>
                <p className="font-bold mt-1 text-sky-100">{o.title}</p></div>
              </div>}
          <div className="p-4 flex flex-col flex-1"><h2 className="text-xl font-black text-navy">{o.title}</h2>
          {o.description && <p className="text-slate-600 mt-2">{o.description}</p>}
          <p className="mt-5 font-bold text-navy">Use this code</p>
          <button onClick={() => { navigator.clipboard?.writeText(o.code); setCopied(o.code) }}
            className="border-2 border-dashed border-brand text-brand font-black text-lg rounded-xl px-4 py-2 mt-1 flex items-center gap-2 self-start transition hover:bg-blue-50 active:scale-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{o.code} <Copy size={18}/></button>
          {copied === o.code && <p className="text-wa font-bold text-sm mt-2">Code copied. Paste it when you book.</p>}
          {(o.valid_from || o.valid_to) && <p className="text-sm text-slate-500 mt-3">Valid {o.valid_from ? `from ${fmt(o.valid_from)}` : ''}{o.valid_to ? ` to ${fmt(o.valid_to)}` : ''}</p>}
          <Link to="/shipping_rate" className="btn bg-brand text-white mt-5 self-start">Use this offer</Link></div>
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
  const imgs = ['/images/team.webp','/images/shop-ship.webp','/images/decor.webp','/images/ethnic.webp','/images/snacks.webp','/images/taste-india.webp','/images/festive.webp','/images/pickles.webp','/images/warehouse.webp','/images/diwali.webp','/images/holi.webp','/images/christmas.webp','/images/newyear.webp','/images/golu.webp']
  return (<section className="py-14 bg-slate-50"><div className="max-w-7xl mx-auto px-4">
    <div className="text-center"><h1 className="text-4xl font-black text-navy">Videos</h1>
    <p className="text-slate-500 mt-2">Short videos about packing, gifting and sending parcels from India.</p></div>
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
      {VIDEOS.map((v,i) => (
        <Fade key={v}><a href="https://www.instagram.com/flymycart/" target="_blank" rel="noreferrer" className="card overflow-hidden block group">
          <div className="relative"><img src={imgs[i%imgs.length]} alt={v} loading="lazy" className="h-52 w-full object-cover group-hover:scale-105 transition duration-500"/>
          <span className="absolute inset-0 grid place-items-center"><span className="bg-navy/80 text-sun rounded-full p-4"><Play fill="currentColor"/></span></span></div>
          <p className="p-5 font-bold text-navy">{v}</p></a></Fade>))}
    </div>
    {feedPages.length > 0 && (<>
      <h2 className="text-3xl font-black text-navy text-center mt-14">Guides from FlyMyCart</h2>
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
    <p className="text-center mt-8 text-slate-500">More videos on <a className="text-brand font-bold" href="https://www.instagram.com/flymycart/" target="_blank" rel="noreferrer">Instagram</a> · <a className="text-brand font-bold" href="https://www.facebook.com/flymycart" target="_blank" rel="noreferrer">Facebook</a></p>
  </div></section>)
}

/* ---------------- TRACK ---------------- */
export function TrackPage() {
  const [awb, setAwb] = useState(''); const [res, setRes] = useState(null); const [err, setErr] = useState('')
  const submit = async e => { e.preventDefault(); setErr(''); setRes(null)
    if (awb.trim().length < 6) return setErr('Enter a valid AWB / tracking number (min 6 characters).')
    try { setRes(await api(`/api/track/${encodeURIComponent(awb.trim().toUpperCase())}`)) }
    catch (e2) { setErr(e2.status === 404 ? e2.message
      : `Tracking backend not reachable right now. Confirm live status on WhatsApp ${PHONE}.`) } }
  const label = s => s.replaceAll('_',' ').replace(/\b\w/g, c => c.toUpperCase())
  return (<section className="py-14 bg-slate-50 min-h-[65vh]"><div className="max-w-3xl mx-auto px-4">
    <div className="text-center"><Badge>Shipment tracking</Badge><h1 className="text-4xl font-black text-navy mt-3">Track your shipment</h1>
    <p className="text-slate-500 mt-2">Enter the AWB number from your booking. We show each scan we have for it.</p></div>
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
      <a className="btn bg-wa text-white" target="_blank" rel="noreferrer" href={waLink(`Hi FlyMyCart, please share live status for AWB ${res.awb}.`)}>Ask us on WhatsApp</a>
    </motion.div>}
  </div></section>)
}

/* ---------------- AUTH / VENDOR / PROFILE (FastAPI backend) ---------------- */
function AuthShell({ title, sub, children }) {
  return (<section className="py-14 bg-slate-50 min-h-[65vh]"><div className="max-w-md mx-auto px-4">
    <div className="card p-8"><div className="text-navy text-2xl font-black text-center">Fly<span className="text-brand">My</span>Cart</div>
    <h1 className="text-3xl font-black text-navy text-center mt-4">{title}</h1><p className="text-slate-500 text-center mt-1">{sub}</p>
    <div className="mt-6">{children}</div>
    </div></div></section>)
}
const ErrBox = ({ msg }) => msg
  ? <p className="text-sm font-semibold text-red-600 bg-red-50 rounded-xl p-3">{msg}</p> : null

export function SignInPage() {
  const [form, setForm] = useState({ email:'', password:'' })
  const [err, setErr] = useState(''); const navigate = useNavigate()
  const submit = async e => { e.preventDefault(); setErr('')
    try { const r = await api('/api/auth/login', { method:'POST', body: form })
      setToken(r.access_token); navigate('/profile') }
    catch (e2) { setErr(e2.message) } }
  return <AuthShell title="Sign in" sub="Use the email and password you signed up with.">
    <form onSubmit={submit} className="space-y-4">
      <input className="input" type="email" required placeholder="Email address" value={form.email} onChange={e => setForm({...form, email:e.target.value})}/>
      <input className="input" type="password" required minLength={6} placeholder="Password" value={form.password} onChange={e => setForm({...form, password:e.target.value})}/>
      <ErrBox msg={err}/>
      <button className="btn bg-brand text-white w-full">Sign in</button>
      <p className="text-center text-sm">New here? <Link className="text-brand font-bold" to="/signup">Create an account</Link></p>
    </form></AuthShell>
}
export function SignUpPage() {
  const [form, setForm] = useState({ name:'', email:'', phone:'', password:'' })
  const [err, setErr] = useState('')
  const navigate = useNavigate()
  const set = key => event => setForm({ ...form, [key]: event.target.value })
  const submit = async event => {
    event.preventDefault()
    setErr('')
    try {
      const response = await api('/api/auth/signup', { method:'POST', body: form })
      setToken(response.access_token)
      navigate('/profile')
    } catch (error) {
      setErr(error.message)
    }
  }
  return <AuthShell title="Create an account" sub="You need an account to book a courier and save Shopza orders.">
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
  return <AuthShell title="Sell through Shopza" sub="Tell us what you sell. We reply with the next step.">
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
      <p className="text-center text-sm">Prefer to chat? <a className="text-brand font-bold" href={waLink('Hi, I want to become a FlyMyCart vendor.')} target="_blank" rel="noreferrer">Chat on WhatsApp</a></p>
    </form></AuthShell>
}
export function ProfilePage() {
  const [me, setMe] = useState(null); const [bookings, setBookings] = useState([])
  const [orders, setOrders] = useState([]); const [err, setErr] = useState('')
  const navigate = useNavigate()
  useEffect(() => {
    if (!isLoggedIn()) return
    api('/api/auth/me', { auth:true }).then(setMe).catch(e => {
      if (e.status === 401) setToken(null); setErr(e.message) })
    api('/api/bookings', { auth:true }).then(setBookings).catch(() => {})
    api('/api/shopza/orders', { auth:true }).then(setOrders).catch(() => {})
  }, [])
  if (!isLoggedIn()) return (<section className="py-14 bg-slate-50 min-h-[65vh]"><div className="max-w-md mx-auto px-4 text-center">
    <div className="card p-8"><h1 className="text-3xl font-black text-navy">My account</h1>
    <p className="text-slate-500 mt-2">Sign in to see your bookings, Shopza orders and AWB numbers.</p>
    <div className="flex gap-3 justify-center mt-6"><Link to="/signin" className="btn bg-brand text-white">Sign in</Link>
    <Link to="/signup" className="btn bg-sun text-navy">Create an account</Link></div></div></div></section>)
  return (<section className="py-14 bg-slate-50 min-h-[65vh]"><div className="max-w-5xl mx-auto px-4">
    <div className="flex flex-wrap justify-between items-center gap-4">
      <div><h1 className="text-4xl font-black text-navy">My account</h1>
      <p className="text-slate-500 mt-1">{me ? `${me.name} · ${me.email}${me.phone ? ` · ${me.phone}` : ''}` : 'Loading…'}</p></div>
      <button className="btn border border-navy text-navy !py-2" onClick={() => { setToken(null); navigate('/signin') }}>Sign out</button>
    </div>
    <ErrBox msg={err}/>
    <h2 className="text-2xl font-black text-navy mt-10">My bookings</h2>
    {bookings.length === 0 ? <p className="text-slate-500 mt-2">No bookings yet. <Link className="text-brand font-bold" to="/shipping_rate">Get a quote and book</Link></p>
    : <div className="space-y-3 mt-4">{bookings.map(b => (
      <div key={b.id} className="card p-5 flex flex-wrap justify-between gap-3">
        <span><b className="text-navy">AWB {b.awb}</b><span className="block text-sm text-slate-500">
          {b.carrier || b.shipment_type}{b.destination_country && ` to ${b.destination_country}`} · {b.chargeable_weight_kg} kg · Est. ₹{b.estimated_price.toLocaleString('en-IN')}</span></span>
        <span className="flex items-center gap-3"><span className="bg-blue-50 text-brand font-bold text-sm rounded-full px-3 py-1">{b.status.replaceAll('_',' ')}</span>
        <Link className="text-brand font-bold text-sm" to="/track">Track it</Link></span>
      </div>))}</div>}
    <h2 className="text-2xl font-black text-navy mt-10">My Shopza orders</h2>
    {orders.length === 0 ? <p className="text-slate-500 mt-2">No Shopza orders yet. <Link className="text-brand font-bold" to="/shopza">Shop now</Link></p>
    : <div className="space-y-3 mt-4">{orders.map(o => (
      <div key={o.id} className="card p-5 flex flex-wrap justify-between gap-3">
        <span><b className="text-navy">Order #{o.id}</b><span className="block text-sm text-slate-500">
          {o.items.map(i => `${i.product_name} x${i.quantity}`).join(', ')}</span></span>
        <span className="text-right"><b className="text-navy">₹{o.total.toLocaleString('en-IN')}</b>
        <span className="block text-sm text-slate-500">{o.status} · payment {o.payment_status} ({o.payment_method})</span></span>
      </div>))}</div>}
  </div></section>)
}

/* Legal pages. The text is a placeholder. */
export function LegalPage({ kind }) {
  const terms = kind === 'terms'
  return (<section className="py-14"><div className="max-w-3xl mx-auto px-4">
    <h1 className="text-4xl font-black text-navy">{terms ? 'Terms and conditions' : 'Privacy policy'}</h1>
    <p className="text-xs text-amber-700 bg-amber-50 rounded-xl p-3 mt-4"><b>Placeholder.</b> This page has no official legal text yet. Add the official text before you take real orders.</p>
    <div className="prose mt-6 space-y-4 text-slate-600 leading-relaxed">
      {terms ? <>
        <p>Fly My Cart International Courier is run by GoViaFly Cargo and Logistics Pvt Ltd. We book international and domestic courier shipments from Bengaluru, India.</p>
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
