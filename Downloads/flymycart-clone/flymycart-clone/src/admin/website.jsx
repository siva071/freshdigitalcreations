/* Website: company details, colours, home page sections, menus and page texts. */
import React, { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, Plus, RotateCcw, Save } from 'lucide-react'
import { adminApi, Button, Check, Field, IconButton, input, PageTitle, Panel, State, useAct, useLoad, usePanel } from './ui.jsx'
import { Centre, Edit, Moves, Shown } from './content.jsx'
import { RowForm, useRows } from './rows.jsx'
import { ImageField } from './money.jsx'
import { Icon, tint } from '../icons.jsx'
import { CONTENT, FAQS, HOME, HOME_SECTIONS, loadSite, page, PAGE_LIST } from '../data.js'

const COMPANY = [
  ['Company', [['name', 'Company name', { required: true, maxLength: 60, hint: 'Changes the name everywhere: header, pages, articles, WhatsApp messages and page titles.' }], ['legal_name', 'Registered company name', { hint: 'Shown in the footer and terms. Empty uses the company name.' }], ['logo', 'Logo', 'image']]],
  ['Contact', [['phone', 'India phone number', { required: true }], ['whatsapp', 'WhatsApp number', { required: true, pattern: '[0-9]{10,15}', hint: 'Digits only, with 91 first.' }], ['email', 'Email', { type: 'email', required: true }], ['shop_address', 'Shopza delivery address', 'area'], ['instagram', 'Instagram link', {}], ['facebook', 'Facebook link', {}]]],
  ['Top and bottom of every page', [['strip_on', 'Show the yellow strip', 'check'], ['strip', 'Yellow strip text', { wide: true }], ['topline', 'Dark line at the top', 'area', 'One text on each line.'], ['footer_text', 'Footer text', { wide: true }]]],
]
const HEADING = [['Heading', [['hero_title', 'Heading', { required: true }], ['hero_accent', 'Coloured part of the heading', {}], ['hero_badge', 'Small label', {}], ['hero_button', 'Button text', { required: true }], ['hero_text', 'Text under the heading', { wide: true }], ['hero_points', 'Points with a green tick', 'area', 'One point on each line.'], ['hero_image', 'Background picture. The Hero Slider replaces it when it has slides.', 'image']]]]
const ABOUT = [['About section', [['about_title', 'Heading', { wide: true }], ['about_text', 'Text', 'area', 'Leave an empty line between paragraphs.'], ['about_image', 'Picture', 'image']]]]

function SiteForms({ parts }) {
  const { toast } = usePanel()
  const { data, err, reload } = useLoad('/api/admin/site')
  const [f, setF] = useState(null)
  const [act, busy] = useAct(reload)
  useEffect(() => { if (data) setF(data) }, [data])
  if (!f) return <State err={err} reload={reload} />
  const set = (k, v) => setF(o => ({ ...o, [k]: v }))
  return parts.map(([t, fields]) => <Panel key={t}><h2 className="mb-5 text-2xl font-semibold text-slate-900">{t}</h2><form className="grid gap-5 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); act(() => adminApi('/api/admin/site', { method: 'PUT', body: Object.fromEntries(fields.map(x => [x[0], f[x[0]]])) }), `${t} saved`) }}>
    {fields.map(([k, label, p, hint]) => p === 'image' ? <div key={k} className="sm:col-span-2"><div className="mb-1.5 font-medium text-slate-900">{label}</div><ImageField logo={k === 'logo'} value={f[k]} onChange={v => set(k, v)} toast={toast} /></div> : p === 'check' ? <div key={k} className="sm:col-span-2"><Check label={label} checked={f[k]} onChange={v => set(k, v)} /></div> : p === 'area' ? <Field key={k} wide label={label} hint={hint}><textarea rows={4} className={input} value={f[k]} onChange={e => set(k, e.target.value)} /></Field> : <Field key={k} label={label} value={f[k]} onChange={e => set(k, e.target.value)} {...p} />)}
    <div className="sm:col-span-2"><Button type="submit" icon={Save} busy={busy}>Save</Button></div></form></Panel>)
}

