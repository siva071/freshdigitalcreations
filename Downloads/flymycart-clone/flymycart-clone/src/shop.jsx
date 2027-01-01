/* The store: front page, categories, search, product pages, cart and checkout. Opens at /shopza. */
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Link, NavLink, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Copy, Gift, Heart, Home, LayoutGrid, MapPin, MessageCircle, Minus, PackageCheck, Plus, Search, ShieldCheck, ShoppingCart, Trash2, Truck, UserRound, X } from 'lucide-react'
import { api, isLoggedIn } from './lib/api.js'
import { pic } from './lib/server.js'
import { BRAND, BRANDS, CONTENT, COUNTRIES, PHONE, SHOP, SITE, page, waLink } from './data.js'

/* ---------- products, cart and saved items ---------- */
const read = (k, empty) => { try { return JSON.parse(localStorage.getItem(k)) ?? empty } catch { return empty } }
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage blocked: kept until the tab closes */ } }
let state = { products: read('shop_products', null), cart: read('shop_cart', {}), saved: read('shop_saved', []), to: read('shop_to', 'United States'), open: false, failed: '' }
const watchers = new Set()
const change = next => { state = { ...state, ...next }; for (const k of ['cart', 'saved', 'to']) if (k in next) keep(`shop_${k}`, next[k]); watchers.forEach(f => f()) }
const useShop = () => useSyncExternalStore(f => (watchers.add(f), () => watchers.delete(f)), () => state)
const setQty = (id, n) => { const cart = { ...state.cart }; if (n > 0) cart[id] = Math.min(n, 100); else delete cart[id]; change({ cart }) }
const toggleSaved = id => change({ saved: state.saved.includes(id) ? state.saved.filter(x => x !== id) : [id, ...state.saved] })
let loadedAt = 0
async function loadProducts(force) {
  if (!force && Date.now() - loadedAt < 60_000) return
  loadedAt = Date.now()
  try {
    const products = await api('/api/shopza/products')
    keep('shop_products', products)
    // Products that are no longer sold leave the cart
    const ids = new Set(products.map(p => String(p.id)))
    change({ products, failed: '', cart: Object.fromEntries(Object.entries(state.cart).filter(([id]) => ids.has(id))) })
  } catch (e) { loadedAt = 0; change({ failed: e.status ? e.message : 'We cannot reach the store right now. Check your internet and try again.' }) }
}
const useLines = () => { const { products, cart } = useShop(); return useMemo(() => (products || []).filter(p => cart[p.id]).map(p => ({ ...p, qty: cart[p.id] })), [products, cart]) }
const sum = lines => lines.reduce((s, p) => s + p.price * p.qty, 0)
const count = lines => lines.reduce((s, p) => s + p.qty, 0)

/* ---------- helpers ---------- */
const rupees = n => '₹' + Number(n).toLocaleString('en-IN')
const off = p => (p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0)
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const MORE = 'More products'
const catOf = p => (CONTENT.shop_category.some(c => c.name === p.category) ? p.category : MORE)
/** Categories that have products, in the admin's order */
function useCategories() {
  const { products } = useShop()
  return useMemo(() => {
    const all = (products || []).map(p => [catOf(p), p])
    return [...CONTENT.shop_category, { name: MORE, color: '#eef2f7', image: '' }].map(c => { const own = all.filter(x => x[0] === c.name).map(x => x[1]); return { ...c, slug: slug(c.name), products: own, image: c.image || own.find(p => p.image)?.image || '' } }).filter(c => c.products.length)
  }, [products, CONTENT.shop_category])
}
const link = p => `/shopza/p/${p.id}-${slug(p.name)}`
const find = (products, q) => { const words = q.toLowerCase().split(/\s+/).filter(Boolean); return products.filter(p => { const t = `${p.name} ${p.brand} ${p.category} ${p.tag} ${p.description}`.toLowerCase(); return words.every(w => t.includes(w)) }) }
const useTitle = t => useEffect(() => { document.title = `${t} | ${SHOP}` }, [t])
const ring = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1'

function Pic({ src, alt = '', className = '', eager }) {
  const [bad, setBad] = useState(false)
  useEffect(() => setBad(false), [src])
  return src && !bad ? <img src={pic(src)} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBad(true)} className={`object-cover ${className}`} /> : <span role="img" aria-label={alt} className={`grid place-items-center bg-amber-50 text-navy ${className}`}><Gift size={34} strokeWidth={1.5} /></span>
}

