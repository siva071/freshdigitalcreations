import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api, getToken, setToken, isLoggedIn } from './lib/api.js'
import { motion } from 'framer-motion'
import { Plane, ShoppingBag, Truck, PackageSearch, Globe2, MapPin, CheckCircle2, ChevronDown, Gift, Play, Search, ShoppingCart, Star, Copy, ArrowRight, BadgeCheck, FileText, Boxes, Home } from 'lucide-react'
import { Badge, Fade, QuoteWidget, TrustRow, Stars } from './components.jsx'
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
          <Badge>International &amp; Domestic Courier</Badge>
          <h1 className="text-5xl md:text-6xl font-black leading-[1.05] mt-4">Courier at<br/><span className="text-sun">Low Rate</span></h1>
          <p className="text-xl mt-4 text-blue-100">Send Documents &amp; Parcels Worldwide from India</p>
          <div className="flex flex-wrap gap-3 mt-6 font-bold text-sm">
            <span className="bg-white/10 rounded-full px-4 py-2">✓ Trusted Global Partners</span>
            <span className="bg-white/10 rounded-full px-4 py-2">✓ Doorstep Pickup</span>
            <span className="bg-white/10 rounded-full px-4 py-2">✓ Best Price Guarantee</span>
          </div>
          <div className="flex gap-3 mt-8 flex-wrap">
            <Link to="/shipping_rate" className="btn bg-sun text-navy">Get Shipping Rate</Link>
            <Link to="/track" className="btn bg-white/10 text-white border border-white/30"><PackageSearch size={18}/>Track Package</Link>
          </div>
          <img src="/images/hero-courier.webp" alt="FlyMyCart courier with parcel" fetchPriority="high" className="rounded-3xl mt-10 w-full max-w-md shadow-2xl" />
        </motion.div>
        <motion.div initial={{opacity:0,y:30}} animate={{opacity:1,y:0}} transition={{duration:.6,delay:.15}}>
          <QuoteWidget />
          <div className="grid grid-cols-3 gap-3 mt-4 text-center text-sm font-bold">
            <div className="bg-white/10 rounded-2xl p-3">International Courier<br/><span className="text-sun">240+ Countries</span></div>
            <div className="bg-white/10 rounded-2xl p-3">Domestic Pan-India<br/><span className="text-sun">All Pincodes</span></div>
            <div className="bg-white/10 rounded-2xl p-3">Track Package<br/><span className="text-sun">Live GPS</span></div>
          </div>
        </motion.div>
      </div>
    </section>

    <section id="services" className="py-14"><div className="max-w-7xl mx-auto px-4">
      <div className="grid md:grid-cols-3 gap-6">
        {[
          [Plane,'International Courier','Send parcels & documents to 240+ countries at the best rates.','FedEx · DHL · UPS · Aramex','/shipping_rate','/images/fedex-plane.webp'],
          [ShoppingBag,'Shopza','Shop directly from global stores at factory prices & ship to India.','Amazon · Flipkart · eBay & more','/shopza','/images/shopza-hero.webp'],
          [Truck,'Domestic Courier','Fast & reliable courier delivery anywhere across India.','Blue Dart · Delhivery','/domestic-quote','/images/team.webp'],
        ].map(([Icon,t,d,brands,to,img]) => (
          <Fade key={t}><Link to={to} className="card overflow-hidden block hover:-translate-y-1 transition">
            <img src={img} alt={t} loading="lazy" className="h-44 w-full object-cover" />
            <div className="p-6"><span className="bg-blue-50 text-brand rounded-2xl p-3 inline-block"><Icon/></span>
            <h3 className="font-black text-xl text-navy mt-3">{t}</h3><p className="text-slate-500 mt-1">{d}</p>
            <p className="font-extrabold text-navy mt-3">{brands}</p></div></Link></Fade>))}
      </div>
      <div className="mt-8"><TrustRow/></div>
    </div></section>

    <Section eyebrow="Shop & Ship" title={<>Everything Managed in <span className="text-brand">One App</span></>}
      sub="A simple and end-to-end experience for shopping and shipping, with full visibility and all documents in one place.">
      <div className="grid md:grid-cols-4 gap-5">
        {[['Direct Seller Pricing','Pay the actual seller’s price'],['Zero Product Commission','No extra markup or hidden cost'],['Competitive Shipping Rates','Reliable and cost-effective options'],['Complete Documentation & AWB','Invoice, airway bill and all shipping paperwork']].map(([t,d]) => (
          <Fade key={t}><div className="card p-6 h-full"><BadgeCheck className="text-wa"/><h3 className="font-extrabold text-navy mt-3">{t}</h3><p className="text-slate-500 text-sm mt-1">{d}</p></div></Fade>))}
      </div>
      <div className="flex flex-wrap justify-center gap-3 mt-10 font-bold text-navy">
        {['Choose Products or Book Courier','Confirm Product & Shipping Cost','We Purchase / Collect','Packing, Invoice & AWB','Dispatch & Live Tracking','Doorstep Delivery'].map((s,i) => (
          <span key={s} className="flex items-center gap-3"><span className="bg-navy text-white rounded-full w-8 h-8 grid place-items-center">{i+1}</span>{s}{i<5 && <ArrowRight className="text-slate-300"/>}</span>))}
      </div>
      <p className="text-center text-slate-500 mt-6">My Orders · Shipping Quote · Download Invoice · AWB · Track Shipment · Support — get all your order details, invoices and AWB in the app without any separate request.</p>
    </Section>

    <Section dark eyebrow="From India to the World" title="We are Available in Bengaluru & Serving 240+ Countries" sub="Fully Made in India, for Indians Worldwide">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-5 text-center">
        {[['240+','Countries Covered','Every continent connected'],['50K+','Parcels Delivered','Families & businesses served'],['99.8%','On-Time Transit','Direct flight logistics'],['40%','Volume Savings','Via smart repacking'],['4.9★','Customer Rating','From 1,200+ Google reviews']].map(([n,t,d]) => (
          <div key={t} className="bg-white/5 border border-white/10 rounded-3xl p-6"><div className="text-4xl font-black text-sun">{n}</div><b className="block mt-2">{t}</b><span className="text-sm text-slate-400">{d}</span></div>))}
      </div>
    </Section>

    <Section eyebrow="Carrier Ecosystem" title="World’s Best Courier Networks in One Place"
      sub="Compare service levels, transit windows, and prices across leading global couriers with our negotiated enterprise discounts.">
      <div className="overflow-x-auto card"><table className="w-full text-left min-w-[820px]">
        <thead className="bg-navy text-white"><tr>{['Carrier Network','Typical Transit','Doorstep Pickup','Tracking & Alerts','Coverage','Service Badge'].map(h => <th key={h} className="p-4">{h}</th>)}</tr></thead>
        <tbody>{CARRIERS.map(c => (
          <tr key={c.name} className="border-t hover:bg-blue-50/50">
            <td className="p-4"><div className="flex gap-3 items-center"><img src={c.img} alt={c.name} loading="lazy" className="w-16 h-11 object-cover rounded-xl"/><span><b className="text-navy">{c.name}</b><span className="block text-sm text-slate-500">{c.desc}</span></span></div></td>
            <td className="p-4 font-bold">{c.transit}</td><td className="p-4 text-wa font-bold">✓ Free Doorstep</td>
            <td className="p-4">{c.tracking}</td><td className="p-4">{c.coverage}</td>
            <td className="p-4"><span className="rounded-full px-3 py-1 text-xs font-extrabold text-white" style={{background:c.color}}>{c.badge}</span></td>
          </tr>))}</tbody></table></div>
    </Section>

    <section className="bg-amber-50 py-14"><div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-10 items-center">
      <Fade><img src="/images/shop-ship.webp" alt="Shop & ship with Shopza" loading="lazy" className="rounded-3xl shadow-xl w-full"/></Fade>
      <Fade><Badge>Shopza by FlyMyCart</Badge>
        <h2 className="text-3xl md:text-4xl font-black text-navy mt-3">Discover the Best of India</h2>
        <p className="text-slate-600 mt-3">Explore authentic Indian products, handcrafted festive sweets, royal ethnic wear and divine brass pooja essentials delivered to your doorstep worldwide.</p>
        <div className="flex gap-3 mt-6"><Link to="/shopza" className="btn bg-navy text-white">Shop festive collection</Link>
        <Link to="/offers" className="btn bg-white text-navy border"><Gift size={18}/>Offers</Link></div>
        <p className="text-sm text-slate-500 mt-4">Shipped from India by FlyMyCart International Courier</p></Fade>
    </div></section>

    <Section eyebrow="Verified Customer Feedback" title="Loved by Families, Students & Businesses"
      sub="Read genuine reviews from over 1,200+ customers who trust FlyMyCart with their worldwide shipments. Google Reviews 4.7 (958)">
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {REVIEWS.map(([name, text]) => (
          <Fade key={name}><div className="card p-6 h-full"><Stars/><p className="text-slate-600 mt-3 text-[15px] leading-relaxed">{text}</p>
          <div className="flex items-center gap-3 mt-4"><span className="w-10 h-10 rounded-full bg-navy text-sun grid place-items-center font-black">{name[0]}</span><b className="text-navy">{name}</b></div></div></Fade>))}
      </div>
    </Section>

    <Section eyebrow="Frequently Asked Questions" title="Everything You Need to Know Before Shipping"
      sub="Have questions about custom duties, packing, or prohibited items? We are here to help.">
      <div className="max-w-3xl mx-auto space-y-3">
        {FAQS.map(([q,a],i) => (
          <div key={q} className="card overflow-hidden">
            <button className="w-full flex justify-between items-center gap-4 p-5 font-extrabold text-navy text-left" onClick={() => setFaq(faq===i?-1:i)}>{q}<ChevronDown className={faq===i?'rotate-180 transition':'transition'}/></button>
            {faq===i && <p className="px-5 pb-5 text-slate-600">{a}</p>}
          </div>))}
      </div>
    </Section>

    <section className="bg-gradient-to-r from-brand to-navy text-white py-16"><div className="max-w-5xl mx-auto px-4 text-center">
      <Badge>Instant International Dispatch</Badge>
      <h2 className="text-3xl md:text-4xl font-black mt-3">Ready to Ship Your Parcel Across the Globe?</h2>
      <p className="text-blue-100 mt-3">Get real-time discounted quotes in under 30 seconds. Enjoy free doorstep pickup, custom vacuum packing, and reliable door-to-door delivery.</p>
      <div className="flex flex-wrap justify-center gap-3 mt-7">
        <Link to="/shipping_rate" className="btn bg-sun text-navy">Calculate Shipping Rate Now</Link>
        <a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-wa text-white">Chat on WhatsApp (+91 9945786417)</a>
        <a href="tel:+919945786417" className="btn bg-white/10 border border-white/30 text-white">Call: +91 9945786417</a>
      </div>
      <div className="flex flex-wrap justify-center gap-6 mt-8 font-bold text-sm"><span>✓ Zero Hidden Fees</span><span>✓ Free Doorstep Pickup in Bangalore</span><span>✓ 240+ Countries Covered</span><span>✓ Live GPS Tracking</span></div>
    </div></section>
  </>)
}