const COLOURS = [['color_dark', 'Dark colour', 'Top line, heading background, footer', '#07122e'], ['color_main', 'Main colour', 'Links, buttons, labels', '#1257d6'], ['color_accent', 'Accent colour', 'Large buttons and coloured words', '#ffbf1f']]
function Colours() {
  const { data, err, reload } = useLoad('/api/admin/site')
  const [f, setF] = useState(null)
  const [act, busy] = useAct(reload)
  useEffect(() => { if (data) setF(Object.fromEntries(COLOURS.map(([k]) => [k, data[k]]))) }, [data])
  if (!f) return <State err={err} reload={reload} />
  return <Panel><h2 className="text-2xl font-semibold text-slate-900">Website colours</h2><form className="mt-5 grid gap-8 lg:grid-cols-2" onSubmit={e => { e.preventDefault(); act(() => adminApi('/api/admin/site', { method: 'PUT', body: f }), 'Colours saved') }}>
    <div className="space-y-5">{COLOURS.map(([k, t, hint]) => <label key={k} className="flex items-center gap-4"><input type="color" value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} className="h-14 w-16 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1" /><span><b className="block text-slate-900">{t}</b><span className="text-slate-500">{hint}</span></span></label>)}</div>
    <div><div className="mb-2 font-medium text-slate-900">Preview</div><div className="overflow-hidden rounded-2xl border border-slate-200"><div className="p-6 text-white" style={{ background: f.color_dark }}><div className="text-2xl font-bold">Courier at a <span style={{ color: f.color_accent }}>low rate</span></div><span className="mt-4 inline-block rounded-xl px-5 py-2.5 font-bold" style={{ background: f.color_accent, color: f.color_dark }}>Get a shipping rate</span></div><div className="flex items-center gap-4 bg-white p-6"><span className="rounded-xl px-5 py-2.5 font-bold text-white" style={{ background: f.color_main }}>Sign up</span><b style={{ color: f.color_main }}>A link</b></div></div></div>
    <div className="flex flex-wrap gap-3"><Button type="submit" icon={Save} busy={busy}>Save colours</Button><Button tone="plain" icon={RotateCcw} onClick={() => setF(Object.fromEntries(COLOURS.map(c => [c[0], c[3]])))}>Use the original colours</Button></div></form></Panel>
}

/* Which texts and lists belong to each home page section */
const NO_TEXT = ['services', 'trust', 'quote', 'numbers', 'about']
const point = { icon: 'box', color: '#1257d6', title: '', text: '' }
const POINT = [{ k: 'title', label: 'Title', required: true }, { k: 'text', label: 'Text' }, { k: 'icon', label: 'Icon', type: 'icon' }, { k: 'color', label: 'Colour', type: 'color', style: { height: 48, padding: 6 } }]
const LISTS = {
  services: [['service', 'Cards', { ...point, tags: '', link: '/shipping_rate' }, [POINT[0], { k: 'link', label: 'Opens this page', placeholder: '/shipping_rate' }, { k: 'text', label: 'Text', type: 'area' }, { k: 'tags', label: 'Names at the bottom', wide: true, hint: 'Separate them with commas, for example DHL, FedEx.' }, POINT[2], POINT[3]]]],
  trust: [['trust', 'Points', point, POINT]],
  account: [['feature', 'Top row', point, POINT], ['step', 'Steps', point, [POINT[0], POINT[2], POINT[3]]]],
  numbers: [['stat', 'Numbers', { value: '', label: '', note: '' }, [{ k: 'value', label: 'Number', required: true, placeholder: '7' }, { k: 'label', label: 'Label', required: true, placeholder: 'Branches' }, { k: 'note', label: 'Small text', wide: true }], 'The website counts your branches, carriers and countries now. Add your own numbers to replace them. Use only numbers you can prove.']],
  carriers: [['carrier_info', 'Carriers', { name: '', desc: '', transit: '', pickup: '', tracking: '', coverage: '', badge: '', color: '#1257d6' }, [{ k: 'name', label: 'Name', required: true }, { k: 'transit', label: 'Typical transit' }, { k: 'desc', label: 'Description', wide: true }, { k: 'pickup', label: 'Doorstep pickup' }, { k: 'tracking', label: 'Tracking' }, { k: 'coverage', label: 'Coverage' }, { k: 'badge', label: 'Good for' }, POINT[3]]]],
  faq: [['faq', 'Questions', { question: '', answer: '' }, [{ k: 'question', label: 'Question', required: true, wide: true }, { k: 'answer', label: 'Answer', type: 'area', required: true }]]],
}
const ELSEWHERE = { rates: ['country-rates', 'Country Rates'], banners: ['banner', 'Banner'], reviews: ['google-review', 'Google Review'], testimonials: ['testimonial', 'Testimonial'], quote: ['zones', 'Zone Management'] }