/* ---------- small parts ---------- */
function Quantity({ p, wide }) {
  const qty = useShop().cart[p.id] || 0
  const size = wide ? 'h-12 text-lg' : 'h-9 text-sm'
  if (!qty) return <button type="button" aria-label={`Add ${p.name} to cart`} onClick={() => setQty(p.id, 1)} className={`${size} ${ring} ${wide ? 'w-44 bg-brand text-white' : 'w-full border-2 border-brand bg-white text-brand hover:bg-blue-50'} rounded-lg font-extrabold transition active:scale-95`}>{wide ? 'Add to cart' : 'Add'}</button>
  return <div role="group" aria-label={`Quantity of ${p.name}`} className={`${size} ${wide ? 'w-44' : 'w-full'} flex items-center justify-between overflow-hidden rounded-lg bg-brand font-extrabold text-white`}>
    <button type="button" aria-label={qty === 1 ? `Remove ${p.name}` : `One less ${p.name}`} onClick={() => setQty(p.id, qty - 1)} className={`grid h-full flex-1 place-items-center hover:bg-black/15 ${ring}`}><Minus size={16} strokeWidth={3} /></button>
    <span aria-live="polite" className="min-w-6 text-center tabular-nums">{qty}</span>
    <button type="button" aria-label={`One more ${p.name}`} onClick={() => setQty(p.id, qty + 1)} className={`grid h-full flex-1 place-items-center hover:bg-black/15 ${ring}`}><Plus size={16} strokeWidth={3} /></button></div>
}
const SaveButton = ({ p, className = '' }) => { const on = useShop().saved.includes(p.id); return <button type="button" aria-pressed={on} aria-label={on ? `Remove ${p.name} from saved items` : `Save ${p.name}`} onClick={() => toggleSaved(p.id)} className={`grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow ${on ? 'text-red-600' : 'text-slate-500 hover:text-red-600'} ${ring} ${className}`}><Heart size={18} fill={on ? 'currentColor' : 'none'} /></button> }
const Price = ({ p, big }) => <div className="flex flex-wrap items-baseline gap-x-2"><b className={`text-navy tabular-nums ${big ? 'text-3xl' : 'text-base'}`}>{rupees(p.price)}</b>{off(p) > 0 && <><s className={`text-slate-500 tabular-nums ${big ? 'text-lg' : 'text-xs'}`}>{rupees(p.mrp)}</s>{big && <b className="text-lg text-green-700">{off(p)}% off</b>}</>}</div>

function Card({ p }) {
  return <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-lg hover:shadow-slate-300/50">
    <Link to={link(p)} className={`flex grow flex-col ${ring}`}>
      <div className="overflow-hidden"><Pic src={p.image} className="aspect-square w-full transition duration-300 group-hover:scale-[1.04]" /></div>
      <div className="flex grow flex-col gap-0.5 p-3 pb-2"><h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-navy">{p.name}</h3><p className="truncate text-xs text-slate-500">{p.unit || p.brand || p.tag}</p>{p.left ? <p className="text-xs font-bold text-red-700">Only {p.left} left</p> : null}<div className="mt-auto pt-1.5"><Price p={p} /></div></div></Link>
    {off(p) > 0 && <span className="absolute left-0 top-0 rounded-br-xl bg-brand px-2 py-1 text-xs font-extrabold text-white">{off(p)}% off</span>}
    <SaveButton p={p} className="absolute right-2 top-2 !h-8 !w-8" />
    <div className="p-3 pt-0"><Quantity p={p} /></div></article>
}
const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4'
const Bones = ({ n = 12, className = `${GRID} lg:grid-cols-5 xl:grid-cols-6` }) => <div role="status" aria-label="Loading products" className={className}>{[...Array(n)].map((_, i) => <div key={i} className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="skeleton aspect-square" /><div className="space-y-2 p-3"><div className="skeleton h-4 rounded" /><div className="skeleton h-4 w-1/2 rounded" /><div className="skeleton h-9 rounded-lg" /></div></div>)}</div>
const Failed = ({ text }) => <div role="alert" className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center"><p className="mb-4 text-lg text-navy">{text}</p><button type="button" className="btn bg-brand text-white" onClick={() => loadProducts(true)}>Try again</button></div>
const Empty = ({ icon: Icon, title, text, children }) => <div className="mx-auto max-w-md py-16 text-center"><span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-blue-50 text-brand"><Icon size={36} /></span><h2 className="mt-5 text-2xl font-extrabold text-navy">{title}</h2><p className="mb-6 mt-2 text-slate-600">{text}</p>{children}</div>

/** One line of products that moves sideways */
function Shelf({ title, to, products }) {
  const box = useRef(null)
  const go = d => box.current?.scrollBy({ left: d * box.current.clientWidth * 0.85, behavior: 'smooth' })
  const arrow = `hidden h-9 w-9 place-items-center rounded-full border border-slate-300 bg-white text-navy hover:bg-slate-50 md:grid ${ring}`
  return <section aria-label={title} className="shelf"><div className="mb-3 flex items-center gap-2"><h2 className="mr-auto text-xl font-extrabold text-navy sm:text-2xl">{title}</h2>{to && <Link to={to} className={`rounded px-2 font-bold text-brand hover:underline ${ring}`}>See all</Link>}
    {products.length > 4 && <><button type="button" aria-label={`Back in ${title}`} onClick={() => go(-1)} className={arrow}><ChevronLeft size={20} /></button><button type="button" aria-label={`More in ${title}`} onClick={() => go(1)} className={arrow}><ChevronRight size={20} /></button></>}</div>
    <div ref={box} className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2" style={{ scrollbarWidth: 'none' }}>{products.map(p => <div key={p.id} className="w-40 shrink-0 snap-start sm:w-48"><Card p={p} /></div>)}</div></section>
}

