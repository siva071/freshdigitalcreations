import React, { useEffect, useState } from 'react'
import { Calendar, CreditCard, Eye, EyeOff, Minus, Pencil, Plus, RotateCw, Save, ShieldCheck, Tag, Trash2, TrendingDown, TrendingUp, Users, Wallet, BadgePercent, IndianRupee, User } from 'lucide-react'
import { ask, adminApi, Banner, Button, Check, dateOf, DateCell, Field, Filter, IconButton, input, matches, Modal, PageTitle, Panel, Pill, rupees, SearchBox, State, Stats, Table, Td, title, today, useAct, useLoad, usePanel } from './ui.jsx'
import { shrinkImage } from '../lib/image.js'
import { pic } from '../lib/server.js'

const expired = c => Boolean(c.valid_to && c.valid_to < today())
const range = c => c.valid_from || c.valid_to ? [c.valid_from && `from ${dateOf(c.valid_from)}`, c.valid_to && `until ${dateOf(c.valid_to)}`].filter(Boolean).join(' ') : 'No end date'

const NEW_COUPON = { code: '', title: '', description: '', discount_type: 'percent', discount_value: 10, min_order: 0, max_discount: 0, usage_limit: 0, valid_from: '', valid_to: '', is_active: true }
export function Coupons() {
  const { query } = usePanel()
  const { data, err, reload } = useLoad('/api/admin/coupons')
  const [q, setQ] = useState(query)
  const [form, setForm] = useState(null)
  const [act, busy] = useAct(reload)
  useEffect(() => setQ(query), [query])
  if (!data) return <State err={err} reload={reload} />
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const num = k => ({ type: 'number', min: 0, value: form[k], onChange: e => set(k, e.target.value) })
  const save = async e => {
    e.preventDefault()
    const body = { ...form }
    for (const k of ['discount_value', 'min_order', 'max_discount', 'usage_limit']) body[k] = Number(body[k])
    if (await act(() => adminApi(`/api/admin/coupons${form.id ? `/${form.id}` : ''}`, { method: form.id ? 'PUT' : 'POST', body }), 'Coupon saved')) setForm(null)
  }
  const rows = data.filter(c => matches(q, c.code, c.title, c.description))
  const live = c => c.is_active && !expired(c)
  return <>
    <Banner tone="green" title="Coupon Management" sub="Create and manage discount coupons for customers"><Button tone="whiteGreen" icon={Plus} onClick={() => setForm(NEW_COUPON)}>Create Coupon</Button></Banner>
    <Stats items={[['Total Coupons', data.length, 'text-slate-900', Tag], ['Active Coupons', data.filter(live).length, 'text-green-600', Eye], ['Total Usage', data.reduce((s, c) => s + c.used_count, 0), 'text-purple-600', Users], ['Expired', data.filter(expired).length, 'text-red-600', Calendar]]} />
    <Panel className="flex"><SearchBox value={q} onChange={setQ} placeholder="Search coupons by code, title, or description..." /></Panel>
    {!rows.length ? <Panel className="py-14 text-center text-lg text-slate-600">{data.length ? 'No coupons match.' : 'No coupons yet. Create one, then apply it when you edit a booking.'}</Panel> : <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{rows.map(c => (
      <div key={c.id} className="overflow-hidden rounded-2xl bg-white shadow-md"><div className={`flex items-start justify-between gap-3 bg-gradient-to-r p-5 text-white ${live(c) ? 'from-green-600 to-green-800' : 'from-slate-500 to-slate-600'}`}><div className="min-w-0"><div className="break-words text-xl font-bold">{c.title}</div><div>{c.code}</div></div><div className="text-right"><div className="whitespace-nowrap text-2xl font-bold">{c.discount_type === 'fixed' ? rupees(c.discount_value) : `${c.discount_value}%`}</div><div className="text-sm">OFF</div></div></div>
        <div className="space-y-2 p-5"><p className="min-h-6 text-slate-700">{c.description}</p>{[['Min. Order', rupees(c.min_order)], ['Max. Discount', c.max_discount ? rupees(c.max_discount) : 'No limit'], ['Used', c.usage_limit ? `${c.used_count} of ${c.usage_limit}` : c.used_count], ['Valid', range(c)]].map(([k, v]) => <div key={k} className="flex justify-between gap-4 text-slate-600"><span>{k}:</span><span className="text-right text-slate-900">{v}</span></div>)}
          <div className="flex items-center justify-between border-t border-slate-200 pt-3"><Pill tone={expired(c) ? 'red' : c.is_active ? 'green' : 'slate'}>{expired(c) ? 'Expired' : c.is_active ? 'Active' : 'Off'}</Pill><div><IconButton icon={Pencil} label={`Edit ${c.code}`} onClick={() => setForm(c)} /><IconButton icon={Trash2} tone="text-red-600" label={`Delete ${c.code}`} onClick={() => ask(`Delete coupon ${c.code}?`, () => act(() => adminApi(`/api/admin/coupons/${c.id}`, { method: 'DELETE' }), 'Coupon deleted'))} /></div></div></div></div>))}</div>}
    {form && <Modal wide title={form.id ? 'Edit coupon' : 'Create coupon'} onClose={() => setForm(null)}><form onSubmit={save} className="grid gap-5 sm:grid-cols-2">
      <Field label="Code" required maxLength={40} value={form.code} onChange={e => set('code', e.target.value.toUpperCase())} placeholder="DIWALI20" /><Field label="Title" required maxLength={160} value={form.title} onChange={e => set('title', e.target.value)} />
      <Field wide label="Description" value={form.description} onChange={e => set('description', e.target.value)} />
      <Field label="Discount type"><select className={input} value={form.discount_type} onChange={e => set('discount_type', e.target.value)}><option value="percent">Percentage</option><option value="fixed">Fixed amount</option></select></Field>
      <Field label={form.discount_type === 'fixed' ? 'Discount (₹)' : 'Discount (%)'} required {...num('discount_value')} min={1} max={form.discount_type === 'fixed' ? undefined : 100} />
      <Field label="Minimum order (₹)" {...num('min_order')} /><Field label="Maximum discount (₹)" hint="0 means no limit." {...num('max_discount')} />
      <Field label="Usage limit" hint="0 means no limit." {...num('usage_limit')} /><div className="self-center"><Check label="Active" checked={form.is_active} onChange={v => set('is_active', v)} /></div>
      <Field label="Valid from" type="date" value={form.valid_from} onChange={e => set('valid_from', e.target.value)} /><Field label="Valid to" type="date" value={form.valid_to} onChange={e => set('valid_to', e.target.value)} />
      <div className="flex gap-3 sm:col-span-2"><Button type="submit" busy={busy}>Save coupon</Button><Button tone="plain" onClick={() => setForm(null)}>Cancel</Button></div></form></Modal>}
  </>
}