function HomeEditor({ go }) {
  const { toast } = usePanel()
  const [list, setList] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [open, setOpen] = useState('')
  const [act, busy] = useAct()
  useEffect(() => { loadSite().then(() => setList(HOME)) }, [])
  if (!list) return <State />
  const change = next => { setList(next); setDirty(true) }
  const set = (i, k, v) => change(list.map((s, j) => j === i ? { ...s, [k]: v } : s))
  const move = (i, d) => { const n = [...list]; [n[i], n[i + d]] = [n[i + d], n[i]]; change(n) }
  const save = async () => { if (await act(() => adminApi('/api/admin/home', { method: 'PUT', body: { sections: list } }), 'Home page saved')) setDirty(false) }
  return <><SiteForms parts={HEADING} />
    <Panel className="space-y-3"><div className="sticky top-36 z-10 flex flex-wrap items-center justify-between gap-4 bg-white py-2"><div><h2 className="text-2xl font-semibold text-slate-900">Sections under the heading</h2><p className="text-slate-600">Use the arrows to change the order and the eye to hide. Open a section to edit it.</p></div><Button icon={Save} busy={busy} disabled={!dirty || busy} onClick={save}>{dirty ? 'Save home page' : 'Saved'}</Button></div>
      {list.map((s, i) => { const name = HOME_SECTIONS.find(x => x[0] === s.key)[1], isOpen = open === s.key; return <div key={s.key} className={`rounded-xl border ${s.on ? 'border-slate-200' : 'border-dashed border-slate-300 bg-slate-50'}`}>
        <div className="flex flex-wrap items-center gap-3 p-4"><button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? '' : s.key)} className="flex min-w-0 flex-1 basis-60 items-center gap-3 text-left"><ChevronDown size={20} className={`shrink-0 text-slate-500 transition ${isOpen ? '' : '-rotate-90'}`} /><span><b className="text-lg text-slate-900">{i + 1}. {name}</b>{!s.on && ' (hidden)'}<span className="block text-slate-500">{[s.title, s.accent].filter(Boolean).join(' ')}</span></span></button>
          <div className="flex"><IconButton icon={ArrowUp} tone="text-slate-600 disabled:text-slate-300" disabled={!i} label={`Move ${name} up`} onClick={() => move(i, -1)} /><IconButton icon={ArrowDown} tone="text-slate-600 disabled:text-slate-300" disabled={i === list.length - 1} label={`Move ${name} down`} onClick={() => move(i, 1)} /><IconButton icon={s.on ? Eye : EyeOff} tone="text-slate-600" label={`${s.on ? 'Hide' : 'Show'} ${name}`} onClick={() => set(i, 'on', !s.on)} /></div></div>
        {isOpen && <div className="space-y-6 border-t border-slate-200 p-5">
          {!NO_TEXT.includes(s.key) && <div className="grid gap-5 sm:grid-cols-2"><Field label="Heading" maxLength={200} value={s.title} onChange={e => set(i, 'title', e.target.value)} /><Field label="Coloured part of the heading" maxLength={120} value={s.accent} onChange={e => set(i, 'accent', e.target.value)} /><Field label="Small label" maxLength={120} value={s.badge} onChange={e => set(i, 'badge', e.target.value)} /><Field wide label="Text"><textarea rows={3} maxLength={2000} className={input} value={s.text} onChange={e => set(i, 'text', e.target.value)} /></Field>{s.key === 'shopza' && <ImageField value={s.image} onChange={v => set(i, 'image', v)} toast={toast} />}<p className="text-slate-600 sm:col-span-2">Press Save home page at the top to keep these texts.</p></div>}
          {s.key === 'about' && <SiteForms parts={ABOUT} />}
          {LISTS[s.key]?.map(([kind, title, blank, fields, empty]) => <ListEditor key={kind} kind={kind} title={title} blank={blank} fields={fields} empty={empty} />)}
          {ELSEWHERE[s.key] && <p className="flex flex-wrap items-center gap-4 text-lg">{s.key === 'quote' ? 'The countries and prices come from' : 'The cards come from'} <Button small tone="outline" onClick={() => go(ELSEWHERE[s.key][0])}>{ELSEWHERE[s.key][1]}</Button></p>}
          {s.key === 'partners' && <p className="text-slate-600">The names come from the Carrier table section.</p>}</div>}</div> })}</Panel></>
}

