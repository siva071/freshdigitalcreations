/* Website: company details, colours, home page sections, menus and page texts. */
import React, { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, Plus, Save } from 'lucide-react'
import { adminApi, Button, Check, Field, IconButton, input, PageTitle, Panel, State, useAct, useLoad, usePanel } from './ui.jsx'
import { Centre, Edit, Moves, Shown } from './content.jsx'
import { RowForm, useRows } from './rows.jsx'
import { ImageField } from './money.jsx'
import { Icon, tint } from '../icons.jsx'
import { CONTENT, FAQS, HOME, HOME_SECTIONS, loadSite, page, PAGE_LIST, paint, contrast } from '../data.js'

const COMPANY = [
  ['Company', [['name', 'Company name', { required: true, maxLength: 60, hint: 'Changes the name everywhere: header, pages, articles, WhatsApp messages and page titles.' }], ['shop_name', 'Shop name', { required: true, maxLength: 40, hint: 'The name of your shop page, now ShopGlobe.' }], ['legal_name', 'Registered company name', { hint: 'Shown in the footer and terms. Empty uses the company name.' }], ['logo', 'Logo', 'image']]],
  ['Contact', [['phone', 'India phone number', { required: true }], ['whatsapp', 'WhatsApp number', { required: true, pattern: '[0-9]{10,15}', hint: 'Digits only, with 91 first.' }], ['email', 'Email', { type: 'email', required: true }], ['shop_address', 'Shop delivery address', 'area'], ['instagram', 'Instagram link', {}], ['facebook', 'Facebook link', {}]]],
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

// [setting, name, where it shows, can be "same as the dark colour"]
const COLOURS = [
  ['Main colours', [['dark', 'Dark colour', 'Table heads, dark boxes and buttons'], ['main', 'Main colour', 'Links, labels and blue buttons'], ['accent', 'Accent colour', 'Large buttons and coloured words'], ['btn_text', 'Text on main colour buttons'], ['accent_text', 'Text on accent buttons', '', 1], ['wa', 'WhatsApp buttons']]],
  ['Page', [['bg', 'Page background'], ['soft', 'Second background', 'Every other section, and inner pages'], ['card', 'Cards and boxes'], ['line', 'Lines and borders'], ['head', 'Headings', '', 1], ['text', 'Normal text']]],
  ['Header', [['strip', 'Notice strip'], ['strip_text', 'Notice strip text'], ['top', 'Top line', '', 1], ['top_text', 'Top line text'], ['header', 'Menu bar'], ['header_text', 'Menu text', '', 1]]],
  ['Home heading', [['hero', 'Heading background', '', 1], ['hero_text', 'Heading text']]],
  ['Footer', [['foot', 'Footer background', '', 1], ['foot_text', 'Footer text']]],
]
const ORIGINAL = { dark: '#07122e', main: '#1257d6', accent: '#ffbf1f', btn_text: '#ffffff', accent_text: '', wa: '#16a34a', bg: '#ffffff', soft: '#f8fafc', card: '#ffffff', line: '#e2e8f0', head: '', text: '#475569', strip: '#fbbf24', strip_text: '#07122e', top: '', top_text: '#ffffff', header: '#ffffff', header_text: '', hero: '', hero_text: '#ffffff', foot: '', foot_text: '#e2e8f0' }
const THEMES = {
  Original: {}, Green: { dark: '#06281f', main: '#0b7a5a', accent: '#ffc845', soft: '#f3faf7', line: '#d8e8e1' }, Red: { dark: '#2b0a0f', main: '#c4162a', accent: '#ffc233', soft: '#fdf6f5', line: '#eedddb' },
  Purple: { dark: '#1d0f3d', main: '#6431d4', accent: '#ffb938', soft: '#f8f6fd', line: '#e3dcf3' }, Orange: { dark: '#20242c', main: '#c2500a', accent: '#ffb01f', soft: '#fbf8f4', line: '#eae2d8' },
  Night: { dark: '#0a0f1c', main: '#6ea0ff', accent: '#ffc83d', btn_text: '#07122e', accent_text: '#07122e', bg: '#111827', soft: '#0d1422', card: '#1b2536', line: '#33415a', head: '#ffffff', text: '#c3cde0', header: '#111827', header_text: '#ffffff', strip: '#ffc83d' },
}
const PAIRS = [['head', 'bg', 'Headings on the page background'], ['head', 'card', 'Headings on cards'], ['text', 'bg', 'Normal text on the page background'], ['text', 'card', 'Normal text on cards'], ['btn_text', 'main', 'Text on main colour buttons'], ['accent_text', 'accent', 'Text on accent buttons'], ['top_text', 'top', 'Top line text'], ['header_text', 'header', 'Menu text'], ['strip_text', 'strip', 'Notice strip text'], ['hero_text', 'hero', 'Heading text'], ['foot_text', 'foot', 'Footer text']]

/** One colour: picker, code, and a way back to the normal colour */
function Pick({ label, hint, value, fallback, onChange, resetTo = '', resetText }) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  return <div className="flex items-center gap-4"><input type="color" aria-label={label} value={value || fallback} onChange={e => onChange(e.target.value)} className="h-12 w-14 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-1" />
    <div className="min-w-0 flex-1"><b className="block text-slate-900">{label}</b>{hint && <span className="block text-sm text-slate-500">{hint}</span>}<div className="mt-1 flex flex-wrap items-center gap-3"><input aria-label={`${label} code`} className="w-28 rounded border border-slate-300 px-2 py-1" placeholder={resetText ? 'Normal' : ''} value={text} onChange={e => { const v = e.target.value.trim(); setText(v); if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase()) }} onBlur={() => setText(value)} />{value !== resetTo && resetText && <button type="button" onClick={() => onChange(resetTo)} className="text-sm text-blue-700 hover:underline">{resetText}</button>}</div></div></div>
}

