/* Home page sections that show what the admin panel saved. Each one hides itself when its list is empty. */
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Quote } from 'lucide-react'
import { CONTENT, listedCountry } from './data.js'
import { Badge, Stars } from './components.jsx'
import { Flag } from './flags.jsx'

/** A link from the admin: opens inside the site when it starts with "/" */
export const Go = ({ to, children, ...p }) => !to ? <div {...p}>{children}</div> : to.startsWith('/') ? <Link to={to} {...p}>{children}</Link> : <a href={to} {...p} {...(/^https?:/i.test(to) ? { target: '_blank', rel: 'noreferrer' } : {})}>{children}</a>

export function Slider({ slides = CONTENT.slide, settings = CONTENT.slider, fallback = null, className = '' }) {
  const [at, setAt] = useState(0)
  const [hold, setHold] = useState(false)
  const still = useReducedMotion()
  const touch = useRef(0)
  const n = slides.length, i = n ? at % n : 0
  useEffect(() => {
    if (!settings.auto || n < 2 || hold || still) return
    const t = setInterval(() => setAt(x => x + 1), settings.seconds * 1000)
    return () => clearInterval(t)
  }, [settings.auto, settings.seconds, n, hold, still])
  if (!settings.show || !n) return fallback
  const move = d => setAt(x => (x + d + n) % n)
  return <div className={className} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
    {settings.heading && <h2 className="text-xl font-black mb-3">{settings.heading}</h2>}
    <div className="relative overflow-hidden rounded-3xl shadow-2xl aspect-[16/9]" onTouchStart={e => { touch.current = e.touches[0].clientX }} onTouchEnd={e => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 40) move(d < 0 ? 1 : -1) }}>
      <div className="flex h-full transition-transform duration-500 motion-reduce:transition-none" style={{ transform: `translateX(-${i * 100}%)` }}>{slides.map((s, k) => (
        <Go key={s.id} to={s.link} aria-hidden={k !== i} tabIndex={k === i ? undefined : -1} className="grid h-full w-full shrink-0 place-items-center" style={{ background: s.color }}>
          <img src={s.image} alt={s.title || 'Offer'} className={s.style === 'logo' ? 'max-h-[55%] max-w-[65%] object-contain' : 'h-full w-full object-cover'}/></Go>))}</div>
    </div>
    {settings.dots && n > 1 && <div className="flex justify-center gap-1 mt-2">{slides.map((s, k) => <button key={s.id} type="button" aria-label={`Slide ${k + 1}`} aria-current={k === i} onClick={() => setAt(k)} className="p-2"><span className={`block h-2.5 rounded-full transition-all ${k === i ? 'w-7 bg-sun' : 'w-2.5 bg-slate-300'}`}/></button>)}</div>}
  </div>
}

const Head = ({ badge, title, sub }) => <div className="text-center max-w-3xl mx-auto"><Badge>{badge}</Badge><h2 className="text-3xl md:text-4xl font-black text-navy mt-3">{title}</h2>{sub && <p className="text-slate-500 mt-3">{sub}</p>}</div>

/** Cards in one row that scrolls sideways, with arrow buttons */
function Row({ label, children }) {
  const box = useRef(null)
  const go = d => box.current?.scrollBy({ left: d * box.current.clientWidth * 0.8, behavior: 'smooth' })
  return <div className="mt-8"><div ref={box} className="no-scrollbar flex gap-5 overflow-x-auto snap-x pb-4">{children}</div>
    <div className="flex justify-center gap-3 mt-3">{[[-1, 'Previous', ChevronLeft], [1, 'Next', ChevronRight]].map(([d, t, Icon]) => <button key={t} type="button" aria-label={`${t} ${label}`} onClick={() => go(d)} className="rounded-full border border-slate-300 bg-white p-3 text-navy hover:bg-blue-50"><Icon size={20}/></button>)}</div></div>
}

