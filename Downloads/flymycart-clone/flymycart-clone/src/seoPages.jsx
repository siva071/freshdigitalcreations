import { Link, useParams } from 'react-router-dom'
import { Plane, PackageSearch, ArrowRight, CheckCircle2, MessageCircle } from 'lucide-react'
import { Badge, Fade } from './components.jsx'
import { waLink } from './data.js'
import { SEO_CITIES, SEO_COUNTRIES, cityBySlug, countryBySlug, routePath } from './seoData.js'
import { BLOG_POSTS } from './blogData.js'

const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h }
const pick = (arr, seed) => arr[seed % arr.length]

const ZONE_PICKUP = {
  south: 'Parcels from the southern region are consolidated at our Bengaluru hub before international dispatch, which keeps handling to a single re-weigh and documentation check.',
  north: 'Parcels from northern India move through a partner pickup network and are consolidated for international dispatch after a documentation and weight check.',
  west: 'Western-region parcels are picked up through our partner network, checked for export paperwork, and routed to the fastest available international gateway.',
  east: 'Eastern-region parcels are collected through partner pickup points and consolidated before they are handed to the international carrier network.',
  central: 'Central-India parcels are collected through partner pickup points, re-weighed, and consolidated for the next international dispatch.',
}

const REGION_CUSTOMS = {
  'North America': 'Shipments are cleared against the receiver details on the airway bill, so the name, address and phone number in the destination country must match an ID the receiver can show if customs asks.',
  'Europe': 'European customs usually assess duty and VAT on the declared value of goods. A clear itemised invoice with realistic values speeds up clearance and avoids queries.',
  'Middle East': 'Gulf destinations clear most personal parcels quickly when the receiver phone number is active, because the carrier sends delivery and any duty-payment links by SMS.',
  'Oceania': 'Australia and New Zealand run strict biosecurity checks on food, seeds and plant material. Declare every food item honestly and expect inspection of homemade items.',
  'Southeast Asia': 'Southeast Asian customs focus on accurate declarations for electronics and branded goods. Keep purchase invoices ready for anything valuable.',
  'East Asia': 'East Asian clearance is documentation-driven: a precise item description, quantity and value for every line in the box prevents holds.',
  'South Asia': 'Neighbouring-country shipments still go through full export and import customs. Government ID of the sender and receiver details are checked on both sides.',
  'Africa': 'African destinations can apply duty based on the declared value and category. A reachable receiver phone number is essential for the final delivery leg.',
  'South America': 'South American customs often require the receiver tax ID for clearance. Ask your receiver for it before booking so the parcel is not held on arrival.',
}

const INTRO_VARIANTS = [
  (c, d) => `Sending a parcel from ${c.name} to ${d.name} usually means choosing between speed, price and how much paperwork you want to handle yourself. FlyMyCart books your shipment on established carrier networks, arranges pickup in ${c.name}, ${c.state}, and prepares the export documents so the box can move without you visiting a courier office.`,
  (c, d) => `Families and students in ${c.name} regularly send food, clothes, documents and medicines to ${d.name}. The route works best when the parcel is packed for air travel, declared item by item, and booked with a carrier whose network serves ${d.gateway} and onward addresses in ${d.name}.`,
  (c, d) => `A courier booking from ${c.name} to ${d.name} is priced mainly on chargeable weight and service speed, not on the number of items in the box. That is why accurate weighing, compact packing and a clean invoice matter more than most first-time senders expect.`,
  (c, d) => `If you are shipping from ${c.name}, ${c.state}, to family, a university or a customer in ${d.name}, the safest plan is doorstep pickup, carrier-grade packing and tracking from the first scan. FlyMyCart handles those steps and keeps you updated until delivery.`,
]

