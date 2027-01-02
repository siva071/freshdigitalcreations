import React, { useEffect, useState } from 'react'
import { BadgeCheck, Box, CheckCircle2, CircleAlert, Clock, Download, Eye, MapPin, MessageCircle, Package, Pencil, Phone, Plane, IndianRupee, Settings, ShieldCheck, Star, Trash2, User } from 'lucide-react'
import { ask, adminApi, Banner, Button, Check, dateOf, DateCell, downloadCsv, Facts, Field, Filter, getToken, IconButton, input, matches, Modal, Panel, Pill, rupees, SearchBox, State, Stats, Table, Td, timeOf, title, useAct, useLoad, usePanel } from './ui.jsx'
import { API_URL } from '../lib/server.js'

const Person = ({ name, lines }) => <div className="flex items-center gap-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-blue-100 text-blue-600"><User size={20} /></span><div className="min-w-0"><div className="text-lg text-slate-900">{name}</div>{lines.filter(Boolean).map(l => <div key={l} className="break-all text-slate-500">{l}</div>)}</div></div>
const phoneOf = p => { const d = (p || '').replace(/\D/g, ''); return d.length === 10 ? `+91${d}` : p || '' }

export function QuoteRequests() {
  const { query } = usePanel()
  const { data, err, reload } = useLoad('/api/admin/quote-requests', true)
  const [q, setQ] = useState(query)
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [open, setOpen] = useState(null)
  const [act, busy] = useAct(reload)
  useEffect(() => setQ(query), [query])
  if (!data) return <State err={err} reload={reload} />
  const rows = data.items.filter(r => (!status || r.status === status) && (!type || r.type === type) && matches(q, r.customer, r.phone, r.email, r.destination, r.category, r.subject, r.message))
  const pill = s => s === 'pending' ? <Pill tone="amber" icon={Clock}>Pending</Pill> : s === 'selected' ? <Pill tone="purple" icon={Star}>Quote selected</Pill> : <Pill tone="green" icon={CheckCircle2}>Completed</Pill>
  return <>
    <Banner title="Quote Requests" sub="Manage all customer quote requests and inquiries" number={data.total} label="Total Requests" />
    <Stats items={[['Instant Quotes', data.instant, 'text-green-600', CheckCircle2], ['Customer Care', data.care, 'text-blue-600', MessageCircle], ['Pending', data.pending, 'text-amber-600', Clock], ['Quote Selected', data.selected, 'text-purple-600', Star]]} />
    <Panel className="flex flex-col gap-4 sm:flex-row"><SearchBox value={q} onChange={setQ} placeholder="Search by destination, category, phone, or customer..." />
      <Filter label="Status" value={status} onChange={setStatus} options={[['', 'All Status'], ['pending', 'Pending'], ['completed', 'Completed'], ['selected', 'Quote selected']]} />
      <Filter label="Type" value={type} onChange={setType} options={[['', 'All Types'], ['instant', 'Instant Quote'], ['care', 'Customer Care']]} /></Panel>
    <Table head={['Customer', 'Request details', 'Type', 'Status', 'Date', 'Actions']} rows={rows} empty="No quote requests match. New price checks from the website and app appear here." render={r => (
      <tr key={r.id} className="hover:bg-slate-50"><Td><Person name={r.customer} lines={[phoneOf(r.phone), r.email]} /></Td>
        <Td className="max-w-md">{r.type === 'instant' ? <div className="space-y-1"><div className="flex items-center gap-2 text-lg text-slate-900"><MapPin size={16} className="text-slate-400" />{r.destination}</div><div className="flex items-center gap-2"><Package size={16} className="text-slate-400" />{[r.category, `${r.weight_kg}kg`].filter(Boolean).join(', ')}</div>{r.phone && <div className="flex items-center gap-2"><Phone size={16} className="text-slate-400" />{phoneOf(r.phone)}</div>}</div>
          : <><div className="text-lg text-slate-900">{r.subject || 'Message'}</div><div className="line-clamp-2">{r.message}</div></>}</Td>
        <Td><Pill tone={r.type === 'instant' ? 'green' : 'blue'}>{r.type === 'instant' ? 'Instant Quote' : 'Customer Care'}</Pill></Td><Td>{pill(r.status)}</Td><DateCell value={r.created_at} />
        <Td><IconButton icon={Eye} label={`View request from ${r.customer}`} onClick={() => setOpen(r)} /></Td></tr>)} />
    {open && <Modal title={open.type === 'instant' ? 'Quote request' : 'Customer message'} onClose={() => setOpen(null)}>
      <Facts rows={[['Customer', open.customer], ['Phone', phoneOf(open.phone)], ['Email', open.email], ['Destination', open.destination], ['Category', open.category], ['Weight', open.weight_kg && `${open.weight_kg} kg`], ['Date', `${dateOf(open.created_at)}, ${timeOf(open.created_at)}`], ['Subject', open.subject]]} />
      {open.message && <p className="mt-5 whitespace-pre-wrap rounded-lg bg-slate-50 p-4">{open.message}</p>}
      {open.quotes.length > 0 && <div className="mt-5 divide-y divide-slate-200 rounded-lg border border-slate-200">{open.quotes.map(x => <div key={x.carrier} className="flex justify-between px-4 py-2.5"><span>{x.carrier} <span className="text-slate-500">{x.transit}</span></span><b>{rupees(x.price)}</b></div>)}</div>}
      <div className="mt-6 flex flex-wrap gap-3">
        {open.phone && <a className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-5 py-2.5 font-medium text-white hover:bg-green-700" target="_blank" rel="noreferrer" href={`https://wa.me/${phoneOf(open.phone).replace(/\D/g, '')}`}><MessageCircle size={18} />WhatsApp</a>}
        {open.type === 'care' && <Button tone="outline" busy={busy} onClick={async () => { const handled = open.status === 'pending'; if (await act(() => adminApi(`/api/admin/enquiries/${open.id.slice(1)}`, { method: 'PATCH', body: { handled } }), 'Saved')) setOpen(null) }}>{open.status === 'pending' ? 'Mark completed' : 'Mark pending'}</Button>}
        <Button tone="softRed" icon={Trash2} busy={busy} onClick={async () => { if (await ask('Delete this request?', () => act(() => adminApi(`/api/admin/${open.type === 'instant' ? 'quote-requests' : 'enquiries'}/${open.id.slice(1)}`, { method: 'DELETE' }), 'Deleted'))) setOpen(null) }}>Delete</Button></div></Modal>}
  </>
}

// What the customer sees in tracking, grouped the way the panel counts them
const STATUS = [['booked', 'Pending'], ['pickup_scheduled', 'Confirmed'], ['picked_up', 'Picked up'], ['in_transit', 'In transit'], ['customs_clearance', 'Customs clearance'], ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered'], ['on_hold', 'On hold'], ['cancelled', 'Cancelled']]
const statusName = Object.fromEntries(STATUS)
const GROUPS = { pending: ['booked'], confirmed: ['pickup_scheduled', 'picked_up'], transit: ['in_transit', 'out_for_delivery'], delivered: ['delivered'], cancelled: ['cancelled'], hold: ['on_hold'], customs: ['customs_clearance'] }
const TONE = { booked: ['amber', Clock], pickup_scheduled: ['blue', BadgeCheck], picked_up: ['blue', Box], in_transit: ['blue', Plane], out_for_delivery: ['blue', Plane], customs_clearance: ['purple', ShieldCheck], delivered: ['green', CheckCircle2], on_hold: ['orange', CircleAlert], cancelled: ['red', CircleAlert] }
const METHODS = [['cod', 'COD'], ['cash', 'Cash'], ['upi', 'UPI'], ['card', 'Card'], ['bank', 'Bank transfer'], ['razorpay', 'Razorpay'], ['wallet', 'Wallet'], ['wallet_cod', 'Wallet and COD']]
const methodName = Object.fromEntries(METHODS)
const place = b => b.shipment_type === 'domestic' ? `${b.pickup_pincode} to ${b.delivery_pincode}` : b.destination_country || 'Not set'

async function openDocument(b) {
  const r = await fetch(`${API_URL}/api/admin/bookings/${b.id}/document`, { headers: { Authorization: `Bearer ${getToken()}` } })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || 'The document did not open.')
  const url = URL.createObjectURL(await r.blob()), a = document.createElement('a')
  a.href = url; a.download = b.document_name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
function BookingSettings({ onClose }) {
  const { data, err, reload } = useLoad('/api/admin/booking-settings')
  const [f, setF] = useState(null)
  const [act, busy] = useAct(reload)
  useEffect(() => { if (data) setF(data) }, [data])
  return <Modal title="Booking page settings" onClose={onClose}>{!f ? <State small flat err={err} reload={reload} /> : <form className="space-y-5" onSubmit={async e => { e.preventDefault(); if (await act(() => adminApi('/api/admin/booking-settings', { method: 'PUT', body: { ...f, gst: Number(f.gst) } }), 'Saved')) onClose() }}><Field label="GST (%)" hint="Added to the quoted rate. Your own Domestic Rates already contain GST, so nothing is added to those." type="number" min="0" max="100" step="any" required value={f.gst} onChange={e => setF({ ...f, gst: e.target.value })} /><Check label="Offer cash on delivery" checked={f.cod} onChange={v => setF({ ...f, cod: v })} /><Check label="Offer wallet payment" checked={f.wallet} onChange={v => setF({ ...f, wallet: v })} /><Button type="submit" busy={busy}>Save</Button></form>}</Modal>
}
export function Bookings() {
  const { query } = usePanel()
  const { data, err, reload } = useLoad('/api/admin/bookings', true)
  const [q, setQ] = useState(query)
  const [group, setGroup] = useState('')
  const [view, setView] = useState(null)
  const [edit, setEdit] = useState(null)
  const [setup, setSetup] = useState(false)
  const [act, busy] = useAct(reload)
  useEffect(() => setQ(query), [query])
  if (!data) return <State err={err} reload={reload} />
  const n = g => data.filter(b => GROUPS[g].includes(b.status)).length
  const rows = data.filter(b => (!group || GROUPS[group].includes(b.status)) && matches(q, b.awb, b.user_name, b.user_email, b.phone, place(b), b.receiver_name))
  const open = b => setEdit({ id: b.id, awb: b.awb, was: b, status: b.status, location: '', carrier: b.carrier, estimated_price: b.estimated_price, insurance: b.insurance, payment_method: b.payment_method, payment_status: b.payment_status, payment_reference: '', coupon_code: b.coupon_code, reserved_awb: '' })
  const save = async e => {
    e.preventDefault()
    const { id, awb, was, ...body } = edit
    if (await act(() => adminApi(`/api/admin/bookings/${id}`, { method: 'PATCH', body: { ...body, estimated_price: Number(body.estimated_price) } }), `${awb} saved`)) setEdit(null)
  }
  const set = (k, v) => setEdit(f => ({ ...f, [k]: v }))
  const csv = () => downloadCsv('bookings.csv', ['Tracking ID', 'Customer', 'Email', 'Phone', 'Destination', 'Category', 'Weight kg', 'Carrier', 'Pickup address', 'Receiver', 'Receiver address', 'Amount', 'Payment', 'Method', 'Insurance', 'Status', 'Date'],
    rows.map(b => [b.awb, b.user_name, b.user_email, b.phone, place(b), b.category, b.chargeable_weight_kg, b.carrier, b.pickup_address, b.receiver_name, b.receiver_address, b.estimated_price, b.payment_status, methodName[b.payment_method], b.insurance ? 'Yes' : 'No', statusName[b.status], dateOf(b.created_at)]))
  return <>
    <Banner title="Bookings Management" sub="Manage all customer bookings and shipments" number={data.length} label="Total Bookings"><Button tone="white" icon={Settings} onClick={() => setSetup(true)}>Booking settings</Button><Button tone="white" icon={Download} onClick={csv}>Download CSV</Button></Banner>
    {setup && <BookingSettings onClose={() => setSetup(false)} />}
    <Stats cols={6} items={[['Pending', n('pending'), 'text-blue-600', Clock], ['Confirmed', n('confirmed'), 'text-blue-600', Box], ['In Transit', n('transit'), 'text-blue-600', Plane], ['Delivered', n('delivered'), 'text-green-600', CheckCircle2], ['Cancelled', n('cancelled'), 'text-red-600', CircleAlert], ['On Hold', n('hold'), 'text-amber-600', CircleAlert],
      ['Customs Clearance', n('customs'), 'text-purple-600', ShieldCheck], ['Total Revenue', rupees(data.filter(b => b.status !== 'cancelled').reduce((s, b) => s + b.estimated_price, 0)), 'text-purple-600', IndianRupee, 'Value of bookings, not cancelled']]} />
    <Panel className="flex flex-col gap-4 sm:flex-row"><SearchBox value={q} onChange={setQ} placeholder="Search by tracking ID, name, phone, or destination..." />
      <Filter label="Status" value={group} onChange={setGroup} options={[['', 'All Status'], ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['transit', 'In Transit'], ['customs', 'Customs Clearance'], ['delivered', 'Delivered'], ['hold', 'On Hold'], ['cancelled', 'Cancelled']]} /></Panel>
    <Table head={['Tracking ID', 'Customer', 'Shipment details', 'Insurance', 'Payment', 'Status', 'Date', 'Actions']} rows={rows} empty="No bookings match." render={b => { const [tone, Icon] = TONE[b.status] || ['slate', Clock]; return (
      <tr key={b.id} className="hover:bg-slate-50"><Td><div className="text-lg text-slate-900">{b.awb}</div><div className="text-slate-500">{b.carrier || 'Carrier not set'}</div></Td>
        <Td><Person name={b.user_name} lines={[b.user_email, phoneOf(b.phone)]} /></Td>
        <Td><div className="flex items-center gap-2 text-lg text-slate-900"><MapPin size={16} className="shrink-0 text-slate-400" />{place(b)}</div><div className="flex items-center gap-2"><Package size={16} className="shrink-0 text-slate-400" />{[b.category, `${b.chargeable_weight_kg}kg`].filter(Boolean).join(', ')}</div></Td>
        <Td>{b.insurance ? <Pill tone="green">Opted</Pill> : <span className="whitespace-nowrap text-slate-500">Not opted</span>}</Td>
        <Td><div className="mb-1 text-lg font-semibold text-slate-900">{rupees(b.estimated_price)}</div><div className="flex flex-wrap gap-1"><Pill tone="orange">{methodName[b.payment_method] || b.payment_method}</Pill><Pill tone={b.payment_status === 'paid' ? 'green' : b.payment_status === 'refunded' ? 'purple' : 'amber'}>{title(b.payment_status)}</Pill></div></Td>
        <Td><Pill tone={tone} icon={Icon}>{statusName[b.status] || title(b.status)}</Pill></Td><DateCell value={b.created_at} />
        <Td><div className="flex items-center gap-1"><IconButton icon={Eye} label={`View ${b.awb}`} onClick={() => setView(b)} />
          <select aria-label={`Status of ${b.awb}`} disabled={busy} className="rounded-md border border-slate-300 bg-white px-2 py-1.5" value={b.status} onChange={e => act(() => adminApi(`/api/admin/bookings/${b.id}`, { method: 'PATCH', body: { status: e.target.value } }), `${b.awb} updated`)}>{STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
          <IconButton icon={Pencil} tone="text-amber-600" label={`Edit ${b.awb}`} onClick={() => open(b)} /></div></Td></tr>) }} />
    {view && <Modal wide title={view.awb} onClose={() => setView(null)}>
      <Facts rows={[['Customer', view.user_name], ['Email', view.user_email], ['Phone', phoneOf(view.phone)], ['Carrier', view.carrier], ['Route', `${view.origin} to ${place(view)}`], ['Contents', `${view.category}, ${view.weight_kg} kg (billed ${view.chargeable_weight_kg} kg)`], ['Sender', view.sender_name], ['Pickup address', view.pickup_address], ['Receiver', [view.receiver_name, view.receiver_phone, view.receiver_address].filter(Boolean).join('\n')], ['Notes', view.notes], ['Insurance', view.insurance ? 'Customer wants insurance' : ''], ['Rate', view.quoted_rate ? `${rupees(view.quoted_rate)}${view.gst ? `, GST ${view.gst_percent}% ${rupees(view.gst)}` : ''}` : ''], ['Amount', `${rupees(view.estimated_price)}${view.discount ? ` after ${rupees(view.discount)} off with ${view.coupon_code}` : ''}`], ['Payment', `${title(view.payment_status)}, ${methodName[view.payment_method] || view.payment_method}${view.wallet_paid ? `. ${rupees(view.wallet_paid)} came from the wallet${view.estimated_price > view.wallet_paid ? `, ${rupees(view.estimated_price - view.wallet_paid)} in cash` : ''}` : ''}`]]} />
      {view.document_name && <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 p-4"><span className="mr-auto break-all"><b className="text-slate-900">Identity document</b><br />{view.document_name}</span><Button small tone="outline" icon={Download} busy={busy} onClick={() => act(() => openDocument(view), 'Document downloaded')}>Download</Button><Button small tone="softRed" icon={Trash2} busy={busy} onClick={() => ask('Delete this identity document? The booking stays.', async () => { const ok = await act(() => adminApi(`/api/admin/bookings/${view.id}/document`, { method: 'DELETE' }), 'Document deleted'); if (ok) setView({ ...view, document_name: '' }); return ok })}>Delete</Button></div>}
      <h3 className="mb-3 mt-7 font-bold text-slate-900">Tracking history</h3><ol className="space-y-3 border-l-2 border-blue-200 pl-5">{[...view.events].reverse().map(e => <li key={e.id}><div className="font-medium text-slate-900">{statusName[e.status] || title(e.status)}{e.location && `, ${e.location}`}</div><div className="text-slate-600">{e.description}</div><div className="text-sm text-slate-500">{dateOf(e.created_at)}, {timeOf(e.created_at)}</div></li>)}</ol>
      <div className="mt-7 flex gap-3"><Button icon={Pencil} onClick={() => { open(view); setView(null) }}>Edit</Button><Button tone="softRed" icon={Trash2} busy={busy} onClick={async () => { if (await ask(`Delete booking ${view.awb}? This cannot be undone.`, () => act(() => adminApi(`/api/admin/bookings/${view.id}`, { method: 'DELETE' }), 'Booking deleted'))) setView(null) }}>Delete</Button></div></Modal>}
    {edit && <Modal wide title={`Edit ${edit.awb}`} onClose={() => setEdit(null)}><form onSubmit={save} className="grid gap-5 sm:grid-cols-2">
      <Field label="Status"><select className={input} value={edit.status} onChange={e => set('status', e.target.value)}>{STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>
      <Field label="Location" hint="Shown in tracking when the status changes." placeholder="Bengaluru hub" maxLength={120} value={edit.location} onChange={e => set('location', e.target.value)} />
      <Field label="Carrier" value={edit.carrier} maxLength={80} onChange={e => set('carrier', e.target.value)} />
      <Field label="Amount (₹)" type="number" min="0" required value={edit.estimated_price} disabled={edit.was.payment_status !== 'unpaid'} onChange={e => set('estimated_price', e.target.value)} hint={edit.was.payment_status !== 'unpaid' ? 'Cannot change after payment.' : ''} />
      <Field label="Payment method"><select className={input} disabled={edit.was.payment_method === 'wallet'} value={edit.payment_method} onChange={e => set('payment_method', e.target.value)}>{METHODS.filter(([v]) => !v.startsWith('wallet') || v === edit.was.payment_method).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>
      <Field label="Payment status"><select className={input} value={edit.payment_status} onChange={e => set('payment_status', e.target.value)}><option value="unpaid">Unpaid</option><option value="paid">Paid</option><option value="refunded">Refunded</option></select></Field>
      <Field label="Payment reference" hint="UPI or Razorpay ID, if there is one." maxLength={80} value={edit.payment_reference} onChange={e => set('payment_reference', e.target.value)} />
      <Field label="Coupon code" hint="The discount comes off the amount when you save." maxLength={40} disabled={edit.was.payment_status !== 'unpaid'} value={edit.coupon_code} onChange={e => set('coupon_code', e.target.value.toUpperCase())} />
      <Field label="Use a reserved tracking ID" hint="Replaces the tracking ID with one you printed." maxLength={32} value={edit.reserved_awb} onChange={e => set('reserved_awb', e.target.value.toUpperCase())} />
      <Check label="Insurance opted" checked={edit.insurance} onChange={v => set('insurance', v)} />
      <div className="flex gap-3 sm:col-span-2"><Button type="submit" busy={busy}>Save booking</Button><Button tone="plain" onClick={() => setEdit(null)}>Cancel</Button></div></form></Modal>}
  </>
}
