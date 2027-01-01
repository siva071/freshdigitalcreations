/* Home page. The order, texts and lists come from the admin panel (Website > Home page). */
import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Check, ChevronDown, Gift, MapPin, MessageCircle, Phone, Plane } from 'lucide-react'
import { Badge, Counter, Fade, QuoteWidget, SmartLink } from './components.jsx'
import { Banners, CountryRates, Head, Reviews, Slider, Testimonials } from './homeParts.jsx'
import { Icon, tint } from './icons.jsx'
import { BRAND, BRANCHES, CONTENT, COUNTRIES, FAQS, HOME, PHONE, SHOP, SITE, telLink, tone, waLink } from './data.js'

const Wrap = ({ className = '', ...p }) => <div className={`max-w-7xl mx-auto px-4 ${className}`} {...p}/>
const lines = t => t.split('\n').map(x => x.trim()).filter(Boolean)

function Hero() {
  const slides = CONTENT.slider.show && CONTENT.slide.length > 0
  return <section className="area-hero relative overflow-hidden bg-navy">
    {SITE.hero_image && !slides && <img src={SITE.hero_image} alt="" fetchPriority="high" className="absolute inset-y-0 right-0 h-full w-full lg:w-[64%] object-cover lg:object-left"/>}
    <div className={`absolute inset-0 ${slides ? 'bg-gradient-to-r from-navy to-brand/60' : 'bg-navy/75 lg:bg-transparent lg:bg-gradient-to-r lg:from-navy lg:from-[37%] lg:via-navy/50 lg:via-[52%] lg:to-transparent lg:to-75%'}`}/>
    <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-page to-transparent"/>
    <Wrap className={`relative grid items-center gap-10 pt-8 pb-44 lg:pt-14 ${slides ? 'lg:grid-cols-[1.15fr_.85fr]' : ''}`}>
      <Slider className="lg:hidden"/>
      <motion.div initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: .5 }}>
        {SITE.hero_badge && <span className="inline-block rounded-full border border-white/30 bg-white/10 px-5 py-2 text-sm font-semibold">{SITE.hero_badge}</span>}
        <h1 className="mt-5 text-5xl font-extrabold leading-[1.08] sm:text-6xl xl:text-7xl">{SITE.hero_title} {SITE.hero_accent && <span className="text-sun">{SITE.hero_accent}</span>}</h1>
        <p className="mt-4 max-w-xl text-xl font-medium sm:text-2xl">{SITE.hero_text}</p>
        <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-lg font-medium">{lines(SITE.hero_points).map(t => <li key={t} className="flex items-center gap-2.5"><span className="grid h-6 w-6 place-items-center rounded-full border-2 border-white bg-green-600"><Check size={14} strokeWidth={4}/></span>{t}</li>)}</ul>
        <Link to="/shipping_rate" className="btn mt-8 bg-sun !px-8 !py-4 text-xl text-navy shadow-lg shadow-black/20"><Plane size={22}/>{SITE.hero_button}<ArrowRight size={22}/></Link>
      </motion.div>
      <Slider className="hidden lg:block"/>
    </Wrap>
  </section>
}

const Services = ({ first }) => CONTENT.service.length > 0 && <section id="services" className={first ? 'relative -mt-32' : 'pt-14'}><Wrap className="grid gap-5 md:grid-cols-3">{CONTENT.service.map((s, i) => (
  <SmartLink key={s.title + i} to={s.link || '/'} className="group relative block overflow-hidden rounded-3xl border border-white p-6 shadow-xl shadow-slate-300/60 transition hover:-translate-y-1 hover:shadow-2xl" style={tint(s.color, 7)}>
    <span aria-hidden="true" className="absolute -bottom-7 -right-7 opacity-10" style={{ color: s.color }}><Icon name={s.icon} size={165} strokeWidth={1.4}/></span>
    <div className="relative flex items-start gap-4"><span className="rounded-2xl p-4" style={{ ...tint(s.color, 18), color: s.color }}><Icon name={s.icon} size={32}/></span><div className="flex-1"><h2 className="text-xl font-bold text-navy xl:text-2xl">{s.title}</h2><p className="mt-1 text-slate-700">{s.text}</p></div><span className="rounded-full bg-white p-3 text-navy shadow-sm transition group-hover:bg-sun"><ArrowRight size={20}/></span></div>
    <div className="relative mt-6 flex flex-wrap gap-y-2 font-extrabold text-navy">{s.tags.split(',').map(t => t.trim()).filter(Boolean).map((t, k) => <span key={t} className={k ? 'ml-4 border-l border-slate-300 pl-4' : ''}>{t}</span>)}</div>
  </SmartLink>))}</Wrap></section>

const Trust = () => CONTENT.trust.length > 0 && <section className="py-10"><Wrap className="grid grid-cols-1 gap-y-6 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-slate-200">{CONTENT.trust.map((t, i) => <div key={t.title + i} className="flex items-center gap-4 lg:justify-center lg:px-4"><span className="grid h-[68px] w-[68px] shrink-0 place-items-center rounded-full" style={{ ...tint(t.color, 12), color: t.color }}><Icon name={t.icon} size={30}/></span><span><b className="block text-lg font-semibold text-navy">{t.title}</b><span className="text-slate-600">{t.text}</span></span></div>)}</Wrap></section>