const NEW_OFFER = { code: '', title: '', description: '', discount_percent: 10, valid_from: '', valid_to: '', is_active: true, image_url: '' }
export function Offers() {
  const { query, toast } = usePanel()
  const { data, err, reload } = useLoad('/api/admin/offers')
  const [q, setQ] = useState(query)
  const [form, setForm] = useState(null)
  const [act, busy] = useAct(reload)
  useEffect(() => setQ(query), [query])
  if (!data) return <State err={err} reload={reload} />
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const put = (o, done) => act(() => adminApi(`/api/admin/offers${o.id ? `/${o.id}` : ''}`, { method: o.id ? 'PUT' : 'POST', body: { ...o, discount_percent: Number(o.discount_percent) } }), done)
  const rows = data.filter(o => matches(q, o.code, o.title, o.description))
  return <>
    <Panel><PageTitle title="Offers Management" sub="Shown on the Offers page. Customers can use each code for courier bookings and in the store."><Button icon={Plus} onClick={() => setForm(NEW_OFFER)}>Add Offer</Button></PageTitle></Panel>
    <Panel className="flex"><SearchBox value={q} onChange={setQ} placeholder="Search offers by title, description, or code..." /></Panel>
    {!rows.length ? <Panel className="py-14 text-center text-lg text-slate-600">{data.length ? 'No offers match.' : 'No offers yet. Offers you add show on the website and in the app.'}</Panel> : <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{rows.map(o => (
      <div key={o.id} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="relative grid h-52 place-items-center bg-slate-100 text-slate-400"><Tag size={54} />{o.image_url && <img src={o.image_url} alt="" onError={e => { e.currentTarget.style.display = 'none' }} className="absolute inset-0 h-full w-full object-cover" />}
        {expired(o) && <span className="absolute left-3 top-3 rounded bg-red-600 px-3 py-1 text-sm font-medium text-white">Expired</span>}
        <button type="button" disabled={busy} aria-label={o.is_active ? `Hide ${o.title}` : `Show ${o.title}`} title={o.is_active ? 'Shown to customers. Click to hide.' : 'Hidden. Click to show.'} onClick={() => put({ ...o, is_active: !o.is_active }, o.is_active ? 'Offer hidden' : 'Offer shown')} className={`absolute right-3 top-3 rounded p-2 ${o.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{o.is_active ? <Eye size={20} /> : <EyeOff size={20} />}</button></div>
        <div className="flex flex-1 flex-col gap-3 p-5"><h2 className="text-xl font-semibold text-slate-900">{o.title}</h2><p className="flex-1 text-slate-600">{o.description || `${o.discount_percent}% off`}</p><div className="rounded border border-dashed border-slate-300 bg-slate-100 p-3"><div className="text-sm text-slate-600">Offer Code:</div><div className="text-lg font-bold text-slate-900">{o.code}</div></div>
          <div className="flex items-center justify-between text-slate-600"><span>{o.discount_percent}% off, {range(o)}</span><span className="flex"><IconButton icon={Pencil} label={`Edit ${o.code}`} onClick={() => setForm(o)} /><IconButton icon={Trash2} tone="text-red-600" label={`Delete ${o.code}`} onClick={() => ask(`Delete offer ${o.code}?`, () => act(() => adminApi(`/api/admin/offers/${o.id}`, { method: 'DELETE' }), 'Offer deleted'))} /></span></div></div></div>))}</div>}
    {form && <Modal wide title={form.id ? 'Edit offer' : 'Add offer'} onClose={() => setForm(null)}><form onSubmit={async e => { e.preventDefault(); if (await put(form, 'Offer saved')) setForm(null) }} className="grid gap-5 sm:grid-cols-2">
      <Field label="Title" required maxLength={160} value={form.title} onChange={e => set('title', e.target.value)} /><Field label="Code" required maxLength={40} value={form.code} onChange={e => set('code', e.target.value.toUpperCase())} />
      <Field wide label="Description" value={form.description} onChange={e => set('description', e.target.value)} /><Field label="Discount (%)" type="number" min="1" max="100" required value={form.discount_percent} onChange={e => set('discount_percent', e.target.value)} />
      <div className="self-center"><Check label="Active. Customers see it and can use the code" checked={form.is_active} onChange={v => set('is_active', v)} /></div>
      <Field label="Valid from" type="date" value={form.valid_from} onChange={e => set('valid_from', e.target.value)} /><Field label="Valid to" type="date" value={form.valid_to} onChange={e => set('valid_to', e.target.value)} />
      <ImageField value={form.image_url} onChange={v => set('image_url', v)} toast={toast} />
      <div className="flex gap-3 sm:col-span-2"><Button type="submit" busy={busy}>Save offer</Button><Button tone="plain" onClick={() => setForm(null)}>Cancel</Button></div></form></Modal>}
  </>
}
export const ImageField = ({ value, onChange, toast, logo }) => <div className="grid gap-4 rounded-lg border border-slate-200 p-4 sm:col-span-2 sm:grid-cols-[1fr_auto]"><div className="space-y-3">
  <Field label="Upload a picture"><input type="file" accept="image/*" className={input} onChange={e => { const f = e.target.files?.[0]; if (f) shrinkImage(f, logo ? { logo, max: 400 } : {}).then(onChange).catch(x => toast(x.message, true)) }} /></Field>
  <Field label="Or paste a picture link" value={/^(data:|\/api\/)/.test(value || '') ? '' : value || ''} onChange={e => onChange(e.target.value)} /></div>
  {value && <div className="space-y-2 text-center"><img src={pic(value)} alt="Preview" className="h-28 w-40 rounded-lg object-cover" /><Button small tone="plain" onClick={() => onChange('')}>Remove</Button></div>}</div>

export function Payments() {
  const { query, toast } = usePanel()
  const { data, err, reload } = useLoad('/api/admin/payments')
  const [f, setF] = useState(null)
  const [show, setShow] = useState(false)
  const [q, setQ] = useState(query)
  const [status, setStatus] = useState('')
  const [act, busy] = useAct(reload)
  useEffect(() => { if (data) setF(old => old || { key_id: data.settings.key_id, key_secret: '', business_name: data.settings.business_name }) }, [data])
  if (!data || !f) return <State err={err} reload={reload} />
  const s = data.settings, m = data.summary
  const rows = data.transactions.filter(t => (!status || t.status === status) && matches(q, t.awb, t.reference))
  return <>
    <PageTitle icon={CreditCard} title="Payments (Razorpay)" sub="Money you record on bookings, and your Razorpay keys."><Pill tone={s.key_id && s.has_secret ? 'green' : 'amber'}>{s.key_id && s.has_secret ? 'Store checkout: on' : 'Store checkout: add your keys'}</Pill></PageTitle>
    <div className="grid items-start gap-7 lg:grid-cols-3"><Panel className="lg:col-span-2"><form className="space-y-6" onSubmit={async e => { e.preventDefault(); if (await act(() => adminApi('/api/admin/payments/settings', { method: 'PUT', body: f }), 'Payment settings saved')) setF({ ...f, key_secret: '' }) }}>
      <Field label="Key ID"><div className="relative"><input className={input} placeholder="rzp_live_..." value={f.key_id} onChange={e => setF({ ...f, key_id: e.target.value.trim() })} />{f.key_id && <span className={`absolute right-3 top-1/2 -translate-y-1/2 rounded px-3 py-0.5 text-sm font-semibold ${f.key_id.startsWith('rzp_live') ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>{f.key_id.startsWith('rzp_live') ? 'LIVE' : 'TEST'}</span>}</div></Field>
      <Field label={s.has_secret ? 'Key Secret (saved)' : 'Key Secret'} hint="Stored encrypted and never shown again."><div className="relative"><input className={`${input} pr-12`} type={show ? 'text' : 'password'} autoComplete="new-password" placeholder={s.has_secret ? 'Leave blank to keep the saved secret' : ''} value={f.key_secret} onChange={e => setF({ ...f, key_secret: e.target.value })} /><button type="button" aria-label={show ? 'Hide secret' : 'Show secret'} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500">{show ? <EyeOff size={20} /> : <Eye size={20} />}</button></div></Field>
      <Field label="Business name" maxLength={120} value={f.business_name} onChange={e => setF({ ...f, business_name: e.target.value })} />
      <div className="flex flex-wrap items-center gap-4"><Button type="submit" icon={Save} busy={busy}>Save settings</Button><Button tone="outline" icon={ShieldCheck} busy={busy} onClick={() => act(() => adminApi('/api/admin/payments/test', { method: 'POST' }), 'Keys work')}>Test saved keys</Button>{s.updated_at && <span className="text-slate-500">Last saved {dateOf(s.updated_at)}</span>}</div></form></Panel>
      <Panel><h2 className="text-xl font-semibold text-slate-900">How payments work</h2><p className="mt-4 text-slate-700"><b>Store orders:</b> when both keys are saved, customers pay by UPI, card or net banking at the checkout. Paid orders show in the list below.</p><p className="mt-4 text-slate-700"><b>Courier bookings:</b></p><ol className="mt-2 list-decimal space-y-3 pl-5 text-slate-700"><li>The customer pays you by cash, UPI, card or bank transfer.</li><li>Open Bookings, edit the booking and set the payment status to Paid.</li><li>The payment is added to the list below.</li></ol><p className="mt-5 text-slate-600">Use rzp_test keys first and place one test order.</p></Panel></div>
    <Panel><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-2xl font-semibold text-slate-900">Transactions</h2><p className="text-slate-500">Latest 300 payments and refunds</p></div><div className="flex flex-wrap gap-3"><input className={`${input} sm:w-72`} aria-label="Search transactions" placeholder="Search tracking ID / payment ID" value={q} onChange={e => setQ(e.target.value)} /><select aria-label="Status" className={`${input} sm:w-44`} value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option><option value="captured">Received</option><option value="refunded">Refunded</option></select><Button tone="plain" aria-label="Refresh transactions" icon={RotateCw} onClick={reload} /></div></div>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">{[['Collected', rupees(m.collected), 'text-green-700'], ['Refunded', rupees(m.refunded), 'text-purple-700'], ['Net', rupees(m.net), 'text-slate-900'], ['Failed attempts', m.failed, 'text-red-700']].map(([k, v, c]) => <div key={k} className="rounded-lg bg-slate-50 p-5"><div className="text-slate-600">{k}</div><div className={`text-2xl font-bold ${c}`}>{v}</div></div>)}</div></Panel>
    <Table head={['Date', 'Tracking ID', 'Type', 'Amount', 'Status', 'Method', 'Payment ID']} rows={rows} empty="No payments recorded yet." render={t => <tr key={t.id}><DateCell value={t.created_at} /><Td>{t.awb}</Td><Td>{title(t.type)}</Td><Td className="font-semibold text-slate-900">{rupees(t.amount)}</Td><Td><Pill tone={t.status === 'captured' ? 'green' : t.status === 'refunded' ? 'purple' : 'red'}>{t.status === 'captured' ? 'Received' : title(t.status)}</Pill></Td><Td>{t.method.toUpperCase()}</Td><Td>{t.reference || 'None'}</Td></tr>} />
  </>
}

export function Wallets() {
  const { query } = usePanel()
  const { data, err, reload } = useLoad('/api/admin/wallets')
  const [tab, setTab] = useState('wallets')
  const [q, setQ] = useState(query)
  const [edit, setEdit] = useState(null)
  const [act, busy] = useAct(reload)
  useEffect(() => setQ(query), [query])
  if (!data) return <State err={err} reload={reload} />
  const w = data.wallets, total = w.reduce((s, x) => s + x.balance, 0)
  const save = async e => { e.preventDefault(); const n = Number(edit.amount); if (await act(() => adminApi(`/api/admin/wallets/${edit.user.user_id}`, { method: 'POST', body: { amount: edit.add ? n : -n, note: edit.note } }), edit.add ? 'Money added' : 'Money deducted')) setEdit(null) }
  const tabCls = on => `flex items-center gap-2 border-b-2 px-2 pb-4 text-lg ${on ? 'border-purple-600 font-medium text-purple-700' : 'border-transparent text-slate-600'}`
  return <>
    <Banner tone="purple" title="Wallet Management" sub="Manage user wallets and transactions" number={rupees(total)} label="Total Wallet Balance" />
    <Stats items={[['Total Wallets', w.length, 'text-blue-600', Wallet], ['Avg. Balance', rupees(w.length ? Math.round(total / w.length) : 0), 'text-green-600', TrendingUp], ['High Balance', w.filter(x => x.balance >= 1000).length, 'text-purple-600', IndianRupee, '₹1,000 or more'], ['Low Balance', w.filter(x => x.balance > 0 && x.balance < 100).length, 'text-orange-600', TrendingDown, 'Under ₹100']]} />
    <Panel className="space-y-6"><div role="tablist" className="flex gap-8 border-b border-slate-200"><button role="tab" aria-selected={tab === 'wallets'} className={tabCls(tab === 'wallets')} onClick={() => setTab('wallets')}><Wallet size={20} />User Wallets</button><button role="tab" aria-selected={tab === 'tx'} className={tabCls(tab === 'tx')} onClick={() => setTab('tx')}><Calendar size={20} />Recent Transactions</button></div><SearchBox value={q} onChange={setQ} placeholder="Search by name, email, or mobile..." /></Panel>
    {tab === 'wallets' ? <Table head={['User', 'Balance', 'Created', 'Actions']} rows={w.filter(x => matches(q, x.name, x.email, x.phone))} empty="No users match." render={x => <tr key={x.user_id}><Td><div className="flex items-center gap-4"><span className="grid h-11 w-11 place-items-center rounded-full bg-purple-100 text-purple-600"><User size={20} /></span><div><div className="text-lg text-slate-900">{x.name}</div><div>{x.email}</div><div className="text-sm text-slate-500">{x.phone}</div></div></div></Td><Td><div className="text-lg font-semibold text-slate-900">{rupees(x.balance)}</div>{x.balance >= 1000 && <div className="text-sm text-green-700">High Balance</div>}</Td><Td>{dateOf(x.created_at)}</Td><Td><div className="flex gap-2"><Button small tone="softGreen" icon={Plus} onClick={() => setEdit({ user: x, add: true, amount: '', note: '' })}>Add</Button><Button small tone="softRed" icon={Minus} disabled={!x.balance} onClick={() => setEdit({ user: x, add: false, amount: '', note: '' })}>Deduct</Button></div></Td></tr>} />
      : <Table head={['User', 'Amount', 'Reason', 'Date']} rows={data.transactions.filter(t => matches(q, t.name, t.note))} empty="No wallet changes yet." render={t => <tr key={t.id}><Td>{t.name}</Td><Td className={`font-semibold ${t.amount > 0 ? 'text-green-700' : 'text-red-700'}`}>{t.amount > 0 ? '+' : '−'}{rupees(Math.abs(t.amount))}</Td><Td>{t.note}</Td><DateCell value={t.created_at} /></tr>} />}
    {edit && <Modal title={`${edit.add ? 'Add money to' : 'Deduct money from'} ${edit.user.name}`} onClose={() => setEdit(null)}><form onSubmit={save} className="space-y-5"><p>Current balance: <b>{rupees(edit.user.balance)}</b></p><Field label="Amount (₹)" type="number" min="1" max={edit.add ? 1000000 : edit.user.balance} required value={edit.amount} onChange={e => setEdit({ ...edit, amount: e.target.value })} hint={edit.add ? 'Up to ₹10,00,000 at a time.' : ''} /><Field label="Reason" required maxLength={255} value={edit.note} onChange={e => setEdit({ ...edit, note: e.target.value })} placeholder="Refund for a late parcel" /><div className="flex gap-3"><Button type="submit" busy={busy}>{edit.add ? 'Add money' : 'Deduct money'}</Button><Button tone="plain" onClick={() => setEdit(null)}>Cancel</Button></div></form></Modal>}
  </>
}

const useRates = () => { const r = useLoad('/api/admin/rates'); const [f, setF] = useState(null); useEffect(() => { if (r.data) setF(structuredClone(r.data)) }, [r.data]); return { ...r, f, setF } }
export function BackupCountries() {
  const { query } = usePanel()
  const { f, setF, err, reload } = useRates()
  const [q, setQ] = useState(query)
  const [act, busy] = useAct(reload)
  useEffect(() => setQ(query), [query])
  if (!f) return <State err={err} reload={reload} />
  const countries = Object.fromEntries(Object.entries(f.countries).map(([k, v]) => [k, Number(v)]))
  return <><PageTitle icon={BadgePercent} title="Backup country prices" sub="Price per kg for each country."><Button icon={Save} busy={busy} onClick={() => act(() => adminApi('/api/admin/rates', { method: 'PUT', body: { countries, default_per_kg: Number(f.default_per_kg) } }), 'Country rates saved')}>Save rates</Button></PageTitle>
    <Panel className="flex"><SearchBox value={q} onChange={setQ} placeholder="Search countries..." /></Panel>
    <Panel className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Object.keys(f.countries).sort().filter(k => matches(q, k)).map(k => <Field key={k} label={k} type="number" min="1" max="100000" value={f.countries[k]} onChange={e => setF({ ...f, countries: { ...f.countries, [k]: e.target.value } })} hint="₹ per kg" />)}{matches(q, 'Other countries') && <Field label="Other countries" type="number" min="1" max="100000" value={f.default_per_kg} onChange={e => setF({ ...f, default_per_kg: e.target.value })} hint="₹ per kg, used for any country not listed" />}</Panel></>
}
export function BackupCarriers() {
  const { f, setF, err, reload } = useRates()
  const [act, busy] = useAct(reload)
  if (!f) return <State err={err} reload={reload} />
  const set = (g, i, k, v) => setF({ ...f, [g]: f[g].map((c, j) => j === i ? { ...c, [k]: v } : c) })
  const clean = g => f[g].map(c => ({ ...c, multiplier: Number(c.multiplier) }))
  const group = (g, name) => <Panel key={g}><h2 className="mb-5 text-xl font-semibold text-slate-900">{name}</h2><div className="space-y-5">{f[g].map((c, i) => <div key={i} className="grid items-end gap-4 border-b border-slate-200 pb-5 last:border-0 last:pb-0 sm:grid-cols-[2fr_1fr_1fr_auto]"><Field label="Carrier" value={c.name} disabled /><Field label="Transit time" maxLength={40} value={c.transit} onChange={e => set(g, i, 'transit', e.target.value)} /><Field label="Price multiplier" type="number" step="0.01" min="0.01" max="20" value={c.multiplier} onChange={e => set(g, i, 'multiplier', e.target.value)} /><div className="pb-3"><Check label="On" checked={c.active} onChange={v => set(g, i, 'active', v)} /></div></div>)}</div></Panel>
  return <><PageTitle icon={IndianRupee} title="Backup carriers" sub="Price = billed weight × price per kg × carrier multiplier."><Button icon={Save} busy={busy} onClick={() => act(() => adminApi('/api/admin/rates', { method: 'PUT', body: { international: clean('international'), domestic: clean('domestic'), domestic_per_kg: Number(f.domestic_per_kg) } }), 'Rates saved')}>Save rates</Button></PageTitle>
    {group('international', 'International carriers')}<Panel><div className="max-w-sm"><Field label="Price per kg inside India (₹)" type="number" min="1" value={f.domestic_per_kg} onChange={e => setF({ ...f, domestic_per_kg: e.target.value })} /></div></Panel>{group('domestic', 'Carriers inside India')}</>
}
