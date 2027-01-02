import { useId, useState } from 'react'
import { Link, useParams, useLocation } from 'react-router-dom'
import { Plane, PackageSearch, ArrowRight, CheckCircle2, ChevronDown, MessageCircle } from 'lucide-react'
import { Badge, Fade } from './components.jsx'
import { BRAND, waLink } from './data.js'
import { SEO_CITIES, SEO_COUNTRIES, cityBySlug, countryBySlug, routePath } from './seoData.js'
import { BLOG_POSTS } from './blogData.js'

const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h }
const pick = (arr, seed) => arr[seed % arr.length]

const ZONE_PICKUP = {
  south: 'We consolidate parcels from the south at our Bengaluru hub before international dispatch. Staff re-weigh each parcel and check its documents once.',
  north: 'Our partner network picks up parcels in northern India. We check the documents and weight, then consolidate each parcel for international dispatch.',
  west: 'Our partner network picks up parcels in the west. We check the export paperwork and route each parcel to the fastest available international gateway.',
  east: 'Partner pickup points collect parcels in the east. We consolidate them before we hand them to the international carrier.',
  central: 'Partner pickup points collect parcels in central India. We re-weigh and consolidate them for the next international dispatch.',
}

const REGION_CUSTOMS = {
  'North America': 'Customs clears shipments against the receiver details on the airway bill. The receiver name, address and phone number must match an ID the receiver can show if customs asks.',
  'Europe': 'European customs usually charges duty and VAT on the declared value of goods. Put each item and a realistic value on the invoice so customs can assess it without a query.',
  'Middle East': 'Gulf customs clears most personal parcels quickly when the receiver phone number works. The carrier sends delivery updates and duty payment links by SMS.',
  'Oceania': 'Australia and New Zealand run strict biosecurity checks on food, seeds and plant material. Declare every food item and expect officers to inspect homemade items.',
  'Southeast Asia': 'Southeast Asian customs focus on accurate declarations for electronics and branded goods. Keep purchase invoices ready for anything valuable.',
  'East Asia': 'East Asian customs checks documents closely. Give a precise description, quantity and value for each item so customs does not hold the parcel.',
  'South Asia': 'Shipments to neighbouring countries still pass through export and import customs. Officials on both sides check the sender government ID and the receiver details.',
  'Africa': 'Customs in African destinations can charge duty based on the declared value and category. Keep the receiver phone reachable so the carrier can complete the final delivery.',
  'South America': 'Customs in South America often asks for the receiver tax ID before clearance. Get it from your receiver before you book so customs does not hold the parcel on arrival.',
}

const INTRO_VARIANTS = [
  (c, d) => `You usually choose between speed, price and paperwork when you send a parcel from ${c.name} to ${d.name}. ${BRAND} books the shipment with an established carrier, arranges pickup in ${c.name}, ${c.state}, and prepares the export documents. You do not need to visit a courier office.`,
  (c, d) => `Families and students in ${c.name} send food, clothes, documents and medicines to ${d.name}. Pack the parcel for air travel, declare each item, and book a carrier that serves ${d.gateway} and addresses across ${d.name}.`,
  (c, d) => `Carriers price a courier booking from ${c.name} to ${d.name} mainly on chargeable weight and service speed. The number of items in the box does not set the price. Weigh the box well, pack it tight and write a clean invoice.`,
  (c, d) => `Book doorstep pickup in ${c.name}, ${c.state}, if you ship to family, a university or a customer in ${d.name}. ${BRAND} packs to carrier rules, prepares the documents and shares tracking from the first scan until delivery.`,
]