/* ---------------- SHIPPING RATE / DOMESTIC ---------------- */
// Estimate-only rate table (placeholder logic — confirm live price on WhatsApp). NOT the real price list.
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
      ? [['Blue Dart','1-3 Days',1.15],['Delhivery','2-4 Days',1]]
      : [['DHL Express','2-4 Days',1.18],['FedEx Priority','3-5 Days',1.08],['UPS Worldwide','3-5 Days',1],['Aramex Priority','2-4 Days',0.94]]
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
        pickup_pincode: fromPin, delivery_pincode: toPin, category: cat, weight_kg: w,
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
      setBookMsg(`Booked ✓ Your AWB is ${b.awb}. Track it on the Track page. Estimated ₹${b.estimated_price.toLocaleString('en-IN')} (final price after pickup re-weigh).`)
    } catch (e2) { setBookMsg(e2.message) }
  }
  return (<>
    <section className="bg-navy text-white py-12"><div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-8 items-center">
      <div><h1 className="text-4xl font-black">Fly My Cart International Courier</h1>
      <div className="flex gap-2 mt-5">{['International','Domestic'].map(t => (
        <button key={t} onClick={() => { setTab(t); setResult(null) }} className={`btn !py-2 ${tab===t ? 'bg-sun text-navy' : 'bg-white/10 text-white'}`}>{t}</button>))}</div>
      <p className="text-blue-100 mt-4">Get {tab.toLowerCase()} shipping rates {tab==='International' ? 'from India to 240+ countries' : 'across all Indian pincodes'}.</p></div>
      <img src="/images/fedex-plane.webp" alt="Cargo aircraft taking off with courier boxes" loading="lazy" className="rounded-3xl h-52 w-full object-cover"/>
    </div></section>
    <section className="py-12 bg-slate-50"><div className="max-w-4xl mx-auto px-4">
      <form onSubmit={submit} className="card p-7">
        {tab==='International' ? <>
          <label className="font-bold text-navy">Destination Country *</label>
          <select className="input mt-1" value={country} onChange={e => setCountry(e.target.value)}><option value="">Select country</option>{COUNTRIES.map(c => <option key={c}>{c}</option>)}</select>
        </> : <div className="grid sm:grid-cols-2 gap-4">
          <div><label className="font-bold text-navy">Pickup Pincode *</label><input className="input mt-1" maxLength={6} value={fromPin} onChange={e => setFromPin(e.target.value.replace(/\D/g,''))} placeholder="560043"/></div>
          <div><label className="font-bold text-navy">Delivery Pincode *</label><input className="input mt-1" maxLength={6} value={toPin} onChange={e => setToPin(e.target.value.replace(/\D/g,''))} placeholder="110001"/></div>
        </div>}
        <label className="font-bold text-navy block mt-5">Package Category *</label>
        <select className="input mt-1" value={cat} onChange={e => setCat(e.target.value)}><option value="">Select category</option>{RATE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select>
        <div className="grid sm:grid-cols-2 gap-4 mt-5">
          <div><label className="font-bold text-navy">Actual Weight (kg) *</label><input type="number" step="0.1" min="0.1" className="input mt-1" value={weight} onChange={e => setWeight(e.target.value)} placeholder="kg"/></div>
          <div><label className="font-bold text-navy">Phone Number *</label>
            <div className="flex mt-1"><span className="input !w-auto rounded-r-none bg-slate-50 font-bold">+91</span>
            <input className="input rounded-l-none" maxLength={10} value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g,''))} placeholder="India"/></div>
            <p className="text-xs text-slate-500 mt-1">We share your quote on this number.</p></div>
        </div>
        <label className="font-bold text-navy block mt-5">Package Dimensions (cm)</label>
        <div className="grid grid-cols-3 gap-3 mt-1">
          {[['l','Length'],['w','Width'],['h','Height']].map(([k,label]) => <input key={k} type="number" min="0" className="input" placeholder={label} value={dims[k]} onChange={e => setDims({...dims,[k]:e.target.value})}/>)}
        </div>
        <p className="text-sm text-slate-500 mt-2">Calculator: Chargeable weight = max(actual, dimensional). Minimum billing weight: 0.5 kg.</p>
        {err && <p className="bg-red-50 text-red-600 font-semibold rounded-xl p-3 mt-4">{err}</p>}
        <button className="btn bg-brand text-white w-full mt-6">Get Quote</button>
        <details className="mt-4 text-sm text-slate-600"><summary className="font-bold text-navy cursor-pointer">About Dimensional Weight — Show</summary>
          <p className="mt-2">Dimensional weight = (Length × Width × Height in cm) ÷ 5000. Carriers bill on whichever is higher: actual or dimensional weight.</p></details>
      </form>
      {result && <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} className="card p-7 mt-6">
        <h3 className="font-black text-navy text-xl">Estimated Carrier Rates</h3>
        <p className="text-sm text-slate-500">Chargeable weight: <b>{result.chargeable.toFixed(2)} kg</b>{result.dimW>0 && <> · Dimensional weight: {result.dimW.toFixed(2)} kg</>} · Source: <b>{result.source}</b></p>
        <div className="mt-4 space-y-3">{result.rows.map(r => (
          <div key={r.n} className="flex flex-wrap justify-between items-center gap-3 border rounded-2xl p-4">
            <span><b className="text-navy">{r.n}</b><span className="block text-sm text-slate-500">{r.t} · Free doorstep pickup</span></span>
            <span className="text-2xl font-black text-brand">₹{r.price.toLocaleString('en-IN')}</span>
            <span className="flex gap-2">
            <button className="btn bg-brand text-white !py-2 text-sm" onClick={() => book(r)}>Book</button>
            <a className="btn bg-wa text-white !py-2 text-sm" target="_blank" rel="noreferrer"
               href={waLink(`Hi FlyMyCart, I want to book ${r.n} ${tab} shipment${country?` to ${country}`:''}, ${result.chargeable.toFixed(2)} kg, category ${cat}. Estimated ₹${r.price}. Please confirm final price.`)}>Book on WhatsApp</a>
            </span>
          </div>))}</div>
        {bookMsg && <p className="text-sm font-semibold text-navy bg-blue-50 rounded-xl p-3 mt-4">{bookMsg}</p>}
        <p className="text-xs text-amber-700 bg-amber-50 rounded-xl p-3 mt-4"><b>Estimate only:</b> live DHL/FedEx/UPS/Aramex rate APIs are not connected yet. Final price is confirmed by the FlyMyCart team on WhatsApp ({PHONE}) after re-weighing at pickup. Booking needs sign-in.</p>
      </motion.div>}
      <div className="grid md:grid-cols-3 gap-5 mt-10">
        {[[Globe2,'Worldwide Shipping','International shipping through available courier partners across 220+ countries and territories.'],
          [PackageSearch,'Shipment Tracking','Track international shipment progress with end-to-end real-time milestone updates.'],
          [Boxes,'Shipping Support','Get assistance with international shipping queries, customs documentation, and packaging.']].map(([Icon,t,d]) => (
          <div key={t} className="card p-6"><Icon className="text-brand"/><h3 className="font-extrabold text-navy mt-3">{t}</h3><p className="text-sm text-slate-500 mt-1">{d}</p></div>))}
      </div>
      <div className="card p-6 mt-6 flex flex-wrap justify-between items-center gap-4">
        <span><b className="text-navy text-lg">Need Help?</b><span className="block text-slate-500 text-sm">Get support for international shipping quotes, documentation, and shipments.</span></span>
        <a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-navy text-white">Contact Support</a>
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
        setOrderMsg(`Order #${order.id} placed ✓ Total ₹${order.total.toLocaleString('en-IN')} (payment pending — confirm on WhatsApp).`)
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
      <div><div className="flex flex-wrap gap-2 text-xs font-extrabold">{['Direct from India','Authentic brands','Worldwide delivery','Shipped by FlyMyCart'].map(t => <span key={t} className="bg-white rounded-full px-3 py-1">✓ {t}</span>)}</div>
      <p className="font-bold text-amber-700 mt-5">Festive season exclusive</p>
      <h1 className="text-5xl font-black text-navy mt-1">Discover the<br/>Best of India</h1>
      <p className="text-slate-600 mt-4 text-lg">Explore authentic Indian products, handcrafted festive sweets, royal ethnic wear and divine brass pooja essentials delivered to your doorstep worldwide.</p>
      <a href="#products" className="btn bg-navy text-white mt-6">Shop festive collection</a>
      <p className="text-sm text-slate-500 mt-3">Shipped from India by FlyMyCart International Courier</p></div>
      <img src="/images/shopza-hero.webp" alt="Welcome to Shopza" fetchPriority="high" className="rounded-3xl shadow-2xl w-full"/>
    </div></section>

    <Section eyebrow="Festival essentials" title="Shop by Category">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">{cats.map(([t,d,img]) => (
        <Fade key={t}><div className="card overflow-hidden h-full"><img src={img} alt={t} loading="lazy" className="h-36 w-full object-cover"/>
        <div className="p-4"><b className="text-navy">{t}</b><p className="text-sm text-slate-500">{d}</p></div></div></Fade>))}</div>
    </Section>

    <section className="bg-navy text-white py-14"><div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-10">
      <div><Badge>Shop &amp; ship</Badge><h2 className="text-3xl font-black mt-3">Shop from any brand. We’ll ship it to you.</h2>
      <p className="text-slate-300 mt-3">Buy from your favourite Indian brand yourself, send it to our address in India, and we’ll pack it and ship it to you.</p>
      <ol className="mt-6 space-y-4">{[['Shop from your favourite brand','Order on the brand’s website or app, or buy it in store.'],['Send it to our address in India','Use the address below as the delivery address.'],['We pack & ship it to you','We pack it safely and ship it to your door by FlyMyCart.']].map(([t,d],i) => (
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
      <p className="text-slate-500">Authentic festive confections crafted with pure ghee, premium nuts and time-honoured recipes. · View all</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-7">
        {shown.map(p => (
          <div key={p.name} className="card overflow-hidden flex flex-col">
            <div className="relative"><img src={p.img} alt={p.name} loading="lazy" className="h-52 w-full object-cover"/>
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
      <p className="text-center text-slate-500 mt-8">Discover premium sweet collections — Festive gift boxes · Assorted sweet hampers · Celebration packs</p>
    </div></section>

    <Section eyebrow="All 12 brands" title="Explore India’s favourite brands" sub="From legendary confectioners to premium textiles, everyday essentials and wellness.">
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">{BRANDS.map(([t,d,cta]) => (
        <div key={t} className="card p-5"><b className="text-navy">{t}</b><p className="text-sm text-slate-500 mt-1">{d}</p>
        <a className="text-brand font-bold text-sm inline-block mt-3" target="_blank" rel="noreferrer" href={waLink(`Hi Shopza, I want to shop from ${t}.`)}>{cta} →</a></div>))}</div>
    </Section>

    <section className="bg-amber-50 py-14"><div className="max-w-7xl mx-auto px-4">
      <h2 className="text-3xl font-black text-navy">Shop Indian festival products</h2>
      <p className="text-slate-500">Browse festive collections and get them shipped to you from India. · View all</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-7">
        {[['Dussehra','Golu dolls, puja essentials, sweets and festive décor','/images/golu.webp'],['Diwali Collection','Diyas, sweets, rangoli, puja essentials and festive wear','/images/diwali.webp'],['Christmas','Cakes, decorations, gifts and festive outfits','/images/christmas.webp'],['New Year','Party props, treats, gifts and gadgets','/images/newyear.webp'],['Holi Specials','Holi colours and festive treats','/images/holi.webp']].map(([t,d,img]) => (
          <div key={t} className="card overflow-hidden"><img src={img} alt={t} loading="lazy" className="h-32 w-full object-cover"/>
          <div className="p-4"><b className="text-navy">{t}</b><p className="text-sm text-slate-500">{d}</p>
          <a className="text-brand font-bold text-sm" target="_blank" rel="noreferrer" href={waLink(`Hi Shopza, I want ${t} products shipped.`)}>Shop products →</a></div></div>))}
      </div>
      <div className="card p-7 mt-10">
        <h3 className="font-black text-navy text-2xl">Can’t find it? We’ll source it from India</h3>
        <p className="text-slate-500 mt-1">Tell us what you need from local shops in India. We buy it, pack it and ship it to your door.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
          {[['Spices & Staples','Masalas, ready mixes, tea and staples'],['Food Items','Pickles, flours, local snacks'],['Electronics','Mixer grinders, 110V appliances'],['Fashion & Sarees','Kanchipuram sarees, kurtas, sets'],['Kitchen & Brass','Brass idli pots, cast iron'],['Decoration Items','Torans, urli, brass diyas']].map(([t,d]) => (
            <div key={t} className="border rounded-2xl p-4"><b className="text-navy">{t}</b><p className="text-sm text-slate-500">{d}</p>
            <a className="text-brand font-bold text-sm" target="_blank" rel="noreferrer" href={waLink(`Hi Shopza, please source ${t} for me.`)}>Send enquiry →</a></div>))}
        </div>
      </div>
      <h3 className="font-black text-navy text-2xl mt-12 text-center">How Shopza works</h3>
      <div className="grid md:grid-cols-3 gap-5 mt-6">
        {[['Add to cart or enquire','Pick priced items from India’s favourite brands, or ask us about anything else.'],['We confirm price & shipping','Our team in India checks availability and sends your quote on WhatsApp or email.'],['Shipped by FlyMyCart','Packed in India and delivered to your door by FlyMyCart International Courier.']].map(([t,d],i) => (
          <div key={t} className="card p-6 text-center"><span className="bg-navy text-sun font-black rounded-full w-10 h-10 grid place-items-center mx-auto">{i+1}</span>
          <b className="block text-navy mt-3">{t}</b><p className="text-sm text-slate-500 mt-1">{d}</p></div>))}
      </div>
    </div></section>
  </>)
}

/* ---------------- OFFERS ---------------- */
export function OffersPage() {
  const [copied, setCopied] = useState(false)
  return (<section className="py-14 bg-slate-50 min-h-[60vh]"><div className="max-w-5xl mx-auto px-4">
    <div className="text-center"><Badge>Active</Badge><h1 className="text-4xl font-black text-navy mt-3">Special Offers</h1>
    <p className="text-slate-500 mt-2">Save money on your international shipments with our exclusive offers and discounts</p></div>
    <Fade><div className="card overflow-hidden mt-10 grid md:grid-cols-2">
      <img src="/images/christmas.webp" alt="Christmas Special" loading="lazy" className="h-full w-full object-cover min-h-64"/>
      <div className="p-8"><h2 className="text-2xl font-black text-navy">🎁 Christmas Special</h2>
      <p className="text-slate-600 mt-2">Get 15% off your courier booking and enjoy complimentary pickup and professional packing</p>
      <p className="mt-5 font-bold text-navy">Use code:</p>
      <button onClick={() => { navigator.clipboard?.writeText('XMAS15'); setCopied(true) }}
        className="border-2 border-dashed border-brand text-brand font-black text-2xl rounded-2xl px-6 py-3 mt-1 flex items-center gap-2">XMAS15 <Copy size={18}/></button>
      {copied && <p className="text-wa font-bold text-sm mt-2">Code copied ✓</p>}
      <p className="text-sm text-slate-500 mt-3">Valid from 12/1/2026 to 12/31/2026</p>
      <Link to="/shipping_rate" className="btn bg-brand text-white mt-5">Use This Offer</Link></div>
    </div></Fade>
    <div className="bg-navy text-white rounded-3xl p-8 mt-8 text-center">
      <h2 className="text-2xl font-black">Ready to Ship?</h2>
      <p className="text-slate-300 mt-1">Get instant quotes and start saving with our special offers today!</p>
      <Link to="/shipping_rate" className="btn bg-sun text-navy mt-5">Get Quote Now</Link>
    </div>
  </div></section>)
}

/* ---------------- SOCIAL / BLOG ---------------- */
export function SocialPage() {
  const imgs = ['/images/team.webp','/images/shop-ship.webp','/images/decor.webp','/images/ethnic.webp','/images/snacks.webp','/images/taste-india.webp','/images/festive.webp','/images/pickles.webp','/images/warehouse.webp','/images/diwali.webp','/images/holi.webp','/images/christmas.webp','/images/newyear.webp','/images/golu.webp']
  return (<section className="py-14 bg-slate-50"><div className="max-w-7xl mx-auto px-4">
    <div className="text-center"><h1 className="text-4xl font-black text-navy">Social Videos</h1>
    <p className="text-slate-500 mt-2">Learn, explore, and get inspired with stories and tips.</p></div>
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
      {VIDEOS.map((v,i) => (
        <Fade key={v}><a href="https://www.instagram.com/flymycart/" target="_blank" rel="noreferrer" className="card overflow-hidden block group">
          <div className="relative"><img src={imgs[i%imgs.length]} alt={v} loading="lazy" className="h-52 w-full object-cover group-hover:scale-105 transition duration-500"/>
          <span className="absolute inset-0 grid place-items-center"><span className="bg-navy/80 text-sun rounded-full p-4"><Play fill="currentColor"/></span></span></div>
          <p className="p-5 font-bold text-navy">{v}</p></a></Fade>))}
    </div>
    <p className="text-center mt-8 text-slate-500">More Videos · <a className="text-brand font-bold" href="https://www.instagram.com/flymycart/" target="_blank" rel="noreferrer">Instagram</a> · <a className="text-brand font-bold" href="https://www.facebook.com/flymycart" target="_blank" rel="noreferrer">Facebook</a></p>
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
    <div className="text-center"><Badge>Live GPS Tracking</Badge><h1 className="text-4xl font-black text-navy mt-3">Track Your Shipment</h1>
    <p className="text-slate-500 mt-2">Enter your AWB number (from your booking) for real milestone updates.</p></div>
    <form onSubmit={submit} className="card p-7 mt-8 flex flex-col sm:flex-row gap-3">
      <input className="input grow" placeholder="Enter AWB / Tracking Number" value={awb} onChange={e => setAwb(e.target.value)}/>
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
      <a className="btn bg-wa text-white" target="_blank" rel="noreferrer" href={waLink(`Hi FlyMyCart, please share live status for AWB ${res.awb}.`)}>Ask on WhatsApp</a>
    </motion.div>}
  </div></section>)
}