function Colours() {
  const { data, err, reload } = useLoad('/api/admin/site')
  const [f, setF] = useState(null)
  const [look, setLook] = useState('/')
  const [phone, setPhone] = useState(false)
  const frame = useRef(null)
  const [act, busy] = useAct(reload)
  useEffect(() => { if (data) setF(Object.fromEntries(Object.keys(ORIGINAL).map(k => [k, data[`color_${k}`] ?? ORIGINAL[k]]))) }, [data])
  const now = useRef(null), box = useRef(null)
  const [wide, setWide] = useState(600)
  const ready = Boolean(f)
  useEffect(() => { if (!box.current) return; const o = new ResizeObserver(e => setWide(e[0].contentRect.width)); o.observe(box.current); return () => o.disconnect() }, [ready])
  now.current = f
  const show = () => { const doc = frame.current?.contentDocument?.documentElement; if (doc && now.current) paint(Object.fromEntries(Object.entries(now.current).map(([k, v]) => [`color_${k}`, v])), doc) }
  useEffect(show, [f])
  // The preview page loads its own saved colours a moment after opening, so paint again after that
  useEffect(() => { const t = setInterval(show, 700); return () => clearInterval(t) }, [])
  if (!f) return <State err={err} reload={reload} />
  const real = k => f[k] || f.dark
  const hard = PAIRS.filter(([a, b]) => contrast(real(a), real(b)) < 4.5)
  const save = () => act(() => adminApi('/api/admin/site', { method: 'PUT', body: Object.fromEntries(Object.entries(f).map(([k, v]) => [`color_${k}`, v])) }), 'Colours saved. The website uses them now.')
  return <><Panel><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-2xl font-semibold text-slate-900">Ready colour sets</h2><p className="text-slate-600">Pick one to start, then change any colour below. Nothing goes live until you save.</p></div><Button icon={Save} busy={busy} onClick={save}>Save colours</Button></div>
      <div className="mt-5 flex flex-wrap gap-3">{Object.entries(THEMES).map(([t, x]) => { const v = { ...ORIGINAL, ...x }; return <button key={t} type="button" onClick={() => setF(v)} className="flex items-center gap-3 rounded-xl border border-slate-300 px-4 py-2.5 font-medium text-slate-900 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"><span className="flex overflow-hidden rounded-full border border-slate-300">{['dark', 'main', 'accent', 'bg'].map(k => <span key={k} className="h-6 w-4" style={{ background: v[k] || v.dark }} />)}</span>{t}</button> })}</div></Panel>
    {hard.length > 0 && <div role="status" className="rounded-xl bg-amber-100 p-4 text-amber-900"><b>Hard to read:</b> {hard.map(h => h[2]).join(', ')}. Choose a darker or lighter colour there.</div>}
    <div className="grid items-start gap-7 xl:grid-cols-[1fr_1.1fr]"><div className="space-y-7">{COLOURS.map(([t, list]) => <Panel key={t}><h2 className="mb-5 text-xl font-semibold text-slate-900">{t}</h2><div className="grid gap-5 sm:grid-cols-2">{list.map(([k, name, hint, follows]) => <Pick key={k} label={name} hint={hint} value={f[k]} fallback={f.dark} onChange={v => setF(o => ({ ...o, [k]: v }))} resetTo={ORIGINAL[k]} resetText={follows ? 'Use the dark colour' : 'Reset'} />)}</div></Panel>)}</div>
      <Panel className="xl:sticky xl:top-36"><div className="mb-4 flex flex-wrap items-center gap-3"><h2 className="mr-auto text-xl font-semibold text-slate-900">Live preview</h2><select aria-label="Page to preview" className={`${input} !w-auto`} value={look} onChange={e => setLook(e.target.value)}>{[['/', 'Home'], ['/shipping_rate', 'Shipping rate'], ['/shopza', 'Shop'], ['/offers', 'Offers'], ['/track', 'Track'], ['/signin', 'Sign in']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select><Button small tone="plain" onClick={() => setPhone(!phone)}>{phone ? 'Show computer' : 'Show phone'}</Button></div>
        <div ref={box} className="relative h-[620px] overflow-hidden rounded-xl border border-slate-300 bg-slate-100"><iframe ref={frame} title="Website preview" src={look} onLoad={show} className="absolute left-1/2 top-0 origin-top -translate-x-1/2 border-0 bg-white" style={phone ? { maxWidth: 'none', width: 390, height: 620 } : { maxWidth: 'none', width: 1300, height: 620 * 1300 / wide, transform: `translateX(-50%) scale(${wide / 1300})` }} /></div></Panel></div></>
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
          <div><h3 className="mb-3 text-xl font-semibold text-slate-900">Colours of this section</h3><div className="grid gap-5 sm:grid-cols-3">{[['c_bg', 'Background', '#ffffff'], ['c_head', 'Headings', '#07122e'], ['c_text', 'Text', '#475569']].map(([k, t, d]) => <Pick key={k} label={t} value={s[k] || ''} fallback={d} onChange={v => set(i, k, v)} resetText="Use the website colour" />)}</div><p className="mt-3 text-slate-600">Press Save home page at the top to keep these colours.</p></div>
          {s.key === 'about' && <SiteForms parts={ABOUT} />}
          {LISTS[s.key]?.map(([kind, title, blank, fields, empty]) => <ListEditor key={kind} kind={kind} title={title} blank={blank} fields={fields} empty={empty} />)}
          {ELSEWHERE[s.key] && <p className="flex flex-wrap items-center gap-4 text-lg">{s.key === 'quote' ? 'The countries and prices come from' : 'The cards come from'} <Button small tone="outline" onClick={() => go(ELSEWHERE[s.key][0])}>{ELSEWHERE[s.key][1]}</Button></p>}
          {s.key === 'partners' && <p className="text-slate-600">The names come from the Carrier table section.</p>}</div>}</div> })}</Panel></>
}