/* ---------- header ---------- */
function SearchBar() {
  const { products } = useShop()
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const asked = pathname === '/shopza/search' ? params.get('q') || '' : ''
  const [q, setQ] = useState(asked)
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const navigate = useNavigate()
  useEffect(() => { setQ(asked); setOpen(false) }, [pathname, asked])
  useEffect(() => { const f = e => { if (!box.current?.contains(e.target)) setOpen(false) }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f) }, [])
  const found = q.trim().length > 1 ? find(products || [], q).slice(0, 6) : []
  return <form ref={box} role="search" className="relative order-last w-full md:order-none md:w-auto md:flex-1" onSubmit={e => { e.preventDefault(); if (q.trim()) navigate(`/shopza/search?q=${encodeURIComponent(q.trim())}`); setOpen(false) }} onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
    <Search size={20} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" /><input type="search" aria-label={`Search ${SHOP}`} placeholder="Search for laddu, rice, saree, kadhai" value={q} onFocus={() => setOpen(true)} onChange={e => { setQ(e.target.value); setOpen(true) }} className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 pl-11 pr-4 text-base text-navy outline-none placeholder:text-slate-500 focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/20" />
    {open && found.length > 0 && <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">{found.map(p => <Link key={p.id} to={link(p)} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 focus-visible:bg-blue-50 focus-visible:outline-none"><Pic src={p.image} className="h-11 w-11 shrink-0 rounded-lg" /><span className="min-w-0 flex-1"><span className="block truncate font-semibold text-navy">{p.name}</span><span className="block text-sm text-slate-500">{catOf(p)}</span></span><b className="text-navy">{rupees(p.price)}</b></Link>)}<button type="submit" className="w-full border-t border-slate-200 px-4 py-3 text-left font-bold text-brand hover:bg-slate-50">See all results for “{q.trim()}”</button></div>}</form>
}
const DeliverTo = ({ className = '' }) => { const { to } = useShop(); return <label className={`flex items-center gap-2 ${className}`}><MapPin size={22} className="shrink-0 text-brand" /><span className="min-w-0 leading-tight"><span className="block text-xs text-slate-500">Deliver to</span><select value={to} onChange={e => change({ to: e.target.value })} className="-ml-1 max-w-[9.5rem] cursor-pointer truncate rounded bg-transparent font-bold text-navy outline-none focus-visible:ring-2 focus-visible:ring-brand">{[...new Set(['India', ...COUNTRIES, to])].map(c => <option key={c}>{c}</option>)}</select></span></label> }
function Header() {
  const lines = useLines(), cats = useCategories(), { saved } = useShop()
  const top = `relative hidden items-center gap-2 rounded-lg px-2 py-2 font-bold text-navy hover:bg-slate-50 md:flex ${ring}`
  return <header className="sticky top-0 z-40 shadow-sm">
    {SITE.strip_on && SITE.strip && <div className="area-strip px-3 py-1 text-center text-xs font-bold">{SITE.strip}</div>}
    <div className="area-header border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2.5 px-4 py-2.5">
      <div className="leading-none"><Link to="/shopza" className={`block rounded text-2xl font-black tracking-tight text-navy sm:text-[28px] ${ring}`} style={{ fontFamily: 'Lexend, Inter, sans-serif' }}>{SHOP}</Link><Link to="/" className={`rounded text-xs font-semibold text-brand hover:underline ${ring}`}>by {BRAND}</Link></div>
      <DeliverTo className="ml-auto md:ml-0" /><SearchBar />
      <Link to={isLoggedIn() ? '/profile' : '/signin?next=/shopza'} className={top}><UserRound size={22} /><span className="hidden lg:inline">{isLoggedIn() ? 'Account' : 'Sign in'}</span></Link>
      <Link to="/shopza/saved" aria-label={`Saved items, ${saved.length}`} className={top}><Heart size={22} /></Link>
      <button type="button" onClick={() => change({ open: true })} className={`hidden h-12 items-center gap-2.5 rounded-xl bg-brand px-4 text-left font-bold text-white md:flex ${ring}`}><ShoppingCart size={22} />{lines.length ? <span className="text-sm leading-tight">{count(lines)} {count(lines) === 1 ? 'item' : 'items'}<span className="block tabular-nums">{rupees(sum(lines))}</span></span> : 'Cart'}</button></div>
      <nav aria-label="Store categories" className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3" style={{ scrollbarWidth: 'none' }}>{[{ name: 'All', slug: '' }, ...cats].map(c => <NavLink key={c.name} end to={c.slug ? `/shopza/c/${c.slug}` : '/shopza'} className={({ isActive }) => `shrink-0 border-b-[3px] px-2.5 py-2 text-sm font-semibold ${ring} ${isActive ? 'border-brand text-brand' : 'border-transparent text-slate-600 hover:text-navy'}`}>{c.name}</NavLink>)}</nav></div>
  </header>
}
/** Phones: main places at the bottom, with the cart above them */
function BottomBar({ hideCart }) {
  const lines = useLines()
  const tab = ({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-xs font-bold ${isActive ? 'text-brand' : 'text-slate-600'}`
  return <div className="fixed inset-x-0 bottom-0 z-40 md:hidden">
    {lines.length > 0 && !hideCart && <button type="button" onClick={() => change({ open: true })} className="mx-3 mb-2 flex w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl bg-brand px-4 py-3 text-left font-bold text-white shadow-xl"><ShoppingCart size={22} /><span className="flex-1 text-sm">{count(lines)} {count(lines) === 1 ? 'item' : 'items'}<span className="block text-base tabular-nums">{rupees(sum(lines))}</span></span>View cart<ChevronRight size={20} /></button>}
    <nav aria-label="Store" className="grid grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]"><NavLink end to="/shopza" className={tab}><Home size={21} />Store</NavLink><NavLink to="/shopza/categories" className={tab}><LayoutGrid size={21} />Categories</NavLink><NavLink to="/shopza/saved" className={tab}><Heart size={21} />Saved</NavLink><NavLink to={isLoggedIn() ? '/profile' : '/signin?next=/shopza'} className={tab}><UserRound size={21} />Account</NavLink></nav></div>
}

/* ---------- cart ---------- */
const Line = ({ p, onOpen }) => <li className="flex gap-3 py-3.5"><Link to={link(p)} onClick={onOpen} tabIndex={-1} aria-hidden="true"><Pic src={p.image} className="h-16 w-16 rounded-lg" /></Link><div className="min-w-0 flex-1"><Link to={link(p)} onClick={onOpen} className="line-clamp-2 font-semibold leading-snug text-navy hover:text-brand">{p.name}</Link><p className="text-sm text-slate-500">{p.unit}</p><button type="button" aria-label={`Remove ${p.name} from cart`} onClick={() => setQty(p.id, 0)} className={`mt-1 flex items-center gap-1 rounded text-sm font-semibold text-slate-600 hover:text-red-700 ${ring}`}><Trash2 size={14} />Remove</button></div><div className="w-24 shrink-0 space-y-1.5 text-right"><Quantity p={p} /><b className="block tabular-nums text-navy">{rupees(p.price * p.qty)}</b></div></li>
function Bill({ lines }) {
  const mrp = lines.reduce((s, p) => s + Math.max(p.mrp, p.price) * p.qty, 0), total = sum(lines)
  return <dl className="space-y-2 text-slate-600"><div className="flex justify-between"><dt>Price of {count(lines)} {count(lines) === 1 ? 'item' : 'items'}</dt><dd className="tabular-nums">{rupees(mrp)}</dd></div>{mrp > total && <div className="flex justify-between font-semibold text-green-700"><dt>Discount</dt><dd className="tabular-nums">−{rupees(mrp - total)}</dd></div>}<div className="flex justify-between"><dt>Shipping</dt><dd>We confirm it by weight</dd></div><div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-navy"><dt>Product total</dt><dd className="tabular-nums">{rupees(total)}</dd></div></dl>
}
function CartPanel() {
  const { open } = useShop(), lines = useLines(), navigate = useNavigate(), box = useRef(null)
  const close = () => change({ open: false })
  useEffect(() => {
    if (!open) return
    const before = document.activeElement
    box.current?.focus(); document.body.style.overflow = 'hidden'
    const key = e => {
      if (e.key === 'Escape') close()
      if (e.key !== 'Tab') return
      const all = [...box.current.querySelectorAll('a[href]:not([tabindex="-1"]),button')], first = all[0], last = all.at(-1)
      if (e.shiftKey ? document.activeElement === first || document.activeElement === box.current : document.activeElement === last) { e.preventDefault(); (e.shiftKey ? last : first)?.focus() }
    }
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; before?.focus?.() }
  }, [open])
  if (!open) return null
  return <div className="fade-in fixed inset-0 z-[60] bg-slate-900/50" onMouseDown={e => e.target === e.currentTarget && close()}><div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Your cart" className="cart-in ml-auto flex h-full w-full max-w-md flex-col bg-white shadow-2xl outline-none">
    <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4"><h2 className="text-xl font-extrabold text-navy">Your cart</h2><button type="button" aria-label="Close cart" onClick={close} className={`rounded-full p-2 text-navy hover:bg-slate-100 ${ring}`}><X size={22} /></button></div>
    {lines.length ? <><div className="flex-1 overflow-y-auto px-5"><ul className="divide-y divide-slate-200">{lines.map(p => <Line key={p.id} p={p} onOpen={close} />)}</ul><div className="my-4 rounded-xl bg-slate-50 p-4"><Bill lines={lines} /></div></div><div className="border-t border-slate-200 p-4"><button type="button" onClick={() => { close(); navigate('/shopza/checkout') }} className="btn w-full bg-brand !py-3.5 text-white">Continue, {rupees(sum(lines))}<ArrowRight size={20} /></button></div></>
      : <div className="flex-1 px-5"><Empty icon={ShoppingCart} title="Your cart is empty" text="Products you add will show here."><button type="button" className="btn bg-brand text-white" onClick={() => { close(); navigate('/shopza') }}>Start shopping</button></Empty></div>}</div></div>
}

/* ---------- front page ---------- */
function Banners() {
  const box = useRef(null), [at, setAt] = useState(0), hold = useRef(false)
  const first = page('shopza'), list = CONTENT.shop_banner.map(b => (b.main ? { ...b, title: first.title, text: first.text } : b))
  const go = i => box.current?.scrollTo({ left: (i + list.length) % list.length * box.current.clientWidth, behavior: 'smooth' })
  useEffect(() => {
    if (list.length < 2 || matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const t = setInterval(() => { if (!hold.current && !document.hidden) go(Math.round(box.current.scrollLeft / box.current.clientWidth) + 1) }, 6000)
    return () => clearInterval(t)
  }, [list.length])
  if (!list.length) return null
  const arrow = `absolute bottom-10 z-10 hidden h-11 w-11 place-items-center rounded-full bg-white text-navy shadow-lg md:grid ${ring}`
  return <section aria-label="Offers and collections" className="relative" onMouseEnter={() => { hold.current = true }} onMouseLeave={() => { hold.current = false }} onFocus={() => { hold.current = true }} onBlur={() => { hold.current = false }}>
    <div ref={box} onScroll={e => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl" style={{ scrollbarWidth: 'none' }}>{list.map((b, i) => { const H = i ? 'h2' : 'h1', to = b.link || '/shopza'; return <div key={i} className="relative flex min-h-[200px] w-full shrink-0 snap-center overflow-hidden text-white sm:min-h-[280px]" style={{ background: b.color }}>
      {b.image && <><Pic src={b.image} eager={!i} className="absolute inset-y-0 right-0 h-full w-3/5" /><span className="absolute inset-0" style={{ background: `linear-gradient(90deg, ${b.color} 42%, ${b.color}cc 58%, transparent 92%)` }} /></>}
      <div className="relative flex max-w-[72%] flex-col items-start justify-center gap-2 p-5 sm:max-w-lg sm:gap-3 sm:p-12"><H className="text-2xl font-black leading-tight sm:text-4xl">{b.title}</H><p className="text-sm text-white/90 sm:text-lg">{b.text}</p>{to.startsWith('/') ? <Link to={to} className={`btn mt-1 bg-sun !px-5 !py-2.5 text-navy ${ring}`}>{b.button}</Link> : <a href={to} className={`btn mt-1 bg-sun !px-5 !py-2.5 text-navy ${ring}`}>{b.button}</a>}</div></div> })}</div>
    {list.length > 1 && <><button type="button" aria-label="Previous banner" onClick={() => go(at - 1)} className={`${arrow} right-16`}><ChevronLeft /></button><button type="button" aria-label="Next banner" onClick={() => go(at + 1)} className={`${arrow} right-4`}><ChevronRight /></button>
      <div className="mt-3 flex justify-center gap-2">{list.map((_, i) => <button key={i} type="button" aria-label={`Banner ${i + 1}`} aria-current={i === at} onClick={() => go(i)} className={`h-2 rounded-full transition-all ${i === at ? 'w-7 bg-brand' : 'w-2 bg-slate-300'} ${ring}`} />)}</div></>}</section>
}
const Tiles = () => <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-10">{useCategories().map(c => <Link key={c.name} to={`/shopza/c/${c.slug}`} className={`group rounded-xl text-center ${ring}`}><span className="block overflow-hidden rounded-xl" style={{ background: c.color }}><Pic src={c.image} className="aspect-square w-full transition duration-300 group-hover:scale-105" /></span><span className="mt-1.5 block text-[13px] font-bold leading-tight text-navy group-hover:text-brand">{c.name}</span></Link>)}</div>
function ShipForYou() {
  const [copied, setCopied] = useState(false)
  const address = `${BRAND}, ${SITE.shop_address}, ${PHONE}`
  return <section className="grid gap-4 lg:grid-cols-2"><div className="rounded-2xl bg-navy p-6 text-white sm:p-8"><h2 className="text-2xl font-black">Bought something on another Indian site?</h2><p className="mt-2 text-slate-300">Use our address at their checkout. We collect your parcels, pack them in one box and ship it to you.</p><p className="mt-5 font-bold">{BRAND}</p><p className="text-slate-300">{SITE.shop_address}</p><p className="text-slate-300">{PHONE}</p><button type="button" className="btn mt-5 bg-sun text-navy" onClick={() => navigator.clipboard?.writeText(address).then(() => setCopied(true)).catch(() => {})}>{copied ? <Check size={18} /> : <Copy size={18} />}{copied ? 'Address copied' : 'Copy address'}</button></div>
    <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-2xl font-black text-navy">Cannot find it? We buy it for you</h2><p className="mt-2 text-slate-600">Send us the product name or a link. We check the price in India and tell you the total with shipping.</p><div className="mt-5 flex flex-wrap gap-2">{BRANDS.map(([n]) => <a key={n} href={waLink(`Hi ${SHOP}, I want to shop from ${n}.`)} target="_blank" rel="noreferrer" className={`rounded-full border border-slate-300 px-3.5 py-1.5 text-sm font-semibold text-navy hover:border-brand hover:text-brand ${ring}`}>{n}</a>)}</div><a href={waLink(`Hi ${SHOP}, please buy this for me: `)} target="_blank" rel="noreferrer" className="btn mt-5 bg-wa text-white"><MessageCircle size={18} />Ask on WhatsApp</a></div></section>
}
function Front() {
  const { products, failed } = useShop(), cats = useCategories()
  useTitle('Shop in India, shipped to you')
  const deals = useMemo(() => (products || []).filter(p => off(p) >= 20).sort((a, b) => off(b) - off(a)).slice(0, 16), [products])
  const small = useMemo(() => (products || []).filter(p => p.price < 150).slice(0, 16), [products])
  return <div className="space-y-9 pt-4"><Banners />
    {!products ? failed ? <Failed text={failed} /> : <Bones /> : !products.length ? <Empty icon={Gift} title="The store opens soon" text="Products will show here when they are added." /> : <><section aria-label="Shop by category"><h2 className="mb-3 text-xl font-extrabold text-navy sm:text-2xl">Shop by category</h2><Tiles /></section>
      {deals.length > 2 && <Shelf title="Biggest savings" to="/shopza/search?off=20" products={deals} />}{small.length > 2 && <Shelf title="Under ₹150" to="/shopza/search?max=150" products={small} />}
      {cats.slice(0, 5).map(c => <Shelf key={c.name} title={c.name} to={`/shopza/c/${c.slug}`} products={c.products} />)}<ShipForYou />{cats.slice(5).map(c => <Shelf key={c.name} title={c.name} to={`/shopza/c/${c.slug}`} products={c.products} />)}</>}</div>
}

/* ---------- category and search ---------- */
const SORTS = [['', 'Our order'], ['low', 'Price, low to high'], ['high', 'Price, high to low'], ['off', 'Biggest discount'], ['name', 'Name, A to Z']]
function List({ products, title, note, missing }) {
  const [params, setParams] = useSearchParams()
  const get = k => params.get(k) || ''
  const set = (k, v) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n, { replace: true }) }
  const max = Number(get('max')) || 0, least = Number(get('off')) || 0, sort = get('sort')
  const shown = products.filter(p => (!max || p.price < max) && (!least || off(p) >= least))
  const by = { low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, off: (a, b) => off(b) - off(a), name: (a, b) => a.name.localeCompare(b.name) }[sort]
  if (by) shown.sort(by)
  const chip = (k, v, t) => { const on = get(k) === v; return <button key={k + v} type="button" aria-pressed={on} onClick={() => set(k, on ? '' : v)} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${ring} ${on ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-navy hover:border-brand'}`}>{t}</button> }
  return <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-3"><div className="mr-auto"><h1 className="text-2xl font-extrabold text-navy">{title}</h1><p className="text-sm text-slate-500">{shown.length} {shown.length === 1 ? 'product' : 'products'}{note}</p></div><select aria-label="Sort products" value={sort} onChange={e => set('sort', e.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 font-semibold text-navy outline-none focus:ring-2 focus:ring-brand/30">{SORTS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div>
    <div role="group" aria-label="Filters" className="no-scrollbar my-4 flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>{chip('max', '150', 'Under ₹150')}{chip('max', '300', 'Under ₹300')}{chip('max', '1000', 'Under ₹1,000')}{chip('off', '10', '10% off or more')}{chip('off', '20', '20% off or more')}{chip('off', '30', '30% off or more')}</div>
    {shown.length ? <div className={`${GRID} ${missing ? 'lg:grid-cols-5 xl:grid-cols-6' : 'lg:grid-cols-4 xl:grid-cols-5'}`}>{shown.map(p => <Card key={p.id} p={p} />)}</div> : missing && !products.length ? missing : <Empty icon={Search} title="Nothing matches these filters" text="Remove a filter to see more products."><button type="button" className="btn bg-brand text-white" onClick={() => { const n = new URLSearchParams(params); n.delete('max'); n.delete('off'); setParams(n, { replace: true }) }}>Clear filters</button></Empty>}</div>
}
function Category({ id: name }) {
  const { products, failed } = useShop(), cats = useCategories(), rail = useRef(null)
  const cat = cats.find(c => c.slug === name)
  useTitle(cat?.name || 'Store')
  useEffect(() => { rail.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }) }, [name])
  if (!products) return <div className="pt-5">{failed ? <Failed text={failed} /> : <Bones />}</div>
  if (!cat) return <Empty icon={LayoutGrid} title="This category is empty" text="Look at the other categories."><Link to="/shopza/categories" className="btn bg-brand text-white">See all categories</Link></Empty>
  return <div className="flex items-start gap-4 pt-5 lg:gap-7"><nav ref={rail} aria-label="Categories" className="no-scrollbar sticky top-40 hidden max-h-[calc(100vh-11rem)] w-56 shrink-0 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 lg:block">{cats.map(c => <NavLink key={c.name} to={`/shopza/c/${c.slug}`} className={({ isActive }) => `flex items-center gap-3 rounded-lg p-2 font-semibold leading-tight ${ring} ${isActive ? 'bg-blue-50 text-brand' : 'text-navy hover:bg-slate-50'}`}><Pic src={c.image} className="h-11 w-11 shrink-0 rounded-lg" />{c.name}</NavLink>)}</nav><List key={cat.name} products={cat.products} title={cat.name} /></div>
}
function Results() {
  const [params] = useSearchParams(), q = params.get('q') || '', { products, failed } = useShop()
  useTitle(q ? `Results for ${q}` : 'All products')
  if (!products) return <div className="pt-5">{failed ? <Failed text={failed} /> : <Bones />}</div>
  return <div className="pt-5"><List products={q ? find(products, q) : [...products]} title={q ? `Results for “${q}”` : 'All products'} missing={<Empty icon={Search} title={`We do not have “${q}” yet`} text="We can buy it in India for you and ship it."><a className="btn bg-wa text-white" href={waLink(`Hi ${SHOP}, please buy this for me: ${q}`)} target="_blank" rel="noreferrer"><MessageCircle size={18} />Ask us to buy it</a></Empty>} /></div>
}
const Categories = () => { useTitle('All categories'); const { products, failed } = useShop(); return <div className="pt-5"><h1 className="mb-4 text-2xl font-extrabold text-navy">All categories</h1>{products ? <Tiles /> : failed ? <Failed text={failed} /> : <Bones />}</div> }
function Saved() {
  const { products, saved } = useShop(), list = saved.map(id => (products || []).find(p => p.id === id)).filter(Boolean)
  useTitle('Saved items')
  return <div className="pt-5"><h1 className="mb-4 text-2xl font-extrabold text-navy">Saved items</h1>{!products ? <Bones n={6} /> : list.length ? <div className={`${GRID} lg:grid-cols-5 xl:grid-cols-6`}>{list.map(p => <Card key={p.id} p={p} />)}</div> : <Empty icon={Heart} title="Nothing saved yet" text="Press the heart on a product to keep it here."><Link to="/shopza" className="btn bg-brand text-white">Start shopping</Link></Empty>}</div>
}