function FaqAccordion({ faqs }) {
  const [openIndex, setOpenIndex] = useState(0)
  const baseId = useId().replace(/:/g, '')
  return (
    <div className="mt-4 space-y-4">
      {faqs.map(([q, a], i) => {
        const open = openIndex === i
        const buttonId = `${baseId}-faq-button-${i}`
        const panelId = `${baseId}-faq-panel-${i}`
        return (
          <div key={q} className="card p-5 min-w-0">
            <h3 className="font-extrabold text-navy">
              <button
                type="button"
                id={buttonId}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpenIndex(open ? null : i)}
                className="flex w-full min-w-0 items-start justify-between gap-3 rounded text-left break-words focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <span className="min-w-0 break-words">{q}</span>
                <ChevronDown aria-hidden="true" size={20} className={`mt-0.5 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
              </button>
            </h3>
            {open && (
              <div id={panelId} role="region" aria-labelledby={buttonId} className="mt-2 min-w-0">
                <p className="text-sm break-words">{a}</p>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function CourierRoutePage() {
  // The router cannot split one part of an address, so this reads /courier-from-<city>-to-<country> itself
  const [, citySlug, countrySlug] = useLocation().pathname.match(/^\/courier-from-([a-z-]+)-to-([a-z-]+)\/?$/) || []
  const city = cityBySlug[citySlug]
  const country = countryBySlug[countrySlug]
  if (!city || !country) return <RouteNotFound />
  const seed = hash(citySlug + countrySlug)
  const relatedCountries = [1, 7, 13, 21].map(n => SEO_COUNTRIES[(SEO_COUNTRIES.indexOf(country) + n) % SEO_COUNTRIES.length])
  const relatedCities = [3, 11, 19, 27].map(n => SEO_CITIES[(SEO_CITIES.indexOf(city) + n) % SEO_CITIES.length])
  const faqs = [
    [`How long does courier from ${city.name} to ${country.name} take?`,
     `Express services usually deliver in ${country.transit} working days after dispatch. The carrier, customs clearance in ${country.name} and the distance from ${country.gateway} to the delivery address affect the date. Economy services take longer and cost less per kilo.`],
    [`What can I send from ${city.name} to ${country.name}?`,
     `People commonly send documents, clothes, books, packaged food and sweets, personal effects and many medicines with a valid prescription. Ask us before you book liquids, flammables, loose batteries, cash or restricted food.`],
    [`How is the price for ${city.name} to ${country.name} calculated?`,
     `Carriers charge on actual weight or volumetric weight, whichever is higher. Volumetric weight is length x width x height in cm divided by 5000. Put the items in a smaller box to cut the bill.`],
    [`Is doorstep pickup available in ${city.name}?`,
     city.slug === 'bangalore'
       ? `Yes. ${BRAND} has branches across Bengaluru and covers pickup in ${city.name} directly. Staff re-weigh the parcel in front of you.`
       : `Our partner network picks up parcels in ${city.name}. Send your pincode on WhatsApp. We confirm the pickup slot and the exact quote before you pay.`],
  ]
  return (<>
    <section className="bg-gradient-to-br from-navy via-navy2 to-brand text-white">
      <div className="max-w-7xl mx-auto px-4 py-14">
        <Badge>International courier</Badge>
        <h1 className="text-4xl md:text-5xl font-black mt-4 break-words">Courier from {city.name} to {country.name}</h1>
        <p className="text-blue-100 mt-4 max-w-3xl text-lg">We pick up at your door in {city.name}, {city.state}. Transit usually takes {country.transit} working days, and you can track the parcel until delivery in {country.name}.</p>
        <div className="flex flex-wrap gap-3 mt-8">
          <Link to={`/shipping_rate?country=${encodeURIComponent(country.name)}`} className="btn bg-sun text-navy">Get a quote for this route</Link>
          <a href={waLink(`Hi ${BRAND}, I want to send a courier from ${city.name} to ${country.name}. Please share the rate.`)} target="_blank" rel="noreferrer" className="btn bg-wa text-white"><MessageCircle size={18}/>WhatsApp quote</a>
          <Link to="/track" className="btn bg-white/10 text-white border border-white/30"><PackageSearch size={18}/>Track a shipment</Link>
        </div>
      </div>
    </section>

    <section className="py-14"><div className="max-w-4xl mx-auto px-4 space-y-10 text-slate-600 leading-relaxed">
      <Fade><p className="text-lg">{pick(INTRO_VARIANTS, seed)(city, country)}</p>
      <p className="mt-4">{ZONE_PICKUP[city.zone]}</p></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">Transit time from {city.name} to {country.name}</h2>
      <p className="mt-3">Most express bookings on this route arrive in <b>{country.transit} working days</b> once the parcel leaves India. The parcel first goes through pickup and export processing in India. It then flies into the {country.region} network, commonly through {country.gateway}. Customs clears it in {country.name}, and the carrier delivers it to the receiver. Weekends, public holidays in {country.name} and customs inspections can add days. Check tracking for the current status instead of relying on a fixed date. Choose the fastest carrier at quote stage and book before the daily cut-off if the parcel is urgent.</p></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">What people send on this route</h2>
      <ul className="mt-3 space-y-2">
        {[`Homemade sweets, snacks and pickles go to family in ${country.name}. Vacuum-pack them and declare each item.`,
          `Students send clothes, books and personal effects when they start a term in ${country.name}.`,
          `You can send documents and transcripts with tracking and signed delivery.`,
          `Medicines need a valid prescription and purchase invoice. Pack them to carrier rules.`,
          `Businesses send commercial samples and small orders with a proper invoice.`].map(t => (
          <li key={t} className="flex gap-2"><CheckCircle2 className="text-wa shrink-0 mt-1" size={18}/><span className="min-w-0 break-words">{t}</span></li>))}
      </ul>
      <p className="mt-3">Check restricted items before pickup. Our guide to <Link className="text-brand font-bold" to="/blog/what-cannot-be-sent-by-international-courier">items that cannot be sent by international courier</Link> lists common refusals.</p></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">Customs and documents for {country.name}</h2>
      <p className="mt-3">{REGION_CUSTOMS[country.region]}</p>
      <p className="mt-3">In India, you need a government ID for KYC, a packing list and an invoice or declaration that states the value of the goods. Include a prescription copy with medicines. Commercial shipments may need more export paperwork. Read the full <Link className="text-brand font-bold" to="/blog/customs-documents-checklist-international-courier-india">customs documents checklist</Link> before you seal the box.</p></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">How to book {city.name} to {country.name} in four steps</h2>
      <ol className="mt-3 space-y-3 list-none">
        {[`Get an instant estimate on the shipping rate page. Or send us your pincode in ${city.name}, the destination pincode in ${country.name} and the approximate weight on WhatsApp.`,
          `Pack the box compactly. If you prefer, the pickup team can re-pack and re-weigh it in front of you so the chargeable weight is exact.`,
          `We prepare the airway bill, invoice and export declaration. We share the tracking number the same day.`,
          `Track each scan on the track page until the carrier delivers the parcel and gets a signature in ${country.name}.`].map((t, i) => (
          <li key={t} className="flex gap-3"><span className="bg-navy text-white rounded-full w-8 h-8 grid place-items-center font-extrabold shrink-0">{i + 1}</span><span className="min-w-0 break-words">{t}</span></li>))}
      </ol></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">Questions about this route</h2>
      <FaqAccordion key={`${citySlug}-${countrySlug}`} faqs={faqs} /></Fade>

      <Fade><h2 className="text-2xl font-black text-navy">Related courier routes</h2>
      <p className="mt-3 font-bold text-navy">From {city.name} to other countries</p>
      <div className="flex flex-wrap gap-2 mt-2">{relatedCountries.map(c => (
        <Link key={c.slug} to={routePath(city.slug, c.slug)} className="inline-block max-w-full break-words rounded-full bg-blue-50 text-brand font-bold px-4 py-2 text-sm transition hover:-translate-y-0.5 hover:shadow-md">{city.name} to {c.name}</Link>))}</div>
      <p className="mt-5 font-bold text-navy">To {country.name} from other Indian cities</p>
      <div className="flex flex-wrap gap-2 mt-2">{relatedCities.map(c => (
        <Link key={c.slug} to={routePath(c.slug, country.slug)} className="inline-block max-w-full break-words rounded-full bg-blue-50 text-brand font-bold px-4 py-2 text-sm transition hover:-translate-y-0.5 hover:shadow-md">{c.name} to {country.name}</Link>))}</div>
      <p className="mt-6">Compare <Link className="text-brand font-bold" to="/shipping_rate">shipping rates</Link>, read our <Link className="text-brand font-bold" to="/blog">courier guides</Link>, or <Link className="text-brand font-bold" to="/track">track an existing shipment</Link>.</p></Fade>
    </div></section>
  </>)
}

function RouteNotFound() {
  return (<section className="py-24 text-center px-4">
    <Plane className="mx-auto text-brand" size={48}/>
    <h1 className="text-3xl font-black text-navy mt-4">That courier route does not exist</h1>
    <p className="text-slate-500 mt-2">Check the city and country spelling, or get a quote for any destination from the rate page.</p>
    <Link to="/shipping_rate" className="btn bg-brand text-white mt-6">Get a shipping quote <ArrowRight size={16}/></Link>
  </section>)
}

export function BlogIndexPage() {
  return (<>
    <section className="bg-gradient-to-br from-navy via-navy2 to-brand text-white">
      <div className="max-w-7xl mx-auto px-4 py-14">
        <Badge>Courier guides</Badge>
        <h1 className="text-4xl md:text-5xl font-black mt-4">International courier blog</h1>
        <p className="text-blue-100 mt-4 max-w-3xl text-lg">Read practical guides on sending parcels, medicines, food and student luggage abroad from India. The guides explain documents, customs, weight calculation and tracking in plain words.</p>
      </div>
    </section>
    <section className="py-14"><div className="max-w-7xl mx-auto px-4 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {BLOG_POSTS.map(p => (
        <Fade key={p.slug}><Link to={`/blog/${p.slug}`} className="card p-6 block h-full min-w-0 transition hover:-translate-y-1 hover:shadow-lg">
          <p className="text-xs font-extrabold text-brand tracking-wide">{p.readMins} minute read</p>
          <h2 className="font-black text-xl text-navy mt-2 break-words">{p.title}</h2>
          <p className="text-slate-500 text-sm mt-2 break-words">{p.description}</p>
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
        <Badge>Courier guide</Badge>
        <h1 className="text-3xl md:text-5xl font-black mt-4 leading-tight break-words">{post.title}</h1>
        <p className="text-blue-100 mt-4">This guide takes {post.readMins} minutes to read. We updated it on 30 December 2026.</p>
      </div>
    </section>
    <article className="py-14"><div className="max-w-4xl mx-auto px-4 space-y-8 text-slate-600 leading-relaxed">
      <p className="text-lg">{post.intro}</p>
      {post.sections.map(s => (
        <section key={s.heading}><h2 className="text-2xl font-black text-navy">{s.heading}</h2>
          {s.paragraphs.map((t, i) => <p key={i} className="mt-3">{t}</p>)}
        </section>))}
      <section><h2 className="text-2xl font-black text-navy">Frequently asked questions</h2>
        <FaqAccordion key={slug} faqs={post.faqs} /></section>
      <div className="card p-6 bg-blue-50">
        <h2 className="font-black text-navy text-xl">Ready to send your parcel?</h2>
        <p className="mt-2 text-sm">Compare carrier rates for your weight and destination. Or message us on WhatsApp for a quote for your route.</p>
        <div className="flex flex-wrap gap-3 mt-4">
          <Link to="/shipping_rate" className="btn bg-brand text-white">Get shipping rate</Link>
          <Link to="/track" className="btn border-2 border-navy text-navy">Track shipment</Link>
          <a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-wa text-white"><MessageCircle size={16}/>WhatsApp us</a>
        </div>
      </div>
      <section><h2 className="text-2xl font-black text-navy">More courier guides</h2>
        <div className="grid md:grid-cols-3 gap-4 mt-4">{others.map(p => (
          <Link key={p.slug} to={`/blog/${p.slug}`} className="card p-5 block min-w-0 transition hover:-translate-y-1 hover:shadow-lg">
            <h3 className="font-extrabold text-navy break-words">{p.title}</h3>
            <span className="text-brand font-extrabold text-sm mt-2 inline-flex items-center gap-1">Read <ArrowRight size={14}/></span>
          </Link>))}</div>
        <p className="mt-5 text-sm">Popular routes: <Link className="text-brand font-bold" to="/courier-from-bangalore-to-usa">Bangalore to USA</Link> · <Link className="text-brand font-bold" to="/courier-from-bangalore-to-uae">Bangalore to UAE</Link> · <Link className="text-brand font-bold" to="/courier-from-hyderabad-to-canada">Hyderabad to Canada</Link> · <Link className="text-brand font-bold" to="/blog">all guides</Link></p>
      </section>
    </div></article>
  </>)
}