/** A list that starts with the website's built-in items. Editing copies them into the database first. */
export function ListEditor({ kind, title, blank, fields, empty, groups }) {
  const list = useRows(kind, {}, 200)
  const [form, setForm] = useState(null)
  const start = kind === 'faq' ? FAQS.map(([question, answer]) => ({ question, answer })) : kind === 'stat' ? [] : CONTENT[kind].map(({ id, position, active, main, ...r }) => (main ? { ...r, title: page('shopza').title, text: page('shopza').text } : r)) // the first store banner shows the page text
  if (!list.ready) return <State small flat err={list.err} reload={list.reload} />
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
  const legal = key === 'terms' || key === 'privacy', hasText = PAGE_LIST.find(p => p[0] === key)[2] !== undefined
  const colors = f.colors || {}
  return <Panel><h2 className="text-2xl font-semibold text-slate-900">Texts and colours of each page</h2><p className="text-slate-600">For the home page, open the Home page tab and then a section.</p><form className="mt-5 space-y-5" onSubmit={e => { e.preventDefault(); act(() => adminApi(`/api/admin/pages/${key}`, { method: 'PUT', body: { title: f.title || '', text: f.text || '', colors } }), 'Page saved') }}>
    <Field label="Page"><select className={input} value={key} onChange={e => { setKey(e.target.value); setF(page(e.target.value)) }}>{PAGE_LIST.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>
    {hasText && <><Field label="Heading" required maxLength={200} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
      <Field label={legal ? 'Full page text' : 'Text under the heading'} hint={legal ? 'Empty shows the placeholder text. Ask a lawyer for the official text.' : ''}><textarea rows={legal ? 16 : 3} className={input} value={f.text} onChange={e => setF({ ...f, text: e.target.value })} /></Field></>}
    <h3 className="text-xl font-semibold text-slate-900">Colours of this page</h3>
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[['bg', 'Background', '#f8fafc'], ['card', 'Cards', '#ffffff'], ['head', 'Headings', '#07122e'], ['text', 'Text', '#475569'], ['main', 'Main colour', '#1257d6'], ['accent', 'Accent colour', '#ffbf1f']].map(([k, t, d]) => <Pick key={k} label={t} value={colors[k] || ''} fallback={d} onChange={v => setF({ ...f, colors: { ...colors, [k]: v } })} resetText="Use the website colour" />)}</div>
    <Button type="submit" icon={Save} busy={busy}>Save page</Button></form></Panel>
}

const TABS = [['company', 'Company and contact'], ['home', 'Home page'], ['colours', 'Colours'], ['menus', 'Menus'], ['pages', 'Page texts and colours']]
export function Website({ go }) {
  const [tab, setTab] = useState('company')
  return <Centre><PageTitle title="Website" sub="Everything customers see. Changes go live when you save."><Button tone="outline" icon={Eye} onClick={() => window.open('/', '_blank')}>Open website</Button></PageTitle>
    <div role="tablist" className="flex flex-wrap gap-2 rounded-2xl bg-white p-2 shadow-md">{TABS.map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-xl px-5 py-2.5 text-lg ${tab === k ? 'bg-blue-600 font-medium text-white' : 'text-slate-700 hover:bg-slate-100'}`}>{t}</button>)}</div>
    {tab === 'company' ? <SiteForms parts={COMPANY} /> : tab === 'home' ? <HomeEditor go={go} /> : tab === 'colours' ? <Colours /> : tab === 'menus' ? <Menus /> : <Pages />}</Centre>
}