/** A list that starts with the website's built-in items. Editing copies them into the database first. */
function ListEditor({ kind, title, blank, fields, empty, groups }) {
  const list = useRows(kind, {}, 200)
  const [form, setForm] = useState(null)
  const start = kind === 'faq' ? FAQS.map(([question, answer]) => ({ question, answer })) : kind === 'stat' ? [] : CONTENT[kind].map(({ id, position, active, ...r }) => r)
  if (!list.ready) return <State err={list.err} reload={list.reload} />
  const rows = groups ? groups.flatMap(([k, t]) => [t, ...list.items.filter(r => r.place === k)]) : list.items
  return <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-semibold text-slate-900">{title}</h3>{(list.total > 0 || !start.length) && <Button small icon={Plus} onClick={() => setForm({ ...blank, active: true })}>Add</Button>}</div>
    {!list.total ? <div className="space-y-4 rounded-lg bg-slate-50 p-5"><p className="text-lg">{empty || `The website shows its ${start.length} starting items.`}</p>{start.length > 0 && <Button tone="outline" busy={list.busy} onClick={() => list.load(start, 'You can edit these now')}>Edit these {start.length} items</Button>}</div>
      : rows.map(r => { if (typeof r === 'string') return <h4 key={r} className="pt-3 font-semibold text-slate-600">{r}</h4>; const a = r.title || r.name || r.label || r.question, i = list.items.indexOf(r); return <div key={r.id} className={`flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 p-3 ${r.active ? '' : 'opacity-60'}`}>{r.icon && <span className="rounded-lg p-2.5" style={{ ...tint(r.color, 15), color: r.color }}><Icon name={r.icon} size={22} /></span>}<div className="min-w-0 flex-1 basis-56"><b className="text-slate-900">{r.value ? `${r.value} ` : ''}{a}</b><p className="line-clamp-1 text-slate-600">{r.text || r.desc || r.answer || r.link || r.note}</p></div><div className="flex"><Moves list={list} r={r} i={i} name={a} /><Shown list={list} r={r} name={a} /><Edit list={list} r={r} name={a} onEdit={setForm} /></div></div> })}
    {form && <RowForm title={form.id ? 'Edit' : 'Add'} activeLabel="Show on the website" row={form} busy={list.busy} onClose={() => setForm(null)} onSave={r => list.save(r)} fields={fields} />}</div>
}

const LINK = [{ k: 'label', label: 'Text', required: true }, { k: 'link', label: 'Opens this page', required: true, placeholder: '/offers', hint: 'A page on this site like /offers, or a full https:// link.' }, { k: 'place', label: 'Place', type: 'select', options: [['top', 'Top menu'], ['services', 'Services menu and footer'], ['links', 'Footer quick links']] }]
const PLACES = [['top', 'Top menu'], ['services', 'Services menu and footer'], ['links', 'Footer quick links']]
const Menus = () => <Panel><ListEditor kind="menu" title="Menu links" blank={{ label: '', link: '', place: 'top' }} fields={LINK} groups={PLACES} /></Panel>

function Pages() {
  const [key, setKey] = useState('rate')
  const [f, setF] = useState(page('rate'))
  const [act, busy] = useAct()
  const legal = key === 'terms' || key === 'privacy'
  return <Panel><h2 className="text-2xl font-semibold text-slate-900">Page texts</h2><form className="mt-5 space-y-5" onSubmit={e => { e.preventDefault(); act(() => adminApi(`/api/admin/pages/${key}`, { method: 'PUT', body: { title: f.title, text: f.text } }), 'Page saved') }}>
    <Field label="Page"><select className={input} value={key} onChange={e => { setKey(e.target.value); setF(page(e.target.value)) }}>{PAGE_LIST.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
    <Field label="Heading" required maxLength={200} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
    <Field label={legal ? 'Full page text' : 'Text under the heading'} hint={legal ? 'Empty shows the placeholder text. Ask a lawyer for the official text.' : ''}><textarea rows={legal ? 16 : 3} className={input} value={f.text} onChange={e => setF({ ...f, text: e.target.value })} /></Field>
    <Button type="submit" icon={Save} busy={busy}>Save page</Button></form></Panel>
}

const TABS = [['company', 'Company and contact'], ['home', 'Home page'], ['colours', 'Colours'], ['menus', 'Menus'], ['pages', 'Page texts']]
export function Website({ go }) {
  const [tab, setTab] = useState('company')
  return <Centre><PageTitle title="Website" sub="Everything customers see. Changes go live when you save."><Button tone="outline" icon={Eye} onClick={() => window.open('/', '_blank')}>Open website</Button></PageTitle>
    <div role="tablist" className="flex flex-wrap gap-2 rounded-2xl bg-white p-2 shadow-md">{TABS.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-xl px-5 py-2.5 text-lg ${tab === k ? 'bg-blue-600 font-medium text-white' : 'text-slate-700 hover:bg-slate-100'}`}>{t}</button>)}</div>
    {tab === 'company' ? <SiteForms parts={COMPANY} /> : tab === 'home' ? <HomeEditor go={go} /> : tab === 'colours' ? <Colours /> : tab === 'menus' ? <Menus /> : <Pages />}</Centre>
}