export function CourierRoutePage() {
  const { city: citySlug, country: countrySlug } = useParams()
  const city = cityBySlug[citySlug]
  const country = countryBySlug[countrySlug]
  if (!city || !country) return <RouteNotFound />
  const seed = hash(citySlug + countrySlug)
  const relatedCountries = [1, 7, 13, 21].map(n => SEO_COUNTRIES[(SEO_COUNTRIES.indexOf(country) + n) % SEO_COUNTRIES.length])
  const relatedCities = [3, 11, 19, 27].map(n => SEO_CITIES[(SEO_CITIES.indexOf(city) + n) % SEO_CITIES.length])
  const faqs = [
    [`How long does courier from ${city.name} to ${country.name} take?`,
     `Express services typically deliver in ${country.transit} working days after dispatch, depending on the carrier, customs clearance in ${country.name} and how remote the delivery address is from ${country.gateway}. Economy options take longer but cost less per kilo.`],
    [`What can I send from ${city.name} to ${country.name}?`,
     `Documents, clothes, books, packaged food and sweets, personal effects and many medicines with a valid prescription are commonly sent. Liquids, flammables, loose batteries, cash and restricted food items need a check before booking.`],
    [`How is the price for ${city.name} to ${country.name} calculated?`,
     `Carriers charge on whichever is higher: actual weight or volumetric weight, calculated as length x width x height in cm divided by 5000. Repacking a bulky box smaller is the single easiest way to reduce the bill.`],
    [`Is doorstep pickup available in ${city.name}?`,
     city.slug === 'bangalore'
       ? `Yes. FlyMyCart runs seven branches across Bengaluru, so pickup in ${city.name} is covered directly, with re-weighing done in front of you.`
       : `Pickup in ${city.name} is arranged through our partner network. Share your pincode on WhatsApp and we will confirm the pickup slot and the exact quote before you pay.`],
  ]
  return (<>
    <section className="bg-gradient-to-br from-navy via-navy2 to-brand text-white">
      <div className="max-w-7xl mx-auto px-4 py-14">
        <Badge>International Courier</Badge>
        <h1 className="text-4xl md:text-5xl font-black mt-4">Courier from {city.name} to {country.name}</h1>
        <p className="text-blue-100 mt-4 max-w-3xl text-lg">Doorstep pickup in {city.name}, {city.state} · Typical transit {country.transit} working days · Live tracking until delivery in {country.name}.</p>
        <div className="flex flex-wrap gap-3 mt-8">
          <Link to={`/shipping_rate?country=${encodeURIComponent(country.name)}`} className="btn bg-sun text-navy">Get a Quote for This Route</Link>
          <a href={waLink(`Hi FlyMyCart, I want to send a courier from ${city.name} to ${country.name}. Please share the rate.`)} target="_blank" rel="noreferrer" className="btn bg-wa text-white"><MessageCircle size={18}/>WhatsApp Quote</a>
          <Link to="/track" className="btn bg-white/10 text-white border border-white/30"><PackageSearch size={18}/>Track a Shipment</Link>
        </div>
      </div>
    </section>

    <section className="py-14"><div className="max-w-4xl mx-auto px-4 space-y-10 text-slate-600 leading-relaxed">
      <Fade><p className="text-lg">{pick(INTRO_VARIANTS, seed)(city, country)}</p>
      <p className="mt-4">{ZONE_PICKUP[city.zone]}</p></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">Transit time from {city.name} to {country.name}</h2>
      <p className="mt-3">Most express bookings on this route arrive in <b>{country.transit} working days</b> once the parcel leaves India. The first leg is pickup and export processing, the middle leg is the flight into the {country.region} network (commonly via {country.gateway}), and the final leg is customs clearance plus last-mile delivery. Weekends, public holidays in {country.name} and customs inspections can add days, which is why the tracking page matters more than a fixed promise date. If your parcel is time-critical, choose the fastest carrier option at quote stage and book before the daily cut-off.</p></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">What people send on this route</h2>
      <ul className="mt-3 space-y-2">
        {[`Homemade sweets, snacks and pickles for family in ${country.name}, vacuum-packed and declared item by item`,
          `Clothes, books and personal effects for students starting a term in ${country.name}`,
          `Documents and transcripts that need a tracked, signed delivery`,
          `Medicines with a valid prescription and purchase invoice, packed to carrier rules`,
          `Commercial samples and small business orders with a proper invoice`].map(t => (
          <li key={t} className="flex gap-2"><CheckCircle2 className="text-wa shrink-0 mt-1" size={18}/><span>{t}</span></li>))}
      </ul>
      <p className="mt-3">Anything restricted at the destination should be checked before pickup. Our guide on <Link className="text-brand font-bold" to="/blog/what-cannot-be-sent-by-international-courier">items that cannot be sent by international courier</Link> explains the common refusals.</p></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">Customs and documents for {country.name}</h2>
      <p className="mt-3">{REGION_CUSTOMS[country.region]}</p>
      <p className="mt-3">From the India side you will need a government ID for KYC, a packing list and an invoice or declaration with the value of the goods. Medicines need the prescription copy, and commercial shipments may need additional export paperwork. Read the full <Link className="text-brand font-bold" to="/blog/customs-documents-checklist-international-courier-india">customs documents checklist</Link> before you seal the box.</p></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">How to book {city.name} to {country.name} in four steps</h2>
      <ol className="mt-3 space-y-3 list-none">
        {[`Get an instant estimate on the shipping rate page or WhatsApp us your pincode in ${city.name}, destination pincode in ${country.name} and approximate weight.`,
          `Pack compactly, or let the pickup team re-pack and re-weigh in front of you so the chargeable weight is exact.`,
          `We prepare the airway bill, invoice and export declaration, and share the tracking number the same day.`,
          `Follow every scan on the track page until the parcel is delivered and signed for in ${country.name}.`].map((t, i) => (
          <li key={t} className="flex gap-3"><span className="bg-navy text-white rounded-full w-8 h-8 grid place-items-center font-extrabold shrink-0">{i + 1}</span><span>{t}</span></li>))}
      </ol></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">Questions about this route</h2>
      <div className="mt-4 space-y-4">{faqs.map(([q, a]) => (
        <div key={q} className="card p-5"><h3 className="font-extrabold text-navy">{q}</h3><p className="mt-1 text-sm">{a}</p></div>))}
      </div></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">Related courier routes</h2>
      <p className="mt-3 font-bold text-navy">From {city.name} to other countries</p>
      <div className="flex flex-wrap gap-2 mt-2">{relatedCountries.map(c => (
        <Link key={c.slug} to={routePath(city.slug, c.slug)} className="rounded-full bg-blue-50 text-brand font-bold px-4 py-2 text-sm">{city.name} to {c.name}</Link>))}</div>
      <p className="mt-5 font-bold text-navy">To {country.name} from other Indian cities</p>
      <div className="flex flex-wrap gap-2 mt-2">{relatedCities.map(c => (
        <Link key={c.slug} to={routePath(c.slug, country.slug)} className="rounded-full bg-blue-50 text-brand font-bold px-4 py-2 text-sm">{c.name} to {country.name}</Link>))}</div>
      <p className="mt-6">Ready when you are: <Link className="text-brand font-bold" to="/shipping_rate">compare shipping rates</Link>, read our <Link className="text-brand font-bold" to="/blog">courier guides</Link>, or <Link className="text-brand font-bold" to="/track">track an existing shipment</Link>.</p></Fade>
    </div></section>
  </>)
}