/* ---------- one product ---------- */
function Product({ id }) {
  const { products, failed, to } = useShop(), navigate = useNavigate()
  const p = (products || []).find(x => x.id === parseInt(id, 10))
  useTitle(p?.name || 'Product')
  if (!p) return products && loadedAt ? <Empty icon={Gift} title="This product is not in the store now" text="It may be sold out or removed."><Link to="/shopza" className="btn bg-brand text-white">See all products</Link></Empty> : <div className="pt-5">{failed ? <Failed text={failed} /> : <Bones n={4} />}</div>
  const cat = catOf(p), like = products.filter(x => x.id !== p.id && catOf(x) === cat).slice(0, 14)
  const facts = [['Brand', p.brand], ['Pack size', p.unit], ['Category', cat], ['Note', p.tag], ['Rating', p.rating]].filter(f => f[1])
  return <div className="space-y-10 pt-4"><nav aria-label="Breadcrumb" className="flex flex-wrap gap-1.5 text-sm text-slate-500"><Link to="/shopza" className="hover:text-brand">{SHOP}</Link>/<Link to={`/shopza/c/${slug(cat)}`} className="hover:text-brand">{cat}</Link>/<span className="text-navy">{p.name}</span></nav>
    <div className="grid items-start gap-6 !mt-4 lg:grid-cols-2 lg:gap-12"><div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white"><Pic src={p.image} alt={p.name} eager className="aspect-square w-full !object-contain" /><SaveButton p={p} className="absolute right-4 top-4 !h-11 !w-11" /></div>
      <div className="space-y-5"><div>{p.brand && <p className="font-semibold text-slate-500">{p.brand}</p>}<h1 className="text-3xl font-extrabold leading-tight text-navy">{p.name}</h1>{p.unit && <p className="mt-1 text-lg text-slate-600">{p.unit}</p>}</div><div><Price p={p} big /><p className="mt-1 text-sm text-slate-500">Price of the product in rupees. Shipping is separate.</p>{p.left ? <p className="mt-1 font-bold text-red-700">Only {p.left} left</p> : null}</div>
        <div className="flex flex-wrap gap-3"><Quantity p={p} wide /><button type="button" className="btn h-12 bg-sun !py-0 text-navy" onClick={() => { if (!state.cart[p.id]) setQty(p.id, 1); navigate('/shopza/checkout') }}>Buy now</button></div>
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">{[[Truck, `Delivery to ${to}`, <>{to === 'India' ? 'We send it by a domestic courier.' : 'We ship it from India by an international courier.'} <Link to={to === 'India' ? '/domestic-quote' : '/shipping_rate'} className="font-semibold text-brand hover:underline">See shipping prices</Link></>], [PackageCheck, 'Packed in India', 'We can pack it in one box with your other parcels.'], [ShieldCheck, 'Pay after we confirm', 'We check stock and shipping cost first. You pay after you agree.']].map(([I, t, d]) => <li key={t} className="flex gap-3 p-4"><I size={24} className="mt-0.5 shrink-0 text-brand" /><span><b className="block text-navy">{t}</b><span className="text-slate-600">{d}</span></span></li>)}</ul>
        {p.description && <div><h2 className="mb-1 text-lg font-extrabold text-navy">About this product</h2><p className="whitespace-pre-line text-slate-600">{p.description}</p></div>}
        <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-slate-600">{facts.map(([k, v]) => <React.Fragment key={k}><dt className="text-slate-500">{k}</dt><dd className="font-semibold text-navy">{v}</dd></React.Fragment>)}</dl></div></div>
    {like.length > 0 && <Shelf title="More like this" to={`/shopza/c/${slug(cat)}`} products={like} />}</div>
}

