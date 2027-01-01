/* Screens that control what the public website shows. */
import React, { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Barcode as BarIcon, Download, Eye, EyeOff, Hash, Mail, MapPin, Pencil, Phone, Play, Plus, Printer, RefreshCw, Save, Trash2 } from 'lucide-react'
import { adminApi, Button, Check, Field, IconButton, input, matches, Modal, PageTitle, Panel, Pill, SearchBox, State, Table, Td, useAct, useLoad, usePanel } from './ui.jsx'
import { RowForm, useRows } from './rows.jsx'
import { ImageField } from './money.jsx'
import { COUNTRY_NAMES } from '../flags.jsx'
import { Stars } from '../components.jsx'
import { Slider } from '../homeParts.jsx'
import { BRANCHES, FAQS, PHONE, EMAIL } from '../data.js'

const Edit = ({ list, r, name, onEdit }) => <><IconButton icon={Pencil} label={`Edit ${name}`} onClick={() => onEdit(r)} /><IconButton icon={Trash2} tone="text-red-600" label={`Delete ${name}`} onClick={() => list.remove([r.id], name)} /></>
const Moves = ({ list, r, i, name }) => <><IconButton icon={ArrowUp} tone="text-slate-600 disabled:text-slate-300" disabled={!i || list.busy} label={`Move ${name} up`} onClick={() => list.move(r, true)} /><IconButton icon={ArrowDown} tone="text-slate-600 disabled:text-slate-300" disabled={i === list.items.length - 1 || list.busy} label={`Move ${name} down`} onClick={() => list.move(r, false)} /></>
const Shown = ({ list, r, name }) => <IconButton icon={r.active ? Eye : EyeOff} tone="text-slate-600" label={`${r.active ? 'Hide' : 'Show'} ${name}`} onClick={() => list.toggle(r, 'Shown on the website', 'Hidden from the website')} />
const Centre = p => <div className="mx-auto max-w-6xl space-y-7 pt-4" {...p} />
const Empty = ({ children }) => <p className="py-10 text-center text-lg text-slate-600">{children}</p>
const Counted = ({ list, word }) => <p className="text-lg text-slate-600">{list.total} {word}, {list.active} shown. Use the arrows to change the order.</p>