function RouteNotFound() {
  return (<section className="py-24 text-center px-4">
    <Plane className="mx-auto text-brand" size={48}/>
    <h1 className="text-3xl font-black text-navy mt-4">That courier route does not exist</h1>
    <p className="text-slate-500 mt-2">Check the city and country spelling, or get a quote for any destination from the rate page.</p>
    <Link to="/shipping_rate" className="btn bg-brand text-white mt-6">Get a Shipping Quote <ArrowRight size={16}/></Link>
  </section>)
}

export function BlogIndexPage() {
  return (<>
    <section className="bg-gradient-to-br from-navy via-navy2 to-brand text-white">
      <div className="max-w-7xl mx-auto px-4 py-14">
        <Badge>Courier Guides</Badge>
        <h1 className="text-4xl md:text-5xl font-black mt-4">International Courier Blog</h1>
        <p className="text-blue-100 mt-4 max-w-3xl text-lg">Practical guides on sending parcels, medicines, food and student luggage abroad from India — documents, customs, weight calculation and tracking explained simply.</p>
      </div>
    </section>
    <section className="py-14"><div className="max-w-7xl mx-auto px-4 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {BLOG_POSTS.map(p => (
        <Fade key={p.slug}><Link to={`/blog/${p.slug}`} className="card p-6 block h-full hover:-translate-y-1 transition">
          <p className="text-xs font-extrabold text-brand uppercase tracking-wide">{p.readMins} min read</p>
          <h2 className="font-black text-xl text-navy mt-2">{p.title}</h2>
          <p className="text-slate-500 text-sm mt-2">{p.description}</p>
          <span className="text-brand font-extrabold text-sm mt-4 inline-flex items-center gap-1">Read guide <ArrowRight size={14}/></span>
        </Link></Fade>))}
    </div></section>
  </>)
}

