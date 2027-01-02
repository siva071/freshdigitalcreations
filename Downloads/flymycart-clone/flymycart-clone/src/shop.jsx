/* The store: front page, categories, search, product pages, cart and checkout. Opens at /shopza. */
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Link, NavLink, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, Gift, Heart, Home, IndianRupee, LayoutGrid, MapPin, MessageCircle, Minus, PackageCheck, Pencil, Plus, RotateCcw, Search, ShieldCheck, ShoppingCart, Smartphone, Tag, Trash2, Truck, UserRound, Wallet, X } from 'lucide-react'
import { api, isLoggedIn, setToken } from './lib/api.js'
import { pic } from './lib/server.js'
import { findPlace, isPin } from './lib/pincode.js'
import { OFFER, keep as keepTab, load as loadTab } from './lib/draft.js'
import { BRAND, BRANDS, CONTENT, COUNTRIES, PHONE, SHOP, SITE, page, waLink } from './data.js'

/* ---------- products, cart and saved items ---------- */
const read = (k, empty) => { try { return JSON.parse(localStorage.getItem(k)) ?? empty } catch { return empty } }
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* storage blocked: kept until the tab closes */ } }
let state = { products: read('shop_products', null), cart: read('shop_cart', {}), saved: read('shop_saved', []), to: read('shop_to', 'India'), open: false, failed: '' }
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
      <Link to={isLoggedIn() ? '/shopza/orders' : '/signin?next=/shopza'} className={top}><UserRound size={22} /><span className="hidden lg:inline">{isLoggedIn() ? 'My orders' : 'Sign in'}</span></Link>
      <Link to="/shopza/saved" aria-label={`Saved items, ${saved.length}`} className={top}><Heart size={22} /></Link>
      <button type="button" onClick={() => change({ open: true })} className={`hidden h-12 items-center gap-2.5 rounded-xl bg-brand px-4 text-left font-bold text-white md:flex ${ring}`}><ShoppingCart size={22} />{lines.length ? <span className="text-sm leading-tight">{count(lines)} {count(lines) === 1 ? 'item' : 'items'}<span className="block tabular-nums">{rupees(sum(lines))}</span></span> : 'Cart'}</button></div>
      <nav aria-label="Store categories" className="no-scrollbar mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3" style={{ scrollbarWidth: 'none' }}>{[{ name: 'All', slug: '' }, ...cats].map(c => <NavLink key={c.name} end to={c.slug ? `/shopza/c/${c.slug}` : '/shopza'} className={({ isActive }) => `shrink-0 border-b-[3px] px-2.5 py-2 text-sm font-semibold ${ring} ${isActive ? 'border-brand text-brand' : 'border-transparent text-slate-600 hover:text-navy'}`}>{c.name}</NavLink>)}</nav></div>
  </header>
}
/** Phones: main places at the bottom, with the cart above them */
function BottomBar() {
  const lines = useLines()
  const tab = ({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-xs font-bold ${isActive ? 'text-brand' : 'text-slate-600'}`
  return <div className="fixed inset-x-0 bottom-0 z-40 md:hidden">
    {lines.length > 0 && <button type="button" onClick={() => change({ open: true })} className="mx-3 mb-2 flex w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl bg-brand px-4 py-3 text-left font-bold text-white shadow-xl"><ShoppingCart size={22} /><span className="flex-1 text-sm">{count(lines)} {count(lines) === 1 ? 'item' : 'items'}<span className="block text-base tabular-nums">{rupees(sum(lines))}</span></span>View cart<ChevronRight size={20} /></button>}
    <nav aria-label="Store" className="grid grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]"><NavLink end to="/shopza" className={tab}><Home size={21} />Store</NavLink><NavLink to="/shopza/categories" className={tab}><LayoutGrid size={21} />Categories</NavLink><NavLink to="/shopza/saved" className={tab}><Heart size={21} />Saved</NavLink><NavLink to={isLoggedIn() ? '/shopza/orders' : '/signin?next=/shopza/orders'} className={tab}><PackageCheck size={21} />Orders</NavLink></nav></div>
}

/* ---------- cart ---------- */
const Line = ({ p, onOpen }) => <li className="flex gap-3 py-3.5"><Link to={link(p)} onClick={onOpen} tabIndex={-1} aria-hidden="true"><Pic src={p.image} className="h-16 w-16 rounded-lg" /></Link><div className="min-w-0 flex-1"><Link to={link(p)} onClick={onOpen} className="line-clamp-2 font-semibold leading-snug text-navy hover:text-brand">{p.name}</Link><p className="text-sm text-slate-500">{p.unit}</p><button type="button" aria-label={`Remove ${p.name} from cart`} onClick={() => setQty(p.id, 0)} className={`mt-1 flex items-center gap-1 rounded text-sm font-semibold text-slate-600 hover:text-red-700 ${ring}`}><Trash2 size={14} />Remove</button></div><div className="w-24 shrink-0 space-y-1.5 text-right"><Quantity p={p} /><b className="block tabular-nums text-navy">{rupees(p.price * p.qty)}</b></div></li>
/** Price, delivery and total from the server. Keeps the last bill on screen while a new one loads. */
function useBill(lines, { country, coupon = '', option = '', use_wallet = false, who = '' }) {
  const [bill, setBill] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(true), [round, setRound] = useState(0)
  const key = JSON.stringify([lines.map(p => [p.id, p.qty, p.price]), country, coupon, option, use_wallet, who, round])
  useEffect(() => {
    if (!lines.length) return
    let live = true
    setBusy(true)
    const t = setTimeout(() => api('/api/shopza/summary', { method: 'POST', auth: true, body: { items: lines.map(p => ({ product_id: p.id, quantity: p.qty })), country, coupon, option, use_wallet } })
      .then(x => { if (live) { setBill(x); setErr('') } }).catch(e => { if (live) { setErr(e.status ? e.message : 'We cannot reach the store right now. Your cart is safe.'); if (e.status === 409) loadProducts(true) } }).finally(() => live && setBusy(false)), 200)
    return () => { live = false; clearTimeout(t) }
  }, [key])
  return { bill, err, busy, again: () => setRound(n => n + 1) }
}
const Cost = ({ name, children, green }) => <div className={`flex justify-between gap-4 ${green ? 'font-semibold text-green-700' : ''}`}><dt>{name}</dt><dd className="text-right tabular-nums">{children}</dd></div>
/** x: a bill from the server, or a saved order */
function Bill({ x, busy, name }) {
  const saved = (x.mrp || x.goods) - x.goods, wallet = x.wallet_used || x.wallet_paid || 0
  return <dl aria-busy={busy} className={`space-y-2 text-slate-600 transition-opacity ${busy ? 'opacity-50' : ''}`}><Cost name={x.items >= 0 ? `Price of ${x.items} ${x.items === 1 ? 'item' : 'items'}` : 'Products'}>{rupees(x.goods + saved)}</Cost>{saved > 0 && <Cost green name="Product discount">−{rupees(saved)}</Cost>}{x.discount > 0 && <Cost green name={`Coupon ${x.coupon || x.coupon_code || ''}`}>−{rupees(x.discount)}</Cost>}
    <Cost name={name || 'Delivery charge'}>{x.delivery_error ? 'Not available' : x.shipping ? rupees(x.shipping) : <b className="text-green-700">Free</b>}</Cost>{x.handling > 0 && <Cost name="Handling charge">{rupees(x.handling)}</Cost>}
    {wallet > 0 ? <><div className="flex justify-between border-t border-slate-200 pt-3 font-bold text-navy"><dt>Total</dt><dd className="tabular-nums">{rupees(x.total)}</dd></div><Cost green name="From your wallet">−{rupees(wallet)}</Cost>{x.status !== 'cancelled' && <div className="flex justify-between text-lg font-extrabold text-navy"><dt>{x.payment_status === 'paid' && x.total > wallet ? 'Paid online' : 'To pay'}</dt><dd className="tabular-nums">{rupees(x.total - wallet)}</dd></div>}</>
      : <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold text-navy"><dt>{x.payment_status === 'paid' || x.status === 'cancelled' ? 'Total' : 'To pay'}</dt><dd className="tabular-nums">{rupees(x.total)}</dd></div>}</dl>
}
let settings = null
function useSettings() { const [v, setV] = useState(settings); useEffect(() => { api('/api/shopza/config').then(x => { settings = x; setV(x) }).catch(() => {}) }, []); return v }
/** India: how much is missing for free delivery */
function FreeBar({ goods, to }) {
  const s = useSettings()
  if (to !== 'India' || !s?.free_above || !s.fee) return null
  const left = s.free_above - goods
  return <div className="rounded-xl bg-green-50 p-3 text-sm font-semibold text-green-900">{left > 0 ? `Add ${rupees(left)} more for free delivery` : 'You get free delivery'}<span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-green-200"><span className="block h-full rounded-full bg-green-600 transition-all" style={{ width: `${Math.min(100, goods / s.free_above * 100)}%` }} /></span></div>
}
function CartPanel() {
  const { open, to } = useShop(), lines = useLines(), navigate = useNavigate(), box = useRef(null)
  const { bill, err, busy } = useBill(open ? lines : [], { country: to })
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
    {lines.length ? <><div className="flex-1 overflow-y-auto px-5"><div className="pt-4"><FreeBar goods={sum(lines)} to={to} /></div><ul className="divide-y divide-slate-200">{lines.map(p => <Line key={p.id} p={p} onOpen={close} />)}</ul><div className="my-4 rounded-xl bg-slate-50 p-4">{err ? <p role="alert" className="text-red-800">{err}</p> : bill ? <Bill x={bill} busy={busy} name={`Delivery to ${to}`} /> : <div className="space-y-3"><div className="skeleton h-4 rounded" /><div className="skeleton h-4 rounded" /><div className="skeleton h-6 rounded" /></div>}{bill?.delivery_error && !err && <p className="mt-2 text-sm text-red-800">{bill.delivery_error}</p>}</div></div><div className="border-t border-slate-200 p-4"><button type="button" onClick={() => { close(); navigate('/shopza/checkout') }} className="btn w-full bg-brand !py-3.5 text-white">Go to checkout<ArrowRight size={20} /></button></div></>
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
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">{[[Truck, `Delivery to ${to}`, <>{to === 'India' ? 'We send it by a domestic courier.' : 'We ship it from India by an international courier.'} <Link to={to === 'India' ? '/domestic-quote' : '/shipping_rate'} className="font-semibold text-brand hover:underline">See shipping prices</Link></>], [PackageCheck, 'Packed in India', 'We can pack it in one box with your other parcels.'], [ShieldCheck, 'Full price before you order', 'The checkout shows the delivery charge and the total.']].map(([I, t, d]) => <li key={t} className="flex gap-3 p-4"><I size={24} className="mt-0.5 shrink-0 text-brand" /><span><b className="block text-navy">{t}</b><span className="text-slate-600">{d}</span></span></li>)}</ul>
        {p.description && <div><h2 className="mb-1 text-lg font-extrabold text-navy">About this product</h2><p className="whitespace-pre-line text-slate-600">{p.description}</p></div>}
        <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-slate-600">{facts.map(([k, v]) => <React.Fragment key={k}><dt className="text-slate-500">{k}</dt><dd className="font-semibold text-navy">{v}</dd></React.Fragment>)}</dl></div></div>
    {like.length > 0 && <Shelf title="More like this" to={`/shopza/c/${slug(cat)}`} products={like} />}</div>
}

/* ---------- checkout ---------- */
const Input = ({ label, hint, wide, children, ...p }) => <label className={`block ${wide ? 'sm:col-span-2' : ''}`}><span className="mb-1 block font-semibold text-navy">{label}</span>{children || <input className="input" {...p} />}{hint && <span className="mt-1 block text-sm text-slate-500">{hint}</span>}</label>
const Wrong = ({ children }) => (children ? <p role="alert" className="rounded-lg bg-red-50 p-3 font-semibold text-red-800">{children}</p> : null)
const Countries = ({ value, ...p }) => <select className="input" value={value} {...p}>{[...new Set(['India', ...COUNTRIES, value])].map(c => <option key={c}>{c}</option>)}</select>
function Step({ n, title, done, children, action }) {
  return <section aria-label={title} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"><div className="mb-4 flex items-center gap-3"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${done ? 'bg-green-600 text-white' : 'bg-blue-50 text-brand'}`}>{done ? <Check size={18} strokeWidth={3} /> : n}</span><h2 className="mr-auto text-xl font-extrabold text-navy">{title}</h2>{action}</div>{children}</section>
}
const Choice = ({ name, on, pick, title, text, right, icon: Icon }) => <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${on ? 'border-brand bg-blue-50' : 'border-slate-300 hover:border-slate-400'}`}><input type="radio" name={name} checked={on} onChange={pick} className="mt-1 h-4 w-4 shrink-0 accent-blue-600" />{Icon && <Icon size={22} className="mt-0.5 shrink-0 text-brand" />}<span className="min-w-0 flex-1"><b className="block text-navy">{title}</b><span className="text-slate-600">{text}</span></span>{right && <b className="shrink-0 tabular-nums text-navy">{right}</b>}</label>

/** Sign in or make an account without leaving the checkout */
function Account({ onDone }) {
  const [make, setMake] = useState(false), [f, setF] = useState({ name: '', phone: '', email: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const go = async e => {
    e.preventDefault(); setBusy(true); setErr('')
    try { setToken((await api(make ? '/api/auth/signup' : '/api/auth/login', { method: 'POST', body: make ? f : { email: f.email, password: f.password } })).access_token); onDone() } catch (x) { setErr(x.status ? x.message : 'We cannot reach the store. Try again.'); setBusy(false) }
  }
  return <form onSubmit={go} className="grid gap-4 sm:grid-cols-2">{make && <><Input label="Your name" required maxLength={120} autoComplete="name" value={f.name} onChange={set('name')} /><Input label="Phone number" type="tel" required maxLength={20} autoComplete="tel" value={f.phone} onChange={set('phone')} /></>}<Input label="Email" type="email" required autoComplete="email" value={f.email} onChange={set('email')} /><Input label="Password" type="password" required minLength={6} autoComplete={make ? 'new-password' : 'current-password'} value={f.password} onChange={set('password')} />
    <div className="space-y-3 sm:col-span-2"><Wrong>{err}</Wrong><div className="flex flex-wrap items-center gap-4"><button type="submit" disabled={busy} className="btn bg-brand text-white disabled:opacity-60">{make ? 'Create account' : 'Sign in'}</button><button type="button" onClick={() => { setMake(!make); setErr('') }} className={`rounded font-bold text-brand hover:underline ${ring}`}>{make ? 'I have an account' : 'I am new here'}</button></div></div></form>
}
const NO_ADDRESS = { label: 'Home', full_name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India', is_default: false }
const addressText = a => [a.line1, a.line2, a.city, a.state, a.pincode, a.country].filter(Boolean).join(', ')
const addressProblem = a => a.country === 'India' && !/^[1-9]\d{5}$/.test(a.pincode.trim()) ? 'Enter a 6-digit pincode.' : a.country === 'India' && !/^[6-9]\d{9}$/.test(a.phone.replace(/\D/g, '').slice(-10)) ? 'Enter a 10-digit Indian mobile number.' : a.phone.replace(/\D/g, '').length < 7 ? 'Enter a phone number the courier can call.' : ''
function AddressForm({ value, onSaved, onCancel }) {
  const [f, setF] = useState(value), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value }), india = f.country === 'India', filled = useRef('')
  const setPin = e => {
    const pincode = e.target.value
    setF({ ...f, pincode })
    if (india && isPin(pincode)) findPlace(pincode).then(p => {
      setF(x => { // a city that the customer typed stays
        if (x.pincode !== pincode || x.country !== 'India') return x
        const city = p.city && (!x.city || x.city === filled.current) ? (filled.current = p.city) : x.city
        return { ...x, city, state: p.state || x.state }
      })
    })
  }
  const save = async e => {
    e.preventDefault()
    const bad = addressProblem(f)
    if (bad) return setErr(bad)
    setBusy(true); setErr('')
    const { id, ...body } = f
    try { onSaved(await api(`/api/addresses${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', auth: true, body: Object.fromEntries(Object.entries(body).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])) })) } catch (x) { setErr(x.status ? x.message : 'We cannot reach the store. Try again.'); setBusy(false) }
  }
  return <form onSubmit={save} className="grid gap-4 sm:grid-cols-2"><Input label="Country"><Countries value={f.country} onChange={set('country')} /></Input><Input label={india ? 'Pincode' : 'Postal code'} required maxLength={12} inputMode={india ? 'numeric' : undefined} autoComplete="postal-code" value={f.pincode} onChange={setPin} hint={india ? 'We fill in the state for you when we know the pincode.' : ''} /><Input label="Receiver name" required maxLength={120} autoComplete="name" value={f.full_name} onChange={set('full_name')} /><Input label="Phone number" type="tel" required maxLength={20} autoComplete="tel" value={f.phone} onChange={set('phone')} placeholder={india ? '' : 'With country code'} /><Input wide label="House, building and street" required minLength={3} maxLength={255} autoComplete="address-line1" value={f.line1} onChange={set('line1')} /><Input wide label="Area or landmark (optional)" maxLength={255} autoComplete="address-line2" value={f.line2} onChange={set('line2')} /><Input label="City" required maxLength={80} value={f.city} onChange={set('city')} /><Input label="State or region" required={india} maxLength={80} value={f.state} onChange={set('state')} />
    <fieldset className="sm:col-span-2"><legend className="mb-2 font-semibold text-navy">Save as</legend><div className="flex flex-wrap gap-2">{['Home', 'Work', 'Other'].map(l => <button key={l} type="button" aria-pressed={f.label === l} onClick={() => setF({ ...f, label: l })} className={`rounded-full border px-5 py-2 font-semibold ${ring} ${f.label === l ? 'border-brand bg-brand text-white' : 'border-slate-300 text-navy'}`}>{l}</button>)}</div></fieldset>
    <div className="space-y-3 sm:col-span-2"><Wrong>{err}</Wrong><div className="flex gap-3"><button type="submit" disabled={busy} className="btn bg-brand text-white disabled:opacity-60">Save address</button>{onCancel && <button type="button" onClick={onCancel} className="btn border border-slate-300 text-navy">Cancel</button>}</div></div></form>
}