export const Banners = () => CONTENT.banner.length > 0 && <section className="py-12"><div className="max-w-7xl mx-auto px-4"><h2 className="text-3xl font-black text-navy text-center">Offers for you</h2><Row label="offers">{CONTENT.banner.map(b => <Go key={b.id} to={b.link} className="snap-start shrink-0 w-[85%] sm:w-[48%] lg:w-[32%] rounded-3xl overflow-hidden shadow-lg"><img src={b.image} alt={b.title} loading="lazy" className="w-full aspect-[7/3] object-cover"/></Go>)}</Row></div></section>

export const CountryRates = () => CONTENT.country_rate.length > 0 && <section className="py-14 bg-slate-50"><div className="max-w-7xl mx-auto px-4"><Head badge="Country rates" title="Exclusive country rates" sub="Pick a card to see every carrier for that country and weight."/>
  <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mt-8">{CONTENT.country_rate.map(r => <Link key={r.id} to={`/shipping_rate?${new URLSearchParams({ country: listedCountry(r.country), weight: r.weight })}`} className="card p-5 block"><div className="flex items-center gap-3"><Flag name={r.country} className="h-8 w-12 rounded"/><div><b className="block text-navy leading-tight">{r.country}</b><span className="text-sm text-slate-500">{r.weight} kg</span></div></div><div className="mt-4"><span className="text-2xl font-black text-brand">₹{r.price.toLocaleString('en-IN')}</span>{r.old_price > r.price && <s className="ml-2 text-slate-500">₹{r.old_price.toLocaleString('en-IN')}</s>}</div></Link>)}</div></div></section>

export const Numbers = ({ fallback }) => CONTENT.stat.length ? <section className="py-12 bg-navy text-white"><div className="max-w-7xl mx-auto px-4 flex flex-wrap justify-center gap-x-12 gap-y-8 text-center">{CONTENT.stat.map(s => <div key={s.id} className="min-w-36"><div className="text-4xl font-black text-sun">{s.value}</div><b className="block mt-1">{s.label}</b>{s.note && <span className="text-sm text-slate-300">{s.note}</span>}</div>)}</div></section> : fallback

const DOTS = ['bg-indigo-500', 'bg-teal-600', 'bg-violet-500', 'bg-sky-600', 'bg-amber-600', 'bg-rose-600']
export function Reviews() {
  const r = CONTENT.review
  if (!r.length) return null
  const avg = (r.reduce((s, x) => s + x.rating, 0) / r.length).toFixed(1)
  return <section className="py-14"><div className="max-w-7xl mx-auto px-4"><Head badge="Reviews" title="What customers say" sub={`${avg} out of 5, from the ${r.length} ${r.length === 1 ? 'review' : 'reviews'} on this page`}/>
    <Row label="reviews">{r.map((x, i) => <div key={x.id} className="snap-start shrink-0 w-[85%] sm:w-[48%] lg:w-[32%] card p-6"><div className="flex items-center gap-3"><span className={`grid h-12 w-12 place-items-center rounded-full text-white text-lg font-bold ${DOTS[i % DOTS.length]}`}>{x.name[0].toUpperCase()}</span><div><b className="text-navy">{x.name}</b><Stars n={x.rating}/></div></div><p className="text-slate-600 mt-4 whitespace-pre-line">{x.text}</p></div>)}</Row></div></section>
}
export const Testimonials = () => CONTENT.testimonial.length > 0 && <section className="py-14 bg-slate-50"><div className="max-w-7xl mx-auto px-4"><Head badge="Testimonials" title="Businesses and families we ship for"/><div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">{CONTENT.testimonial.map(t => <figure key={t.id} className="card p-7 flex flex-col"><Quote className="text-sun fill-sun"/><blockquote className="text-slate-600 mt-4 flex-1 whitespace-pre-line">{t.text}</blockquote><figcaption className="flex items-center gap-3 mt-6">{t.photo && <img src={t.photo} alt="" loading="lazy" className="h-12 w-12 rounded-full object-cover"/>}<span><b className="block text-navy">{t.name}</b><span className="text-sm text-slate-500">{[t.position, t.company].filter(Boolean).join(', ')}</span></span></figcaption></figure>)}</div></div></section>