/* ---------- videos ---------- */
export function SocialVideos() {
  const list = useRows('video', {}, 500)
  const [form, setForm] = useState(null)
  return <><Panel><PageTitle title="Social Videos" sub="Manage video content for the social section"><Button icon={Plus} onClick={() => setForm({ title: '', description: '', url: '', image: '', active: true })}>Add Video</Button></PageTitle></Panel><Panel className="flex"><SearchBox value={list.q} onChange={list.setQ} placeholder="Search videos by title or description..." /></Panel>
    {!list.ready ? <State err={list.err} reload={list.reload} /> : !list.items.length ? <Panel><Empty>{list.total ? 'No videos match.' : 'No videos yet. Videos you add show on the Videos page of your website.'}</Empty></Panel> : <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{list.items.map((v, i) => <div key={v.id} className={`overflow-hidden rounded-xl border border-slate-200 bg-white ${v.active ? '' : 'opacity-70'}`}><div className="relative grid h-56 place-items-center bg-slate-200 text-slate-500">{v.image ? <img src={v.image} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <Play size={44} />}<button type="button" aria-label={`${v.active ? 'Hide' : 'Show'} ${v.title}`} onClick={() => list.toggle(v, 'Video shown', 'Video hidden')} className={`absolute right-3 top-3 rounded p-2 ${v.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{v.active ? <Eye size={20} /> : <EyeOff size={20} />}</button></div><div className="p-5"><h2 className="text-xl font-semibold text-slate-900">{v.title}</h2><p className="mt-1">{v.description}</p>{v.url && <a href={v.url} target="_blank" rel="noreferrer" className="mt-2 block truncate text-blue-700 hover:underline">{v.url}</a>}<div className="mt-3 flex justify-end"><Moves list={list} r={v} i={i} name={v.title} /><Edit list={list} r={v} name={v.title} onEdit={setForm} /></div></div></div>)}</div>}
    {form && <RowForm title={form.id ? 'Edit video' : 'Add video'} saveLabel="Save video" activeLabel="Show on the website" row={form} busy={list.busy} onClose={() => setForm(null)} onSave={r => list.save(r, 'Video saved')} fields={[{ k: 'title', label: 'Title', required: true, wide: true }, { k: 'url', label: 'Video link', required: true, wide: true, placeholder: 'https://www.youtube.com/watch?v=...', hint: 'YouTube, Instagram or Facebook link.' }, { k: 'description', label: 'Description', type: 'area' }, { k: 'image', type: 'image' }]} />}</>
}

/* ---------- reviews and testimonials ---------- */
const DOTS = ['bg-indigo-500', 'bg-teal-500', 'bg-violet-500', 'bg-sky-500', 'bg-amber-500', 'bg-rose-500']
export function GoogleReviews() {
  const list = useRows('review', {}, 500)
  const [form, setForm] = useState(null)
  if (!list.ready) return <State err={list.err} reload={list.reload} />
  return <Centre><div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold text-slate-900">Manage Google Reviews</h1><Button icon={Plus} onClick={() => setForm({ name: '', rating: 5, text: '', active: true })}>Add Review</Button></div>
    {!list.items.length ? <Panel><Empty>No reviews yet. Copy a real review from your Google page, and it shows on your home page.</Empty></Panel> : <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{list.items.map((r, i) => <div key={r.id} className={`flex flex-col rounded-lg border border-slate-200 bg-white p-6 shadow ${r.active ? '' : 'opacity-60'}`}><div className="flex items-center gap-4"><span className={`grid h-14 w-14 place-items-center rounded-full text-2xl text-white ${DOTS[i % 6]}`}>{r.name[0].toUpperCase()}</span><div><div className="text-lg font-semibold text-slate-900">{r.name}</div><Stars n={r.rating} /></div></div><p className="mt-4 line-clamp-3 flex-1 text-lg">{r.text}</p><div className="mt-4 flex justify-end"><Shown list={list} r={r} name={r.name} /><Edit list={list} r={r} name={r.name} onEdit={setForm} /></div></div>)}</div>}
    {form && <RowForm title={form.id ? 'Edit review' : 'Add review'} saveLabel="Save review" activeLabel="Show on the website" row={form} busy={list.busy} onClose={() => setForm(null)} onSave={r => list.save({ ...r, rating: Number(r.rating) }, 'Review saved')} fields={[{ k: 'name', label: 'Customer name', required: true }, { k: 'rating', label: 'Stars', type: 'select', options: [5, 4, 3, 2, 1].map(n => [n, `${n} stars`]) }, { k: 'text', label: 'Review', type: 'area', required: true }]} />}</Centre>
}

const NEW_T = { name: '', position: '', company: '', text: '', photo: '', active: true }
export function TestimonialsAdmin() {
  const { toast } = usePanel()
  const list = useRows('testimonial', {}, 500)
  const [f, setF] = useState(NEW_T)
  const [form, setForm] = useState(null)
  if (!list.ready) return <State err={list.err} reload={list.reload} />
  const set = (k, v) => setF({ ...f, [k]: v })
  return <Centre><Panel><h1 className="mb-6 text-2xl font-bold text-slate-900">Add New Testimonial</h1><form className="grid gap-5 sm:grid-cols-2" onSubmit={async e => { e.preventDefault(); if (await list.save(f, 'Testimonial added')) setF(NEW_T) }}>
    <Field label="Name" required maxLength={120} value={f.name} onChange={e => set('name', e.target.value)} /><Field label="Position" maxLength={120} value={f.position} onChange={e => set('position', e.target.value)} /><Field wide label="Company" maxLength={120} value={f.company} onChange={e => set('company', e.target.value)} /><Field wide label="Testimonial Text"><textarea required rows={4} className={input} value={f.text} onChange={e => set('text', e.target.value)} /></Field><ImageField value={f.photo} onChange={v => set('photo', v)} toast={toast} /><div><Button type="submit" busy={list.busy}>Add Testimonial</Button></div></form></Panel>
    <div className="space-y-4">{list.items.map((r, i) => <Panel key={r.id} className={`flex flex-wrap items-center gap-5 ${r.active ? '' : 'opacity-60'}`}>{r.photo && <img src={r.photo} alt="" className="h-16 w-16 rounded-full object-cover" />}<div className="min-w-0 flex-1 basis-64"><div className="text-lg font-semibold text-slate-900">{r.name}</div><div className="text-slate-500">{[r.position, r.company].filter(Boolean).join(', ')}</div><p className="mt-2">{r.text}</p></div><div className="flex"><Moves list={list} r={r} i={i} name={r.name} /><Shown list={list} r={r} name={r.name} /><Edit list={list} r={r} name={r.name} onEdit={setForm} /></div></Panel>)}{!list.total && <Panel><Empty>No testimonials yet.</Empty></Panel>}</div>
    {form && <RowForm title="Edit testimonial" saveLabel="Save testimonial" activeLabel="Show on the website" row={form} busy={list.busy} onClose={() => setForm(null)} onSave={r => list.save(r, 'Testimonial saved')} fields={[{ k: 'name', label: 'Name', required: true }, { k: 'position', label: 'Position' }, { k: 'company', label: 'Company', wide: true }, { k: 'text', label: 'Testimonial Text', type: 'area', required: true }, { k: 'photo', type: 'image' }]} />}</Centre>
}

/* ---------- banners ---------- */
export function BannersAdmin() {
  const list = useRows('banner', {}, 500)
  const [form, setForm] = useState(null)
  if (!list.ready) return <State err={list.err} reload={list.reload} />
  const rows = [...list.items].sort((a, b) => a.order - b.order)
  return <Centre><div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-bold text-slate-900">Manage Home Banners</h1><Button icon={Plus} onClick={() => setForm({ title: '', image: '', link: '/offers', order: list.total + 1, active: true })}>Add Banner</Button></div>
    {!rows.length ? <Panel><Empty>No banners yet. Add a wide picture, and it shows on your home page.</Empty></Panel> : <div className="grid gap-7 md:grid-cols-2 xl:grid-cols-3">{rows.map(b => <div key={b.id} className={`flex flex-col rounded-lg border border-slate-200 bg-white p-5 shadow ${b.active ? '' : 'opacity-60'}`}><img src={b.image} alt={b.title} className="aspect-[7/3] w-full rounded-lg object-cover" /><h2 className="mt-3 text-xl font-semibold text-slate-900">{b.title}</h2>{b.link && <a href={b.link} target="_blank" rel="noreferrer" className="break-all text-lg text-blue-600 hover:underline">{b.link}</a>}<div className="mt-1 flex-1 text-slate-600">Order: {b.order}</div><div className="mt-2 flex justify-end"><Shown list={list} r={b} name={b.title} /><Edit list={list} r={b} name={b.title} onEdit={setForm} /></div></div>)}</div>}
    {form && <RowForm title={form.id ? 'Edit banner' : 'Add banner'} saveLabel="Save banner" activeLabel="Show on the home page" row={form} busy={list.busy} onClose={() => setForm(null)} onSave={r => list.save(r, 'Banner saved')} fields={[{ k: 'title', label: 'Title', required: true }, { k: 'order', label: 'Order', type: 'number', step: 1 }, { k: 'link', label: 'Opens this page', wide: true, placeholder: '/offers', hint: 'A page on this site like /offers, or a full https:// link.' }, { k: 'image', type: 'image' }]} />}</Centre>
}

/* ---------- hero slider ---------- */
const Switch = ({ label, hint, on, onChange }) => <div className="flex min-h-24 items-start justify-between gap-4 rounded-lg border border-slate-200 p-4"><div><div className="text-lg font-medium text-slate-900">{label}</div>{hint && <div className="text-slate-500">{hint}</div>}</div><button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-8 w-14 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${on ? 'bg-blue-600' : 'bg-slate-300'}`}><span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-all ${on ? 'left-7' : 'left-1'}`} /></button></div>
export function HeroSlider() {
  const list = useRows('slide', {}, 100)
  const set0 = useLoad('/api/admin/slider')
  const [f, setF] = useState(null)
  const [form, setForm] = useState(null)
  const [act, busy] = useAct()
  useEffect(() => { if (set0.data) setF(set0.data) }, [set0.data])
  if (!list.ready || !f) return <State err={list.err || set0.err} reload={() => { list.reload(); set0.reload() }} />
  const live = list.items.filter(s => s.active)
  const seconds = Number(f.seconds)
  return <Centre><PageTitle title="Hero Slider" sub="Banners shown one at a time at the top of the homepage: a logo on a colour, or your own full banner image."><Button icon={Plus} onClick={() => setForm({ title: '', style: 'image', image: '', color: '#07122e', link: '', active: true })}>Add Slide</Button></PageTitle>
    <Panel><h2 className="text-lg font-medium text-slate-900">Live preview</h2><div className="mx-auto mt-2 max-w-md rounded-2xl bg-slate-50 p-5">{live.length && f.show ? <Slider slides={live} settings={{ ...f, seconds: seconds >= 1 ? seconds : 3 }} /> : <Empty>{f.show ? 'No slides shown, so the home page uses its normal picture.' : 'The slider is off, so the home page uses its normal picture.'}</Empty>}</div></Panel>
    <Panel><h2 className="mb-5 text-2xl font-semibold text-slate-900">Slider settings</h2><form onSubmit={e => { e.preventDefault(); act(() => adminApi('/api/admin/slider', { method: 'PUT', body: { ...f, seconds } }), 'Slider settings saved') }}><div className="grid gap-4 md:grid-cols-2"><Switch label="Show slider on homepage" on={f.show} onChange={show => setF({ ...f, show })} /><Switch label="Auto-slide" hint="Off = customers slide manually with dots or swipe" on={f.auto} onChange={auto => setF({ ...f, auto })} /><Switch label="Show dots" on={f.dots} onChange={dots => setF({ ...f, dots })} /><div className="rounded-lg border border-slate-200 p-4"><Field label="Heading" maxLength={120} placeholder="Leave empty to hide" value={f.heading} onChange={e => setF({ ...f, heading: e.target.value })} /></div><div className="rounded-lg border border-slate-200 p-4"><Field label="Seconds per slide" type="number" min="1" max="60" step="0.5" required value={f.seconds} onChange={e => setF({ ...f, seconds: e.target.value })} /></div></div><div className="mt-5 flex justify-end"><Button type="submit" icon={Save} busy={busy}>Save settings</Button></div></form></Panel>
    <Panel className="space-y-4"><div><h2 className="text-2xl font-semibold text-slate-900">Slides</h2><Counted list={list} word="slides" /></div>{list.items.map((s, i) => { const name = s.title || `Slide ${i + 1}`; return <div key={s.id} className={`flex flex-wrap items-center gap-4 rounded-lg border p-4 ${s.active ? 'border-slate-200' : 'border-dashed border-slate-300 opacity-60'}`}><div className="grid h-32 w-56 place-items-center overflow-hidden rounded-xl border-2 border-slate-900" style={{ background: s.color }}><img src={s.image} alt="" className={s.style === 'logo' ? 'max-h-16 max-w-32 object-contain' : 'h-full w-full object-cover'} /></div><div className="flex-1"><div className="text-lg font-semibold text-slate-900">{i + 1}. {s.title} {!s.active && <span className="text-base font-normal">(hidden)</span>}</div><div className="text-slate-500">{s.style === 'logo' ? 'Logo on a colour' : 'Full banner image'}</div></div><div className="flex"><Moves list={list} r={s} i={i} name={name} /><Shown list={list} r={s} name={name} /><Edit list={list} r={s} name={name} onEdit={setForm} /></div></div> })}{!list.total && <Empty>No slides yet.</Empty>}</Panel>
    {form && <RowForm title={form.id ? 'Edit slide' : 'Add slide'} saveLabel="Save slide" activeLabel="Show this slide" row={form} busy={list.busy} onClose={() => setForm(null)} onSave={r => list.save(r, 'Slide saved')} fields={[{ k: 'title', label: 'Title', hint: 'Read aloud for blind visitors.' }, { k: 'style', label: 'Type', type: 'select', options: [['image', 'Full banner image'], ['logo', 'Logo on a colour']] }, { k: 'color', label: 'Background colour', type: 'color', style: { height: 48, padding: 6 } }, { k: 'link', label: 'Opens this page', placeholder: '/shipping_rate' }, { k: 'image', type: 'image', logo: 'style' }]} />}</Centre>
}

/* ---------- branches and numbers ---------- */
export function BranchesAdmin() {
  const list = useRows('branch', {}, 200)
  const [form, setForm] = useState(null)
  if (!list.ready) return <State err={list.err} reload={list.reload} />
  return <Centre><PageTitle title="Branches" sub="Shown in the website footer, each with a Google Map."><Button icon={Plus} onClick={() => setForm({ name: '', address: '', phone: '', phone2: '', email: '', lat: '', lng: '', active: true })}>Add Branch</Button></PageTitle>
    <Panel className="space-y-4"><Counted list={list} word="branches" />{list.items.map((b, i) => <div key={b.id} className={`flex flex-wrap items-start gap-4 rounded-lg border border-slate-200 p-5 ${b.active ? '' : 'opacity-60'}`}><div className="min-w-0 flex-1 basis-72"><div className="flex items-center gap-2 text-xl font-semibold text-slate-900"><MapPin size={20} className="text-blue-600" />{i + 1}. {b.name}</div><p className="mt-2 text-lg">{b.address}</p><div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-lg">{[b.phone, b.phone2].filter(Boolean).map(p => <span key={p} className="flex items-center gap-2"><Phone size={18} />{p}</span>)}{b.email && <span className="flex items-center gap-2"><Mail size={18} />{b.email}</span>}{b.lat != null && b.lng != null && <span className="text-base text-slate-500">Pin: {b.lat}, {b.lng}</span>}</div></div><div className="flex"><Moves list={list} r={b} i={i} name={b.name} /><Shown list={list} r={b} name={b.name} /><Edit list={list} r={b} name={b.name} onEdit={setForm} /></div></div>)}
      {!list.total && <div className="space-y-4 py-8 text-center text-lg"><p>The website shows {BRANCHES.length} built-in branches now. Add them here to edit them.</p><Button busy={list.busy} onClick={() => list.load(BRANCHES.map(b => ({ name: b.name, address: b.address, phone: PHONE, email: EMAIL })), 'Branches added')}>Add these {BRANCHES.length} branches</Button></div>}</Panel>
    {form && <RowForm title={form.id ? 'Edit branch' : 'Add branch'} saveLabel="Save branch" activeLabel="Show on the website" row={form} busy={list.busy} onClose={() => setForm(null)} onSave={r => list.save(r, 'Branch saved')} fields={[{ k: 'name', label: 'Branch name', required: true, wide: true }, { k: 'address', label: 'Full address', type: 'area', required: true }, { k: 'phone', label: 'Phone' }, { k: 'phone2', label: 'Second phone' }, { k: 'email', label: 'Email', wide: true }, { k: 'lat', label: 'Map pin latitude', type: 'number', empty: null, min: -90, max: 90 }, { k: 'lng', label: 'Map pin longitude', type: 'number', empty: null, min: -180, max: 180, hint: 'Empty: the map finds the address.' }]} />}</Centre>
}

export function ContactNumbers({ go }) {
  const list = useRows('contact', {}, 200)
  const site = useLoad('/api/admin/site').data
  const [form, setForm] = useState(null)
  if (!list.ready || !site) return <State err={list.err} reload={list.reload} />
  return <div className="mx-auto max-w-5xl space-y-7 pt-4"><PageTitle title="Contact Numbers" sub="International numbers shown under the India number in the website footer and the mobile menu."><Button icon={Plus} onClick={() => setForm({ label: '', value: '', active: true })}>Add Number</Button></PageTitle>
    <Panel className="space-y-5"><div className="flex flex-wrap items-center gap-4 rounded-lg bg-slate-50 p-4 text-lg"><Phone size={20} className="text-slate-400" /><span className="flex-1"><b className="text-slate-900">India, {site.phone}</b> is always shown first.</span><Button small tone="outline" onClick={() => go('website')}>Change it</Button></div><p className="text-lg text-slate-600">{list.total} international numbers, {list.active} shown. Use the arrows to change the order.</p>
      {list.items.map((c, i) => <div key={c.id} className={`flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 p-4 ${c.active ? '' : 'opacity-60'}`}><div className="flex-1"><div className="text-lg font-semibold text-slate-900">{c.label}</div><div className="text-lg">{c.value}</div></div><div className="flex"><Moves list={list} r={c} i={i} name={c.label} /><Shown list={list} r={c} name={c.label} /><Edit list={list} r={c} name={c.label} onEdit={setForm} /></div></div>)}{!list.total && <Empty>No international numbers yet. Add one, e.g. USA.</Empty>}</Panel>
    {form && <RowForm title={form.id ? 'Edit number' : 'Add number'} saveLabel="Save number" activeLabel="Show on the website" row={form} busy={list.busy} onClose={() => setForm(null)} onSave={r => list.save(r, 'Number saved')} fields={[{ k: 'label', label: 'Country', required: true, options: COUNTRY_NAMES }, { k: 'value', label: 'Phone number', required: true, type: 'tel', placeholder: '+1 555 010 0000', pattern: '\\+?[0-9 \\(\\)\\-]{6,25}', title: 'Digits, spaces and +' }]} />}</div>
}

/* ---------- reserved tracking ---------- */
// Code 128 bar widths, values 0 to 106. Checked with a barcode reader.
const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ')
export function Barcode({ text }) {
  const codes = [104, ...[...text].map(c => c.charCodeAt(0) - 32)]
  const all = [...codes, codes.reduce((s, c, i) => s + c * (i || 1), 0) % 103, 106]
  let x = 10
  const bars = all.flatMap(c => [...C128[c]].map((w, i) => { const b = i % 2 ? null : <rect key={x} x={x} y="0" width={w} height="60" />; x += +w; return b }))
  return <svg viewBox={`0 0 ${x + 10} 78`} role="img" aria-label={`Barcode ${text}`} className="w-full max-w-md bg-white" shapeRendering="crispEdges"><rect width="100%" height="100%" fill="#fff" />{bars}<text x={(x + 10) / 2} y="75" textAnchor="middle" fontSize="13" fontFamily="monospace">{text}</text></svg>
}
const WAS = { reserved: 'green', used: 'blue', cancelled: 'red' }
export function ReservedTracking() {
  const { toast } = usePanel()
  const { data, err, reload } = useLoad('/api/admin/reserved-tracking')
  const [n, setN] = useState(20)
  const [q, setQ] = useState('')
  const [f, setF] = useState('')
  const [bar, setBar] = useState(null)
  const [act, busy] = useAct(reload)
  if (!data) return <State err={err} reload={reload} />
  const when = s => s ? new Date(s).toLocaleString('en-IN') : 'Not yet'
  const print = () => { document.body.classList.add('print-label'); window.print(); document.body.classList.remove('print-label') }
  return <Centre><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="flex items-center gap-2 text-3xl font-bold text-slate-900"><Hash className="text-blue-600" />Reserved Tracking IDs</h1><p className="text-lg text-slate-600">Bulk-generate GBC tracking IDs for vendors and monitor their usage.</p></div><Button tone="plain" icon={RefreshCw} onClick={reload}>Refresh</Button></div>
    <Panel><form className="flex flex-wrap items-end justify-between gap-4" onSubmit={e => { e.preventDefault(); act(async () => { const r = await adminApi('/api/admin/reserved-tracking', { method: 'POST', body: { count: Number(n) } }); toast(`${r.ids.length} IDs generated`) }) }}><div className="w-full max-w-sm"><Field label="Generate Tracking IDs (GBC*********)" type="number" min="1" max="1000" step="1" required value={n} onChange={e => setN(e.target.value)} hint="Enter how many IDs to generate (max 1000 per batch)." /></div><Button type="submit" icon={Download} busy={busy}>Generate IDs</Button></form></Panel>
    <Panel className="flex flex-wrap items-center gap-4"><div className="flex w-full max-w-lg"><SearchBox value={q} onChange={setQ} placeholder="Search by tracking ID..." /></div><div className="flex flex-wrap gap-2">{[['', 'All'], ['reserved', 'Reserved'], ['used', 'Used'], ['cancelled', 'Cancelled']].map(([k, t]) => <button key={t} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={`rounded-full border px-4 py-2 ${f === k ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-slate-50'}`}>{t}</button>)}</div></Panel>
    <Table head={['Tracking ID', 'Status', 'Booking', 'Used at', 'Created at', 'Actions']} rows={data.filter(r => (!f || r.status === f) && matches(q, r.awb))} empty={data.length ? 'No IDs match.' : 'No IDs yet. Generate some above. To use one, edit a booking and enter the ID.'} render={r => <tr key={r.id}><Td className="font-semibold text-slate-900">{r.awb}</Td><Td><Pill tone={WAS[r.status]}>{r.status.toUpperCase()}</Pill></Td><Td>{r.booking_id ? `#${r.booking_id} ${r.receiver}` : 'None'}</Td><Td>{when(r.used_at)}</Td><Td>{when(r.created_at)}</Td><Td><div className="flex gap-2"><Button small tone="plain" icon={BarIcon} onClick={() => setBar(r.awb)}>Barcode</Button>{r.status !== 'used' && <Button small tone="plain" busy={busy} onClick={() => act(() => adminApi(`/api/admin/reserved-tracking/${r.id}`, { method: 'PATCH', body: { cancelled: r.status === 'reserved' } }), 'Updated')}>{r.status === 'reserved' ? 'Cancel' : 'Restore'}</Button>}</div></Td></tr>} />
    {bar && <Modal title={bar} onClose={() => setBar(null)}><div id="label" className="grid place-items-center"><Barcode text={bar} /></div><div className="mt-6 flex gap-3"><Button icon={Printer} onClick={print}>Print</Button><Button tone="plain" onClick={() => setBar(null)}>Close</Button></div></Modal>}</Centre>
}

/* ---------- website name, texts, questions, numbers ---------- */
const PARTS = [
  ['Company', [['name', 'Company name', { required: true, maxLength: 60, hint: 'Changes the name everywhere: header, pages, articles, WhatsApp messages and page titles.' }], ['legal_name', 'Registered company name', { hint: 'Shown in the footer and terms. Empty uses the company name.' }], ['logo', 'Logo', 'image']]],
  ['Contact', [['phone', 'India phone number', { required: true }], ['whatsapp', 'WhatsApp number', { required: true, pattern: '[0-9]{10,15}', hint: 'Digits only, with 91 first.' }], ['email', 'Email', { type: 'email', required: true }], ['shop_address', 'Shopza delivery address', 'area'], ['instagram', 'Instagram link', {}], ['facebook', 'Facebook link', {}]]],
  ['Top of the website', [['strip_on', 'Show the yellow strip', 'check'], ['strip', 'Yellow strip text', { wide: true }], ['topline', 'Blue line text', { wide: true }]]],
  ['Home page heading', [['hero_title', 'Heading', { required: true }], ['hero_accent', 'Yellow part of the heading', {}], ['hero_badge', 'Small label', {}], ['hero_button', 'Button text', { required: true }], ['hero_text', 'Text under the heading', { wide: true }], ['hero_points', 'Points with a green tick', 'area', 'One point on each line.'], ['hero_image', 'Picture, used when the Hero Slider has no slides', 'image']]],
  ['About section and footer', [['about_title', 'About heading', { wide: true }], ['about_text', 'About text', 'area', 'Leave an empty line between paragraphs.'], ['about_image', 'About picture', 'image'], ['footer_text', 'Footer text', { wide: true }]]],
]
export function Website() {
  const { toast } = usePanel()
  const { data, err, reload } = useLoad('/api/admin/site')
  const [f, setF] = useState(null)
  const [act, busy] = useAct(reload)
  useEffect(() => { if (data) setF(data) }, [data])
  if (!f) return <State err={err} reload={reload} />
  const set = (k, v) => setF(o => ({ ...o, [k]: v }))
  return <Centre><PageTitle title="Website" sub="The name, contact details and texts customers see. Changes go live when you save."><Button tone="outline" icon={Eye} onClick={() => window.open('/', '_blank')}>Open website</Button></PageTitle>
    {PARTS.map(([t, fields]) => <Panel key={t}><h2 className="mb-5 text-2xl font-semibold text-slate-900">{t}</h2><form className="grid gap-5 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); act(() => adminApi('/api/admin/site', { method: 'PUT', body: Object.fromEntries(fields.map(x => [x[0], f[x[0]]])) }), `${t} saved`) }}>
      {fields.map(([k, label, p, hint]) => p === 'image' ? <div key={k} className="sm:col-span-2"><div className="mb-1.5 font-medium text-slate-900">{label}</div><ImageField logo={k === 'logo'} value={f[k]} onChange={v => set(k, v)} toast={toast} /></div> : p === 'check' ? <div key={k} className="sm:col-span-2"><Check label={label} checked={f[k]} onChange={v => set(k, v)} /></div> : p === 'area' ? <Field key={k} wide label={label} hint={hint}><textarea rows={4} className={input} value={f[k]} onChange={e => set(k, e.target.value)} /></Field> : <Field key={k} label={label} value={f[k]} onChange={e => set(k, e.target.value)} {...p} />)}
      <div className="sm:col-span-2"><Button type="submit" icon={Save} busy={busy}>Save</Button></div></form></Panel>)}
    <List kind="stat" title="Numbers on the home page" sub="For example 7 branches. Use only numbers you can prove." blank={{ value: '', label: '', note: '' }} show={r => [r.value, r.label]} fields={[{ k: 'value', label: 'Number', required: true, placeholder: '7' }, { k: 'label', label: 'Label', required: true, placeholder: 'Branches' }, { k: 'note', label: 'Small text', wide: true }]} empty="The website shows your branches, carriers and countries now." />
    <List kind="faq" title="Questions and answers" sub="Shown on the home page." blank={{ question: '', answer: '' }} show={r => [r.question, r.answer]} fields={[{ k: 'question', label: 'Question', required: true, wide: true }, { k: 'answer', label: 'Answer', type: 'area', required: true }]} empty={`The website shows ${FAQS.length} built-in questions now.`} start={FAQS.map(([question, answer]) => ({ question, answer }))} /></Centre>
}
function List({ kind, title, sub, blank, show, fields, empty, start }) {
  const list = useRows(kind, {}, 200)
  const [form, setForm] = useState(null)
  return <Panel className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-2xl font-semibold text-slate-900">{title}</h2><p className="text-slate-600">{sub}</p></div><Button icon={Plus} onClick={() => setForm({ ...blank, active: true })}>Add</Button></div>
    {list.items.map((r, i) => { const [a, b] = show(r); return <div key={r.id} className={`flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 p-4 ${r.active ? '' : 'opacity-60'}`}><div className="min-w-0 flex-1 basis-64"><b className="text-slate-900">{a}</b><p className="line-clamp-2">{b}</p></div><div className="flex"><Moves list={list} r={r} i={i} name={a} /><Shown list={list} r={r} name={a} /><Edit list={list} r={r} name={a} onEdit={setForm} /></div></div> })}
    {list.ready && !list.total && <div className="space-y-4 py-4 text-center text-lg"><p>{empty}</p>{start && <Button tone="outline" busy={list.busy} onClick={() => list.load(start, 'Added. You can edit them now.')}>Add these {start.length} to edit them</Button>}</div>}
    {form && <RowForm title={form.id ? 'Edit' : 'Add'} activeLabel="Show on the website" row={form} busy={list.busy} onClose={() => setForm(null)} onSave={r => list.save(r)} fields={fields} />}</Panel>
}