/* ---------------- AUTH / VENDOR / PROFILE (FastAPI backend) ---------------- */
function AuthShell({ title, sub, children }) {
  return (<section className="py-14 bg-slate-50 min-h-[65vh]"><div className="max-w-md mx-auto px-4">
    <div className="card p-8"><img src="/images/logo.webp" alt="FlyMyCart" className="h-11 rounded-lg bg-navy mx-auto"/>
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
  return <AuthShell title="Sign In" sub="Welcome back to FlyMyCart">
    <form onSubmit={submit} className="space-y-4">
      <input className="input" type="email" required placeholder="Email address" value={form.email} onChange={e => setForm({...form, email:e.target.value})}/>
      <input className="input" type="password" required minLength={6} placeholder="Password" value={form.password} onChange={e => setForm({...form, password:e.target.value})}/>
      <ErrBox msg={err}/>
      <button className="btn bg-brand text-white w-full">Sign In</button>
      <p className="text-center text-sm">New here? <Link className="text-brand font-bold" to="/signup">Sign Up</Link></p>
    </form></AuthShell>
}
export function SignUpPage() {
  const [form, setForm] = useState({ name:'', email:'', phone:'', password:'' })
  const [err, setErr] = useState(''); const navigate = useNavigate()
  const set = k => e => setForm({ ...form, [k]: e.target.value })
  const submit = async e => { e.preventDefault(); setErr('')
    try { const r = await api('/api/auth/signup', { method:'POST', body: form })
      setToken(r.access_token); navigate('/profile') }
    catch (e2) { setErr(e2.message) } }
  return <AuthShell title="Sign Up" sub="Create your FlyMyCart account">
    <form onSubmit={submit} className="space-y-4">
      <input className="input" required placeholder="Full name" value={form.name} onChange={set('name')}/>
      <input className="input" type="email" required placeholder="Email address" value={form.email} onChange={set('email')}/>
      <input className="input" required pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number" value={form.phone} onChange={set('phone')}/>
      <input className="input" type="password" required minLength={6} placeholder="Create password" value={form.password} onChange={set('password')}/>
      <ErrBox msg={err}/>
      <button className="btn bg-sun text-navy w-full">Create Account</button>
      <p className="text-center text-sm">Already have an account? <Link className="text-brand font-bold" to="/signin">Sign In</Link></p>
    </form></AuthShell>
}
export function VendorPage() {
  const [form, setForm] = useState({ business_name:'', contact_name:'', email:'', phone:'', city:'', message:'' })
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  const set = k => e => setForm({ ...form, [k]: e.target.value })
  const submit = async e => { e.preventDefault(); setErr(''); setMsg('')
    try { const r = await api('/api/vendor/apply', { method:'POST', body: form }); setMsg(r.message) }
    catch (e2) { setErr(e2.message) } }
  return <AuthShell title="Become a Vendor" sub="Sell via Shopza / partner with FlyMyCart">
    <form onSubmit={submit} className="space-y-4">
      <input className="input" required placeholder="Business name" value={form.business_name} onChange={set('business_name')}/>
      <input className="input" required placeholder="Your name" value={form.contact_name} onChange={set('contact_name')}/>
      <input className="input" type="email" required placeholder="Email address" value={form.email} onChange={set('email')}/>
      <input className="input" placeholder="10-digit mobile number" value={form.phone} onChange={set('phone')}/>
      <input className="input" placeholder="City" value={form.city} onChange={set('city')}/>
      <textarea className="input" rows={3} placeholder="What do you sell? (optional)" value={form.message} onChange={set('message')}/>
      <ErrBox msg={err}/>
      {msg && <p className="text-sm font-semibold text-navy bg-blue-50 rounded-xl p-3">{msg}</p>}
      <button className="btn bg-navy text-white w-full">Apply as Vendor</button>
      <p className="text-center text-sm">Prefer chat? <a className="text-brand font-bold" href={waLink('Hi, I want to become a FlyMyCart vendor.')} target="_blank" rel="noreferrer">Chat on WhatsApp</a></p>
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
    <div className="card p-8"><h1 className="text-3xl font-black text-navy">My Account</h1>
    <p className="text-slate-500 mt-2">Sign in to see your bookings, Shopza orders and AWBs.</p>
    <div className="flex gap-3 justify-center mt-6"><Link to="/signin" className="btn bg-brand text-white">Sign In</Link>
    <Link to="/signup" className="btn bg-sun text-navy">Sign Up</Link></div></div></div></section>)
  return (<section className="py-14 bg-slate-50 min-h-[65vh]"><div className="max-w-5xl mx-auto px-4">
    <div className="flex flex-wrap justify-between items-center gap-4">
      <div><h1 className="text-4xl font-black text-navy">My Account</h1>
      <p className="text-slate-500 mt-1">{me ? `${me.name} · ${me.email}${me.phone ? ` · ${me.phone}` : ''}` : 'Loading…'}</p></div>
      <button className="btn border border-navy text-navy !py-2" onClick={() => { setToken(null); navigate('/signin') }}>Sign Out</button>
    </div>
    <ErrBox msg={err}/>
    <h2 className="text-2xl font-black text-navy mt-10">My Bookings</h2>
    {bookings.length === 0 ? <p className="text-slate-500 mt-2">No bookings yet. <Link className="text-brand font-bold" to="/shipping_rate">Get a quote & book →</Link></p>
    : <div className="space-y-3 mt-4">{bookings.map(b => (
      <div key={b.id} className="card p-5 flex flex-wrap justify-between gap-3">
        <span><b className="text-navy">AWB {b.awb}</b><span className="block text-sm text-slate-500">
          {b.carrier || b.shipment_type}{b.destination_country && ` → ${b.destination_country}`} · {b.chargeable_weight_kg} kg · Est. ₹{b.estimated_price.toLocaleString('en-IN')}</span></span>
        <span className="flex items-center gap-3"><span className="bg-blue-50 text-brand font-bold text-sm rounded-full px-3 py-1">{b.status.replaceAll('_',' ')}</span>
        <Link className="text-brand font-bold text-sm" to="/track">Track →</Link></span>
      </div>))}</div>}
    <h2 className="text-2xl font-black text-navy mt-10">My Shopza Orders</h2>
    {orders.length === 0 ? <p className="text-slate-500 mt-2">No Shopza orders yet. <Link className="text-brand font-bold" to="/shopza">Shop now →</Link></p>
    : <div className="space-y-3 mt-4">{orders.map(o => (
      <div key={o.id} className="card p-5 flex flex-wrap justify-between gap-3">
        <span><b className="text-navy">Order #{o.id}</b><span className="block text-sm text-slate-500">
          {o.items.map(i => `${i.product_name} x${i.quantity}`).join(', ')}</span></span>
        <span className="text-right"><b className="text-navy">₹{o.total.toLocaleString('en-IN')}</b>
        <span className="block text-sm text-slate-500">{o.status} · payment {o.payment_status} ({o.payment_method})</span></span>
      </div>))}</div>}
  </div></section>)
}