const QUICK = [['box', 'My orders', '/profile'], ['plane', 'Shipping quote', '/shipping_rate'], ['file', 'Invoices', '/profile'], ['map', 'Track a shipment', '/track'], ['headset', 'Support', '']]
const Account = ({ s }) => <section className="overflow-hidden py-14"><Wrap>
  {CONTENT.feature.length > 0 && <div className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-4">{CONTENT.feature.map((f, i) => <div key={f.title + i} className="flex items-center gap-4"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-white" style={{ background: f.color }}><Icon name={f.icon} size={24}/></span><span><b className="block text-navy">{f.title}</b><span className="text-sm text-slate-600">{f.text}</span></span></div>)}</div>}
  <div className="mt-12 grid items-center gap-12 lg:grid-cols-[1.7fr_1fr]"><div><Head s={s}/>
    <ol className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 xl:grid-cols-6">{CONTENT.step.map((x, i) => <li key={x.title + i} className="relative text-center"><span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl" style={{ ...tint(x.color, 15), color: x.color }}><Icon name={x.icon} size={30}/></span><b className="mt-3 block px-1 text-sm font-semibold text-navy">{x.title}</b>{i < CONTENT.step.length - 1 && <ArrowRight size={18} className="absolute -right-3 top-6 hidden text-slate-400 xl:block"/>}</li>)}</ol>
    <div aria-hidden="true" className="mt-12 flex items-center gap-3 text-navy"><MapPin className="text-brand"/><span className="flex-1 border-t-2 border-dashed border-slate-300"/><Plane className="rotate-45 text-brand"/><span className="font-head text-lg font-bold sm:text-2xl">From India to the world</span><span className="flex-1 border-t-2 border-dashed border-slate-300"/><MapPin className="text-brand"/></div></div>
    <div className="relative mx-auto w-full max-w-[280px]"><span aria-hidden="true" className="absolute -inset-6 rounded-full bg-sun/50"/><div className="relative rounded-[38px] border-[9px] border-navy bg-white p-4 pt-3 shadow-2xl"><span className="mx-auto mb-4 block h-1.5 w-16 rounded-full bg-slate-300"/><b className="mb-4 block text-center font-head text-lg text-navy">{BRAND}</b><nav aria-label="Your account" className="space-y-2.5">{QUICK.map(([icon, t, to]) => <SmartLink key={t} to={to || waLink(`Hi ${BRAND}, I need help with my order.`)} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-3 font-semibold text-navy hover:border-brand"><Icon name={icon} size={20} className="text-brand"/>{t}<ArrowRight size={16} className="ml-auto text-slate-400"/></SmartLink>)}</nav></div></div></div>
</Wrap></section>

const Numbers = () => <section className="py-10"><Wrap className="grid grid-cols-2 gap-4 sm:flex sm:flex-wrap sm:justify-center">{(CONTENT.stat.length ? CONTENT.stat.map(s => [s.value, s.label, s.note]) : [[BRANCHES.length, 'Branches', 'Drop your parcel'], [CONTENT.carrier_info.length, 'Carrier options', 'Compare prices'], [COUNTRIES.length, 'Countries', 'In the quote form']]).map(([v, l, n]) => <div key={l} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-7 text-center sm:min-w-52 sm:flex-1"><div className="font-head text-4xl font-extrabold text-navy xl:text-5xl">{typeof v === 'number' ? <Counter value={v}/> : v}</div><b className="mt-2 block text-navy">{l}</b><span className="text-sm text-slate-500">{n}</span></div>)}</Wrap></section>

const Carriers = ({ s }) => CONTENT.carrier_info.length > 0 && <section className="py-14"><Wrap><Head s={s}/><div className="mt-10 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/70"><table className="w-full min-w-[860px] text-left">
  <thead className="bg-navy text-white"><tr>{['Carrier', 'Typical transit', 'Doorstep pickup', 'Tracking', 'Coverage', 'Good for'].map(h => <th key={h} className="p-5">{h}</th>)}</tr></thead>
  <tbody className="divide-y divide-slate-200">{CONTENT.carrier_info.map((c, i) => <tr key={c.name + i} className="hover:bg-slate-50"><td className="p-5"><b className="text-lg" style={{ color: c.color }}>{c.name}</b><span className="block text-sm text-slate-600">{c.desc}</span></td><td className="p-5 font-semibold text-navy">{c.transit}</td><td className="p-5">{c.pickup && <span className="flex items-center gap-1.5 font-semibold text-green-700"><Check size={18}/>{c.pickup}</span>}</td><td className="p-5">{c.tracking}</td><td className="p-5">{c.coverage}</td><td className="p-5">{c.badge && <span className="whitespace-nowrap rounded-full bg-brand/10 px-3 py-1.5 text-sm font-bold text-brand">{c.badge}</span>}</td></tr>)}</tbody></table></div></Wrap></section>

const Partners = ({ s }) => <section className="bg-slate-50 py-12 text-center"><Wrap><Head s={{ ...s, text: '' }}/><div className="mt-8 flex flex-wrap justify-center gap-4">{CONTENT.carrier_info.map((c, i) => <span key={c.name + i} className="rounded-2xl border border-slate-200 bg-white px-7 py-4 font-head text-xl font-bold" style={{ color: c.color }}>{c.name}</span>)}</div>{s.text && <p className="mt-8 flex items-center justify-center gap-2 text-lg font-semibold text-navy"><MapPin size={20} className="shrink-0 text-brand"/>{s.text}</p>}</Wrap></section>

const Media = ({ image, alt, tone, children }) => <section className={`py-14 ${tone}`}><Wrap className={`grid items-center gap-10 ${image ? 'lg:grid-cols-2' : ''}`}>{image && <Fade><img src={image} alt={alt} loading="lazy" className="w-full rounded-3xl object-cover shadow-xl"/></Fade>}<Fade>{children}</Fade></Wrap></section>
const About = () => <Media image={SITE.about_image} alt={`About ${BRAND}`} tone=""><Badge>About {BRAND}</Badge><h2 className="mt-3 text-3xl font-extrabold text-navy md:text-4xl">{SITE.about_title}</h2>{SITE.about_text.split(/\n\s*\n/).filter(Boolean).map(t => <p key={t} className="mt-4 whitespace-pre-line text-slate-600">{t}</p>)}<div className="mt-6 flex flex-wrap gap-3"><Link to="/shipping_rate" className="btn bg-brand text-white">Get a shipping rate</Link><a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-wa text-white"><MessageCircle size={18}/>Ask on WhatsApp</a></div></Media>
const Shop = ({ s }) => <Media image={s.image} alt={SHOP} tone="bg-amber-50">{s.badge && <Badge>{s.badge}</Badge>}<h2 className="mt-3 text-3xl font-extrabold text-navy md:text-4xl">{s.title} <span className="text-brand">{s.accent}</span></h2><p className="mt-4 whitespace-pre-line text-slate-600">{s.text}</p><div className="mt-6 flex flex-wrap gap-3"><Link to="/shopza" className="btn bg-navy text-white">Shop the collection</Link><Link to="/offers" className="btn border bg-white text-navy"><Gift size={18}/>See offers</Link></div></Media>

function Faq({ s }) {
  const [open, setOpen] = useState(0)
  return FAQS.length > 0 && <section className="bg-slate-50 py-14"><Wrap><Head s={s}/><div className="mx-auto mt-10 max-w-5xl space-y-4">{FAQS.map(([q, a], i) => <div key={q} className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 p-5 text-left text-lg font-bold text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">{q}<span className={`rounded-full p-2 transition ${open === i ? 'rotate-180 bg-brand text-white' : 'bg-slate-100'}`}><ChevronDown size={18}/></span></button>{open === i && <p className="whitespace-pre-line px-5 pb-6 text-slate-600">{a}</p>}</div>)}</div></Wrap></section>
}

const Cta = ({ s }) => <section className="bg-gradient-to-br from-navy via-navy2 to-navy py-16 text-center text-white"><Wrap>
  {s.badge && <span className="inline-block rounded-full border border-sun/50 bg-sun/15 px-4 py-1.5 text-sm font-bold text-sun">{s.badge}</span>}<Head light s={{ ...s, badge: '' }}/>
  <div className="mt-8 flex flex-wrap justify-center gap-4"><Link to="/shipping_rate" className="btn bg-sun text-lg text-navy">Calculate your shipping rate<ArrowRight size={20}/></Link><a href={waLink()} target="_blank" rel="noreferrer" className="btn border border-white/25 bg-white/10 text-white"><MessageCircle size={20} className="text-green-400"/>Chat on WhatsApp</a><a href={telLink()} className="btn border border-white/25 text-white"><Phone size={18}/>Call {PHONE}</a></div>
  <ul className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3 text-slate-200">{lines(SITE.hero_points).map(t => <li key={t} className="flex items-center gap-2"><Check size={18} className="text-green-400"/>{t}</li>)}</ul></Wrap></section>

const VIEW = { services: Services, trust: Trust, quote: () => <section id="quote" className="pb-6 pt-4"><Wrap><QuoteWidget/></Wrap></section>, rates: CountryRates, banners: Banners, account: Account, numbers: Numbers, carriers: Carriers, reviews: Reviews, testimonials: Testimonials, partners: Partners, about: About, shopza: Shop, faq: Faq, cta: Cta }
export function HomePage() {
  const shown = HOME.filter(s => s.on)
  return <><Hero/>{shown.map((s, i) => { const View = VIEW[s.key]; const own = s.c_bg || s.c_head || s.c_text
    return own ? <div key={s.key} className={s.c_bg ? 'own-bg' : ''} style={tone({ bg: s.c_bg, head: s.c_head, text: s.c_text })}><View s={s} first={i === 0 && !s.c_bg}/></div> : <Fragment key={s.key}><View s={s} first={i === 0}/></Fragment> })}</>
}