/* ---------- checkout ---------- */
const Input = ({ label, hint, wide, children, ...p }) => <label className={`block ${wide ? 'sm:col-span-2' : ''}`}><span className="mb-1 block font-semibold text-navy">{label}</span>{children || <input className="input" {...p} />}{hint && <span className="mt-1 block text-sm text-slate-500">{hint}</span>}</label>
function Checkout() {
  const lines = useLines(), { products, to, failed } = useShop(), signedIn = isLoggedIn()
  const [f, setF] = useState(() => ({ name: '', phone: '', street: '', city: '', state: '', code: '', ...read('shop_address', {}) }))
  const [pay, setPay] = useState('whatsapp')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(null)
  useTitle('Checkout')
  useEffect(() => { if (signedIn) api('/api/auth/me', { auth: true }).then(u => setF(x => ({ ...x, name: x.name || u.name || '', phone: x.phone || u.phone || '' }))).catch(() => {}) }, [signedIn])
  useEffect(() => { if (to !== 'India') setPay('whatsapp') }, [to])
  const set = k => e => setF(x => ({ ...x, [k]: e.target.value }))
  const words = lines.map(p => `${p.name}${p.unit ? ` (${p.unit})` : ''} x${p.qty}`).join(', ')
  if (done) return <Empty icon={Check} title={`Order #${done.id} is placed`} text={`Product total ${rupees(done.total)}. We check stock and shipping now, and send you the full price. You have not paid anything yet.`}><div className="flex flex-wrap justify-center gap-3"><a className="btn bg-wa text-white" target="_blank" rel="noreferrer" href={waLink(`Hi ${SHOP}, I placed order #${done.id}: ${done.words}. Product total ${rupees(done.total)}, delivery to ${done.to}. Please confirm the shipping price and payment.`)}><MessageCircle size={18} />Confirm on WhatsApp</a><Link to="/profile" className="btn border border-slate-300 text-navy">See my orders</Link></div></Empty>
  if (!products) return <div className="pt-5">{failed ? <Failed text={failed} /> : <Bones n={4} />}</div>
  if (!lines.length) return <Empty icon={ShoppingCart} title="Your cart is empty" text="Add a product to check out."><Link to="/shopza" className="btn bg-brand text-white">Start shopping</Link></Empty>
  const submit = async e => {
    e.preventDefault(); setErr('')
    if (f.phone.replace(/\D/g, '').length < 7) return setErr('Enter a phone number the courier can call.')
    setBusy(true)
    try {
      const order = await api('/api/shopza/orders', { method: 'POST', auth: true, body: { items: lines.map(p => ({ product_id: p.id, quantity: p.qty })), payment_method: pay, delivery_country: to, note: `Deliver to: ${[f.name, f.phone, f.street, f.city, f.state, f.code].map(x => x.trim()).filter(Boolean).join(', ')}` } })
      keep('shop_address', f); setDone({ ...order, words, to }); change({ cart: {} }); window.scrollTo(0, 0)
    } catch (x) { setErr(x.status === 401 ? 'Your sign-in has ended. Sign in again to place the order.' : x.status ? x.message : 'We cannot reach the store. Your cart is safe. Try again.') } finally { setBusy(false) }
  }
  return <div className="pt-5"><Link to="/shopza" className="mb-3 inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"><ArrowLeft size={18} />Continue shopping</Link><h1 className="mb-5 text-3xl font-extrabold text-navy">Checkout</h1>
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem]">{signedIn ? <form id="order" onSubmit={submit} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"><h2 className="text-xl font-extrabold text-navy">Delivery address</h2>
      <div className="grid gap-4 sm:grid-cols-2"><Input label="Receiver name" required maxLength={120} autoComplete="name" value={f.name} onChange={set('name')} /><Input label="Phone number" type="tel" required maxLength={20} autoComplete="tel" value={f.phone} onChange={set('phone')} hint={to === 'India' ? '' : 'Start with the country code.'} />
        <Input label="Country"><select className="input" value={to} onChange={e => change({ to: e.target.value })}>{[...new Set(['India', ...COUNTRIES, to])].map(c => <option key={c}>{c}</option>)}</select></Input><Input label={to === 'India' ? 'Pincode' : 'Postal code'} required maxLength={12} autoComplete="postal-code" value={f.code} onChange={set('code')} /><Input wide label="House and street" required maxLength={300} autoComplete="street-address" value={f.street} onChange={set('street')} /><Input label="City" required maxLength={80} value={f.city} onChange={set('city')} /><Input label="State or region" maxLength={80} value={f.state} onChange={set('state')} /></div>
      <fieldset className="space-y-3"><legend className="mb-3 text-xl font-extrabold text-navy">Payment</legend>{[['whatsapp', 'Pay after we confirm', 'We send the full price on WhatsApp. You pay after you agree.'], ...(to === 'India' ? [['cod', 'Cash on delivery', 'We confirm the order by phone before we send it.']] : [])].map(([k, t, d]) => <label key={k} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${pay === k ? 'border-brand bg-blue-50' : 'border-slate-300'}`}><input type="radio" name="pay" checked={pay === k} onChange={() => setPay(k)} className="mt-1 h-4 w-4 accent-blue-600" /><span><b className="block text-navy">{t}</b><span className="text-slate-600">{d}</span></span></label>)}</fieldset></form>
      : <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"><h2 className="text-2xl font-extrabold text-navy">Sign in to place the order</h2><p className="text-slate-600">Your cart stays here. With an account you can follow the order.</p><div className="flex flex-wrap gap-3"><Link to="/signin?next=/shopza/checkout" className="btn bg-brand text-white">Sign in</Link><Link to="/signup?next=/shopza/checkout" className="btn border border-slate-300 text-navy">Create an account</Link></div><p className="border-t border-slate-200 pt-4 text-slate-600">No account? <a className="font-bold text-brand hover:underline" target="_blank" rel="noreferrer" href={waLink(`Hi ${SHOP}, I want to order: ${words}. Product total ${rupees(sum(lines))}, delivery to ${to}. Please confirm the price and shipping.`)}>Order on WhatsApp</a></p></div>}
      <aside aria-label="Order summary" className="rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-40"><h2 className="text-xl font-extrabold text-navy">Order summary</h2><ul className="max-h-80 divide-y divide-slate-200 overflow-y-auto">{lines.map(p => <Line key={p.id} p={p} />)}</ul><div className="border-t border-slate-200 pt-4"><Bill lines={lines} /></div>{err && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 font-semibold text-red-800">{err}</p>}{signedIn && <button type="submit" form="order" disabled={busy} className="btn mt-4 w-full bg-brand !py-3.5 text-white disabled:opacity-60">{busy ? 'Placing the order' : 'Place order'}</button>}<p className="mt-3 text-sm text-slate-500">You do not pay on this page.</p></aside></div></div>
}

/* ---------- pages ---------- */
export default function Shop() {
  const { pathname } = useLocation()
  useEffect(() => { loadProducts(); const f = () => { if (!document.hidden) loadProducts() }; document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); change({ open: false }) } }, [])
  const [, part, id] = pathname.split('/').filter(Boolean)
  const View = { c: Category, p: Product, search: Results, categories: Categories, saved: Saved, checkout: Checkout }[part]
  return <div className="bg-slate-50"><Header /><main className="mx-auto min-h-[70vh] max-w-7xl px-4 pb-28 md:pb-16">{!part ? <Front /> : View && (id || !['c', 'p'].includes(part)) ? <View key={part === 'c' ? 'c' : pathname} id={id} /> : <Navigate to="/shopza" replace />}</main><CartPanel /><BottomBar hideCart={part === 'checkout'} /></div>
}