/* ---------------- LEGAL (placeholder — not in saves) ---------------- */
export function LegalPage({ kind }) {
  const terms = kind === 'terms'
  return (<section className="py-14"><div className="max-w-3xl mx-auto px-4">
    <h1 className="text-4xl font-black text-navy">{terms ? 'Terms & Conditions' : 'Privacy Policy'}</h1>
    <p className="text-xs text-amber-700 bg-amber-50 rounded-xl p-3 mt-4"><b>Placeholder:</b> the {terms?'Terms':'Privacy'} page content was not in the uploaded saves. Replace this with your official legal text before going live.</p>
    <div className="prose mt-6 space-y-4 text-slate-600 leading-relaxed">
      {terms ? <>
        <p>Fly My Cart International Courier (GoViaFly Cargo and Logistics Pvt Ltd) provides international and domestic courier, shop-and-ship and related logistics services from Bengaluru, India to 240+ countries.</p>
        <p>Quotes shown on this website are estimates. Final charges are based on the chargeable weight (maximum of actual and dimensional weight, minimum billing weight 0.5 kg) verified at pickup, destination, category and carrier selected.</p>
        <p>Customers must declare contents accurately. Prohibited and restricted items under Indian export law and destination-country customs rules will not be shipped. Customs duties and taxes at destination, where applicable, are the receiver’s responsibility unless stated otherwise.</p>
        <p>For support contact {EMAIL} or {PHONE}.</p>
      </> : <>
        <p>We collect the details you share for quotes, bookings and support — such as name, phone number, email, pickup/delivery addresses and shipment contents — and use them only to provide courier and shop-and-ship services.</p>
        <p>Analytics (Google Analytics GA4, Google Tag Manager, Microsoft Clarity) run only when the site owner configures them. We do not sell personal data.</p>
        <p>For privacy requests contact {EMAIL} or {PHONE}.</p>
      </>}
    </div>
  </div></section>)
}
export function NotFound() {
  return <section className="py-24 text-center px-4"><h1 className="text-6xl font-black text-navy">404</h1>
  <p className="text-slate-500 mt-2">This parcel route does not exist.</p><Link to="/" className="btn bg-brand text-white mt-6">Go Home</Link></section>
}