export function BlogPostPage() {
  const { slug } = useParams()
  const post = BLOG_POSTS.find(p => p.slug === slug)
  if (!post) return <RouteNotFound />
  const others = BLOG_POSTS.filter(p => p.slug !== slug).slice(0, 3)
  return (<>
    <section className="bg-gradient-to-br from-navy via-navy2 to-brand text-white">
      <div className="max-w-4xl mx-auto px-4 py-14">
        <Badge>Courier Guide</Badge>
        <h1 className="text-3xl md:text-5xl font-black mt-4 leading-tight">{post.title}</h1>
        <p className="text-blue-100 mt-4">{post.readMins} min read · Updated 30 December 2026</p>
      </div>
    </section>
    <article className="py-14"><div className="max-w-4xl mx-auto px-4 space-y-8 text-slate-600 leading-relaxed">
      <p className="text-lg">{post.intro}</p>
      {post.sections.map(s => (
        <section key={s.heading}><h2 className="text-2xl font-black text-navy">{s.heading}</h2>
          {s.paragraphs.map((t, i) => <p key={i} className="mt-3">{t}</p>)}
        </section>))}
      <section><h2 className="text-2xl font-black text-navy">Frequently asked questions</h2>
        <div className="mt-4 space-y-4">{post.faqs.map(([q, a]) => (
          <div key={q} className="card p-5"><h3 className="font-extrabold text-navy">{q}</h3><p className="mt-1 text-sm">{a}</p></div>))}
        </div></section>
      <div className="card p-6 bg-blue-50">
        <h2 className="font-black text-navy text-xl">Ready to send your parcel?</h2>
        <p className="mt-2 text-sm">Compare carrier rates for your weight and destination, or message us on WhatsApp for a route-specific quote.</p>
        <div className="flex flex-wrap gap-3 mt-4">
          <Link to="/shipping_rate" className="btn bg-brand text-white">Get Shipping Rate</Link>
          <Link to="/track" className="btn border-2 border-navy text-navy">Track Shipment</Link>
          <a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-wa text-white"><MessageCircle size={16}/>WhatsApp Us</a>
        </div>
      </div>
      <section><h2 className="text-2xl font-black text-navy">More courier guides</h2>
        <div className="grid md:grid-cols-3 gap-4 mt-4">{others.map(p => (
          <Link key={p.slug} to={`/blog/${p.slug}`} className="card p-5 block hover:-translate-y-1 transition">
            <h3 className="font-extrabold text-navy">{p.title}</h3>
            <span className="text-brand font-extrabold text-sm mt-2 inline-flex items-center gap-1">Read <ArrowRight size={14}/></span>
          </Link>))}</div>
        <p className="mt-5 text-sm">Popular routes: <Link className="text-brand font-bold" to="/courier-from-bangalore-to-usa">Bangalore to USA</Link> · <Link className="text-brand font-bold" to="/courier-from-bangalore-to-uae">Bangalore to UAE</Link> · <Link className="text-brand font-bold" to="/courier-from-hyderabad-to-canada">Hyderabad to Canada</Link> · <Link className="text-brand font-bold" to="/blog">all guides</Link></p>
      </section>
    </div></article>
  </>)
}