/** Opens the Razorpay window. Resolves to its answer, or null when the customer closes it. */
function payWindow(pay, about) {
  const ready = window.Razorpay ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('The payment window did not load. Check your internet and try again.')) }; document.head.append(s) })
  return ready.then(() => new Promise(done => new window.Razorpay({ key: pay.key, order_id: pay.order_id, amount: pay.amount, currency: pay.currency, name: pay.name || SHOP, description: about, prefill: pay.prefill, theme: { color: SITE.color_main }, handler: done, modal: { ondismiss: () => done(null) } }).open()))
}
async function payOrder(order) {
  const r = await payWindow(order.pay, `Order #${order.id}`)
  return r ? api(`/api/shopza/orders/${order.id}/paid`, { method: 'POST', auth: true, body: { razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature } }) : null
}
const METHODS = { online: ['UPI, card or net banking', 'Pay now in a secure Razorpay window.', Smartphone], cod: ['Cash on delivery', 'Pay the courier when the order arrives.', IndianRupee], wallet: ['Wallet', 'Your wallet pays the whole order.', Wallet], later: ['Pay after we accept the order', 'We check stock and send you a payment request. We ship after you pay.', ShieldCheck] }

function Checkout() {
  const lines = useLines(), { products, to, failed } = useShop(), navigate = useNavigate()
  const [signedIn, setSignedIn] = useState(isLoggedIn()), [me, setMe] = useState(null)
  const [book, setBook] = useState(null), [at, setAt] = useState(null), [form, setForm] = useState(null), [all, setAll] = useState(false)
  const [typed, setTyped] = useState(() => loadTab(OFFER) || ''), [coupon, setCoupon] = useState(typed), [option, setOption] = useState(''), [pay, setPay] = useState(''), [useWallet, setUseWallet] = useState(true)
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const done = useRef(false)
  useTitle('Checkout')
  const address = book?.find(a => a.id === at), country = address?.country || to
  const { bill, err: billErr, busy: billBusy, again } = useBill(lines, { country, coupon, option, use_wallet: useWallet && signedIn, who: signedIn })
  const out = e => { if (e.status === 401) { setToken(null); setSignedIn(false); setBook(null); return true } return false }
  useEffect(() => {
    if (!signedIn) return
    api('/api/auth/me', { auth: true }).then(setMe).catch(e => { if (!out(e)) setMe({}) })
    api('/api/addresses', { auth: true }).then(list => { setBook(list); const last = read('shop_address_id', 0); setAt((list.find(a => a.id === last) || list.find(a => a.country === to) || list[0])?.id ?? null) }).catch(e => { if (!out(e)) setErr('Your addresses did not load. Refresh the page.') })
  }, [signedIn])
  useEffect(() => { setOption('') }, [country])
  useEffect(() => { if (address && address.country !== to) change({ to: address.country }) }, [address])
  useEffect(() => { if (bill && !bill.methods.includes(pay)) setPay(bill.methods[0]) }, [bill])
  if (done.current) return <div className="pt-5"><Bones n={4} /></div>
  if (!products) return <div className="pt-5">{failed ? <Failed text={failed} /> : <Bones n={4} />}</div>
  if (!lines.length) return <Empty icon={ShoppingCart} title="Your cart is empty" text="Add a product to check out."><Link to="/shopza" className="btn bg-brand text-white">Start shopping</Link></Empty>
  const saved = a => { setBook(b => (b.some(x => x.id === a.id) ? b.map(x => (x.id === a.id ? a : x)) : [...b, a])); setAt(a.id); setForm(null); keep('shop_address_id', a.id) }
  const remove = async a => { if (!window.confirm(`Delete the address of ${a.full_name}?`)) return; try { await api(`/api/addresses/${a.id}`, { method: 'DELETE', auth: true }); const left = book.filter(x => x.id !== a.id); setBook(left); if (at === a.id) setAt(left[0]?.id ?? null) } catch (e) { if (!out(e)) setErr('The address was not deleted. Try again.') } }
  const place = async () => {
    setErr('')
    if (!address) return setErr('Add a delivery address first.')
    const bad = addressProblem(address)
    if (bad) { setForm(address); return setErr(`Check the address. ${bad}`) }
    setBusy(true)
    let order
    try {
      const { id, label, is_default, ...where } = address
      order = await api('/api/shopza/orders', { method: 'POST', auth: true, body: { items: lines.map(p => ({ product_id: p.id, quantity: p.qty })), address: where, payment_method: pay, coupon: bill.coupon, option: bill.option, total: bill.total, use_wallet: bill.wallet_used > 0, wallet_used: bill.wallet_used || 0 } })
    } catch (e) { if (out(e)) setErr('Your sign-in has ended. Sign in again. Your cart is safe.'); else setErr(e.status ? e.message : 'We cannot reach the store. Look in your orders before you try again.'); if (e.status === 409) { loadProducts(true); again() } return setBusy(false) }
    done.current = true // the order exists now, so the cart is finished even when the payment window is closed
    change({ cart: {} }); keepTab(OFFER, null)
    let note = ''
    if (order.pay) { try { await payOrder(order) } catch (e) { note = e.message } }
    navigate(`/shopza/order/${order.id}`, { replace: true, state: { placed: true, note } })
  }
  const shown = all ? book : book?.filter(a => a.id === at), ready = signedIn && address && !form && bill && !bill.delivery_error && !bill.min_order && !billErr
  const due = bill ? bill.to_pay ?? bill.total : 0
  const label = pay === 'online' ? `Pay ${bill ? rupees(due) : ''}` : 'Place order'
  return <div className="pt-5"><Link to="/shopza" className={`mb-3 inline-flex items-center gap-1.5 rounded font-semibold text-brand hover:underline ${ring}`}><ArrowLeft size={18} />Continue shopping</Link><h1 className="mb-5 text-3xl font-extrabold text-navy">Checkout</h1>
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_25rem]"><div className="space-y-4">
      <Step n={1} title="Account" done={signedIn}>{signedIn ? <p className="text-slate-600">{me?.name ? <><b className="text-navy">{me.name}</b>, {me.email}</> : 'Signed in'}</p> : <Account onDone={() => { setErr(''); setSignedIn(true) }} />}</Step>
      <Step n={2} title="Delivery address" done={Boolean(address) && !form} action={book?.length > 1 && !form && <button type="button" onClick={() => setAll(!all)} className={`flex items-center gap-1 rounded font-bold text-brand hover:underline ${ring}`}>{all ? 'Show less' : 'Change'}<ChevronDown size={18} className={all ? 'rotate-180' : ''} /></button>}>
        {!signedIn ? <p className="text-slate-500">Sign in first. Then you can pick or add an address.</p> : !book || !me ? <div className="skeleton h-24 rounded-xl" /> : form || !book.length ? <AddressForm value={form || { ...NO_ADDRESS, country: to, full_name: me?.name || '', phone: me?.phone || '' }} key={form?.id || 'new'} onSaved={saved} onCancel={book.length ? () => setForm(null) : null} />
          : <div className="space-y-3">{shown.map(a => <div key={a.id}><Choice name="address" on={a.id === at} pick={() => { setAt(a.id); keep('shop_address_id', a.id); setAll(false) }} title={`${a.label}, ${a.full_name}`} text={<>{addressText(a)}<span className="block">{a.phone}</span></>} /><div className="mt-1 flex gap-4 pl-4 text-sm font-semibold"><button type="button" onClick={() => setForm(a)} className={`flex items-center gap-1 rounded py-1 text-brand hover:underline ${ring}`}><Pencil size={14} />Edit</button><button type="button" onClick={() => remove(a)} className={`flex items-center gap-1 rounded py-1 text-slate-600 hover:text-red-700 ${ring}`}><Trash2 size={14} />Delete</button></div></div>)}<button type="button" onClick={() => setForm({ ...NO_ADDRESS, full_name: me?.name || '', phone: me?.phone || '' })} className={`flex items-center gap-2 rounded font-bold text-brand hover:underline ${ring}`}><Plus size={18} />Add a new address</button></div>}</Step>
      <Step n={3} title="Delivery" done={Boolean(bill?.option) && Boolean(address)}>{bill?.delivery_error ? <Wrong>{bill.delivery_error}</Wrong> : bill ? <div className={`space-y-3 ${billBusy ? 'opacity-60' : ''}`}>{bill.options.map(o => <Choice key={o.id} name="delivery" icon={Truck} on={o.id === (bill.options.some(x => x.id === option) ? option : bill.option)} pick={() => setOption(o.id)} title={o.name} text={`Arrives in ${o.transit.toLowerCase()} after dispatch`} right={o.price ? rupees(o.price) : 'Free'} />)}{country !== 'India' && <p className="text-sm text-slate-500">Parcel weight {bill.weight_kg} kg with packing. Customs in {country} can add duty.</p>}</div> : !billErr && <div className="skeleton h-20 rounded-xl" />}</Step>
      <Step n={4} title="Payment" done={false}>{bill ? <div className={`space-y-3 ${billBusy ? 'opacity-60' : ''}`}>{signedIn && bill.wallet_on && <label className={`flex items-start gap-3 rounded-xl border p-4 ${bill.wallet ? 'cursor-pointer' : 'opacity-70'} ${bill.wallet_used ? 'border-brand bg-blue-50' : 'border-slate-300'}`}><input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-blue-600" disabled={!bill.wallet} checked={useWallet && bill.wallet > 0} onChange={e => setUseWallet(e.target.checked)} /><Wallet size={22} className="mt-0.5 shrink-0 text-brand" /><span className="min-w-0 flex-1"><b className="block text-navy">Use my wallet</b><span className="text-slate-600">{!bill.wallet ? 'Your wallet is empty.' : !bill.wallet_used ? `You have ${rupees(bill.wallet)}.` : bill.to_pay ? `It pays ${rupees(bill.wallet_used)}. Choose how to pay the other ${rupees(bill.to_pay)}.` : `It pays the whole order. ${rupees(bill.wallet - bill.wallet_used)} stays in your wallet.`}</span></span>{bill.wallet_used > 0 && <b className="shrink-0 tabular-nums text-green-700">−{rupees(bill.wallet_used)}</b>}</label>}{bill.methods.filter(m => m !== 'wallet').map(m => <Choice key={m} name="pay" icon={METHODS[m][2]} on={pay === m} pick={() => setPay(m)} title={METHODS[m][0]} text={METHODS[m][1]} />)}</div> : !billErr && <div className="skeleton h-20 rounded-xl" />}</Step></div>
      <aside aria-label="Order summary" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-40 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto"><h2 className="text-xl font-extrabold text-navy">Your order</h2><ul className="!mt-1 divide-y divide-slate-200">{lines.map(p => <Line key={p.id} p={p} />)}</ul>{bill && <FreeBar goods={bill.goods - bill.discount} to={country} />}
        {bill?.coupon ? <div className="flex items-center gap-3 rounded-xl border border-green-300 bg-green-50 p-3 text-green-900"><Tag size={20} /><span className="flex-1 font-semibold">{bill.coupon} saves {rupees(bill.discount)}</span><button type="button" onClick={() => { keepTab(OFFER, null); setCoupon(''); setTyped('') }} className={`rounded font-bold underline ${ring}`}>Remove</button></div>
          : <form onSubmit={e => { e.preventDefault(); setCoupon(typed.trim()); again() }}><div className="flex gap-2"><input aria-label="Coupon code" placeholder="Coupon code" maxLength={40} value={typed} onChange={e => setTyped(e.target.value.toUpperCase())} className="input !py-2.5" /><button type="submit" disabled={!typed.trim()} className="btn shrink-0 border border-brand !px-5 !py-2.5 text-brand disabled:opacity-50">Apply</button></div>{coupon && !billBusy && bill?.coupon_error && <p role="alert" className="mt-2 text-sm font-semibold text-red-800">{bill.coupon_error}</p>}</form>}
        {bill ? <Bill x={bill} busy={billBusy} /> : !billErr && <div className="skeleton h-28 rounded-xl" />}<Wrong>{billErr || err || (bill?.min_order ? `The smallest order is ${rupees(bill.min_order)}. Add more products.` : '')}</Wrong>{billErr && <button type="button" className="btn w-full border border-slate-300 text-navy" onClick={again}>Try again</button>}
        <button type="button" disabled={!ready || busy || billBusy} onClick={place} className="btn hidden w-full bg-brand !py-3.5 text-white disabled:opacity-50 md:flex">{busy ? 'Please wait' : label}</button></aside></div>
    <div className="fixed inset-x-0 bottom-0 z-50 flex items-center gap-4 border-t border-slate-200 bg-white p-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] md:hidden"><span className="leading-tight"><span className="block text-xs text-slate-500">To pay</span><b className="text-xl tabular-nums text-navy">{bill ? rupees(due) : ''}</b></span><button type="button" disabled={!ready || busy || billBusy} onClick={place} className="btn flex-1 bg-brand !py-3.5 text-white disabled:opacity-50">{busy ? 'Please wait' : label}</button></div></div>
}

/* ---------- orders ---------- */
const STEPS = [['placed', 'Order placed'], ['confirmed', 'Confirmed'], ['packed', 'Packed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']]
const STATUS = { ...Object.fromEntries(STEPS), awaiting_payment: 'Waiting for payment', cancelled: 'Cancelled' }
const when = s => new Date(s).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const Badge = ({ s }) => <span className={`whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold ${s === 'delivered' ? 'bg-green-100 text-green-900' : s === 'cancelled' ? 'bg-red-100 text-red-900' : s === 'awaiting_payment' ? 'bg-amber-100 text-amber-900' : 'bg-blue-50 text-brand'}`}>{STATUS[s] || s}</span>
const restText = o => ({ cod: 'in cash on delivery', online: 'online' }[o.payment_method] || 'after we send a payment request')
const paidText = o => o.wallet_returned ? `${rupees(o.wallet_paid)} went back to your wallet` : o.wallet_paid && o.payment_method === 'wallet' ? 'Paid from your wallet' : o.wallet_paid ? `${rupees(o.wallet_paid)} paid from your wallet, ${rupees(o.total - o.wallet_paid)} ${o.payment_status === 'paid' ? 'paid' : 'to pay'} ${restText(o)}` : o.status === 'cancelled' && o.payment_status === 'pending' ? 'Not charged' : o.payment_status === 'paid' ? 'Paid online' : o.payment_status === 'refunded' ? 'Refunded' : { cod: 'Cash on delivery', online: 'Not paid yet' }[o.payment_method] || 'We will send a payment request'
function Steps({ o }) {
  const at = STEPS.findIndex(s => s[0] === o.status), time = k => o.events.findLast(e => e.status === k)?.at
  return <ol className="space-y-0">{STEPS.map(([k, t], i) => <li key={k} aria-current={i === at ? 'step' : undefined} className="relative flex gap-4 pb-6 last:pb-0">{i < STEPS.length - 1 && <span className={`absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5 ${i < at ? 'bg-green-600' : 'bg-slate-200'}`} />}<span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${i <= at ? 'bg-green-600 text-white' : 'border-2 border-slate-300 bg-white'}`}>{i <= at && <Check size={16} strokeWidth={3} />}</span><span><b className={i <= at ? 'text-navy' : 'font-semibold text-slate-500'}>{t}</b>{i <= at && time(k) && <span className="block text-sm text-slate-500">{when(time(k))}</span>}</span></li>)}</ol>
}
function Order({ id }) {
  const [o, setO] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), navigate = useNavigate(), { state: from } = useLocation()
  const path = `/api/shopza/orders/${id}`
  useTitle(`Order #${id}`)
  useEffect(() => {
    if (!isLoggedIn()) return
    const load = () => { if (!document.hidden) api(path, { auth: true }).then(x => { setO(x); setErr('') }).catch(e => setErr(e.status ? e.message : 'We cannot reach the store right now.')) }
    load()
    const t = setInterval(load, 30000)
    document.addEventListener('visibilitychange', load)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', load) }
  }, [id])
  if (!isLoggedIn()) return <Navigate to={`/signin?next=/shopza/order/${id}`} replace />
  if (!o) return <div className="pt-6">{err ? <Empty icon={Gift} title="We cannot show this order" text={err}><Link to="/shopza/orders" className="btn bg-brand text-white">See my orders</Link></Empty> : <div className="skeleton h-96 rounded-2xl" />}</div>
  const act = async f => { setBusy(true); setErr(''); try { const x = await f(); if (x) setO(x) } catch (e) { setErr(e.message) } setBusy(false) }
  const again = () => { const cart = { ...state.cart }; o.items.forEach(i => { if (state.products?.some(p => p.id === i.product_id)) cart[i.product_id] = Math.min(100, (cart[i.product_id] || 0) + i.quantity) }); change({ cart, open: true }); navigate('/shopza') }
  const waiting = o.status === 'awaiting_payment', isNew = from?.placed && !waiting && o.status === 'placed'
  const head = waiting ? [IndianRupee, 'bg-amber-500', 'Payment is not complete', from?.note || 'The order waits for you. We start when the payment arrives.'] : o.status === 'cancelled' ? [X, 'bg-red-600', 'Order cancelled', [o.wallet_returned && `${rupees(o.wallet_paid)} is back in your wallet.`, o.payment_status === 'paid' ? 'We will send the money back to the way you paid.' : !o.wallet_returned && 'You have not been charged.'].filter(Boolean).join(' ')] : o.status === 'delivered' ? [PackageCheck, 'bg-green-600', 'Delivered', 'Thank you for shopping with us.'] : [Check, 'bg-green-600', isNew ? 'Order placed' : STATUS[o.status], isNew ? 'Thank you. You can follow the order on this page.' : o.shipping_method && `Delivery by ${o.shipping_method.toLowerCase().startsWith('standard') ? o.shipping_method.toLowerCase() : o.shipping_method}`]
  const Icon = head[0]
  return <div className="mx-auto max-w-5xl space-y-5 pt-6"><div className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-200 bg-white p-6"><span className={`${isNew ? 'pop-in' : ''} grid h-16 w-16 shrink-0 place-items-center rounded-full text-white ${head[1]}`}><Icon size={34} strokeWidth={3} /></span><div className="mr-auto"><h1 className="text-2xl font-extrabold text-navy sm:text-3xl">{head[2]}</h1><p className="text-slate-600">{head[3]}</p><p className="mt-1 text-sm text-slate-500">Order #{o.id}, {when(o.created_at)}</p></div>
      <div className="flex flex-wrap gap-3">{waiting && <button type="button" disabled={busy} className="btn bg-brand text-white disabled:opacity-60" onClick={() => act(async () => payOrder(await api(`${path}/pay`, { method: 'POST', auth: true })))}>Pay {rupees(o.total - o.wallet_paid)}</button>}<button type="button" onClick={again} className="btn border border-slate-300 text-navy"><RotateCcw size={18} />Order again</button></div></div><Wrong>{err}</Wrong>
    <div className="grid items-start gap-5 lg:grid-cols-2"><div className="space-y-5">{!waiting && o.status !== 'cancelled' && <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="mb-5 text-xl font-extrabold text-navy">Order status</h2><Steps o={o} /></section>}
        <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="mb-2 text-xl font-extrabold text-navy">Delivery</h2>{o.address ? <><b className="text-navy">{o.address.full_name}</b><p className="text-slate-600">{addressText(o.address)}</p><p className="text-slate-600">{o.address.phone}</p></> : <p className="text-slate-600">{o.delivery_country || 'We will ask you for the address.'}</p>}{o.shipping_method && <p className="mt-2 text-slate-600">{o.shipping_method}</p>}</section></div>
      <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-extrabold text-navy">Products</h2><ul className="mb-4 divide-y divide-slate-200">{o.items.map(i => { const p = state.products?.find(x => x.id === i.product_id); return <li key={i.product_id} className="flex items-center gap-3 py-3"><Pic src={p?.image} className="h-14 w-14 shrink-0 rounded-lg" /><span className="min-w-0 flex-1 font-semibold text-navy">{i.product_name}<span className="block text-sm font-normal text-slate-500">{i.quantity} x {rupees(i.unit_price)}</span></span><b className="tabular-nums text-navy">{rupees(i.unit_price * i.quantity)}</b></li> })}</ul>{o.goods ? <Bill x={o} /> : <p className="flex justify-between text-lg font-extrabold text-navy"><span>Product total</span><span>{rupees(o.total)}</span></p>}<p className="mt-4 rounded-lg bg-slate-50 p-3 font-semibold text-navy">{paidText(o)}</p>
        {['placed', 'awaiting_payment'].includes(o.status) && <button type="button" disabled={busy} onClick={() => { if (window.confirm(`Cancel order #${o.id}?`)) act(() => api(`${path}/cancel`, { method: 'POST', auth: true })) }} className={`mt-4 rounded font-bold text-red-700 hover:underline ${ring}`}>Cancel this order</button>}</section></div></div>
}
function Orders() {
  const [list, setList] = useState(null), [err, setErr] = useState('')
  useTitle('My orders')
  const load = () => { setErr(''); api('/api/shopza/orders', { auth: true }).then(setList).catch(e => setErr(e.status ? e.message : 'We cannot reach the store right now.')) }
  useEffect(() => { if (isLoggedIn()) load() }, [])
  if (!isLoggedIn()) return <Navigate to="/signin?next=/shopza/orders" replace />
  return <div className="mx-auto max-w-4xl pt-5"><h1 className="mb-4 text-2xl font-extrabold text-navy">My orders</h1>{err ? <div className="space-y-3"><Wrong>{err}</Wrong><button type="button" className="btn bg-brand text-white" onClick={load}>Try again</button></div> : !list ? <div className="space-y-3">{[0, 1, 2].map(i => <div key={i} className="skeleton h-28 rounded-2xl" />)}</div> : !list.length ? <Empty icon={PackageCheck} title="No orders yet" text="Your orders will show here."><Link to="/shopza" className="btn bg-brand text-white">Start shopping</Link></Empty>
    : <ul className="space-y-3">{list.map(o => <li key={o.id}><Link to={`/shopza/order/${o.id}`} className={`flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-lg ${ring}`}><span className="flex -space-x-5">{o.items.slice(0, 3).map(i => <Pic key={i.product_id} src={state.products?.find(x => x.id === i.product_id)?.image} className="h-14 w-14 rounded-lg border-2 border-white" />)}</span><span className="min-w-0 flex-1"><b className="text-navy">Order #{o.id}</b><span className="block truncate text-slate-600">{o.items.map(i => i.product_name).join(', ')}</span><span className="block text-sm text-slate-500">{when(o.created_at)}, {paidText(o).toLowerCase()}</span></span><span className="space-y-2 text-right"><Badge s={o.status} /><b className="block tabular-nums text-navy">{rupees(o.total)}</b></span><ChevronRight className="hidden shrink-0 text-slate-400 sm:block" /></Link></li>)}</ul>}</div>
}

/* ---------- pages ---------- */
export default function Shop() {
  const { pathname } = useLocation()
  useEffect(() => { loadProducts(); const f = () => { if (!document.hidden) loadProducts() }; document.addEventListener('visibilitychange', f); return () => { document.removeEventListener('visibilitychange', f); change({ open: false }) } }, [])
  const [, part, id] = pathname.split('/').filter(Boolean)
  const View = { c: Category, p: Product, search: Results, categories: Categories, saved: Saved, orders: Orders, order: Order, checkout: Checkout }[part]
  return <div className="bg-slate-50"><Header /><main className="mx-auto min-h-[70vh] max-w-7xl px-4 pb-28 md:pb-16">{!part ? <Front /> : View && (id || !['c', 'p', 'order'].includes(part)) ? <View key={part === 'c' ? 'c' : pathname} id={id} /> : <Navigate to="/shopza" replace />}</main><CartPanel />{part !== 'checkout' && <BottomBar />}</div>
}
