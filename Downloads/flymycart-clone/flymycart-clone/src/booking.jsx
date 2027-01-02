/* Complete your booking: opens when a customer picks a courier from the quote. */
import React, { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Check, CircleCheck, FileText, MapPin, Package, Upload, User, UserRound, Wallet, X } from 'lucide-react'
import { api, getToken, isLoggedIn, setToken } from './lib/api.js'
import { API_URL } from './lib/server.js'
import { DIAL, dialCountry } from './lib/dial.js'
import { usePlace } from './lib/pincode.js'
import { DRAFT, FORM, OFFER, keep, load } from './lib/draft.js'

const rupees = n => '₹' + Number(n).toLocaleString('en-IN')
const Box = ({ icon: Icon, title, children }) => <section className="card p-5 sm:p-7"><h2 className="mb-5 flex items-center gap-3 text-xl font-extrabold text-navy"><Icon size={22} className="text-brand" />{title}</h2><div className="space-y-5">{children}</div></section>
const Label = ({ text, children }) => <label className="block"><span className="mb-1 block font-semibold text-navy">{text}</span>{children}</label>
function Phone({ value, onChange }) {
  return <div><span className="mb-1 block font-semibold text-navy">Phone number *</span><div className="flex"><select aria-label="Country code" className="input !w-28 shrink-0 rounded-r-none border-r-0 bg-slate-50 !px-2 font-semibold" value={value.country} onChange={e => onChange({ ...value, country: e.target.value })}>{DIAL.map(d => <option key={d.country} value={d.country}>+{d.code} {d.country}</option>)}</select>
    <input aria-label="Phone number" type="tel" required maxLength={15} placeholder="Mobile number" className="input min-w-0 rounded-l-none" value={value.number} onChange={e => onChange({ ...value, number: e.target.value.replace(/[^\d ]/g, '') })} /></div></div>
}
const fullPhone = p => `+${DIAL.find(d => d.country === p.country).code}${p.number.replace(/\D/g, '').replace(/^0+/, '')}`
const phoneProblem = (p, who) => { const n = p.number.replace(/\D/g, '').replace(/^0+/, ''); return p.country === 'India' ? (/^[6-9]\d{9}$/.test(n) ? '' : `Enter a 10-digit Indian mobile number for the ${who}.`) : n.length >= 6 && fullPhone(p).length <= 16 ? '' : `Enter a correct phone number for the ${who}.` }

/* ---------- identity document ---------- */
const MAX = 3_500_000
async function prepare(file) {
  if (file.type === 'application/pdf') { if (file.size > MAX) throw new Error('This PDF is too large. Use a PDF under 3.5 MB, or a photo.'); return file }
  if (!['image/png', 'image/jpeg'].includes(file.type)) throw new Error('Use a PDF, PNG or JPG file.')
  if (file.size > 20_000_000) throw new Error('This picture is too large. Use one under 20 MB.')
  if (file.size < 1_500_000) return file
  // Large photos are made smaller, but stay easy to read
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('This picture could not be read. Use another file.')); i.src = url })
    const k = Math.min(1, 2200 / Math.max(img.width, img.height)), c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height)
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85))
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } finally { URL.revokeObjectURL(url) }
}
async function send(id, file) {
  const r = await fetch(`${API_URL}/api/bookings/${id}/document?name=${encodeURIComponent(file.name.slice(0, 150))}`, { method: 'PUT', body: file, headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${getToken()}` } })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).detail || 'The document was not sent.')
}
function Document({ file, onChange }) {
  const [err, setErr] = useState(''), [over, setOver] = useState(false)
  const take = async f => { if (!f) return; setErr(''); try { onChange(await prepare(f)) } catch (e) { setErr(e.message) } }
  return <div><span className="mb-1 block font-semibold text-navy">Identity document (optional)</span>{file ? <div className="flex items-center gap-3 rounded-xl border border-slate-300 p-4"><FileText className="shrink-0 text-brand" /><span className="min-w-0 flex-1 truncate font-semibold text-navy">{file.name}</span><button type="button" aria-label="Remove the document" onClick={() => onChange(null)} className="rounded-full p-2 hover:bg-slate-100"><X size={20} /></button></div>
    : <label onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]) }} className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed p-6 text-center focus-within:border-brand ${over ? 'border-brand bg-blue-50' : 'border-slate-300 hover:border-brand'}`}><Upload size={30} className="mb-1 text-slate-500" /><span><b className="text-brand">Upload a file</b> or drag and drop</span><span className="text-sm text-slate-500">PDF up to 3.5 MB, or a PNG or JPG photo</span><input type="file" accept="application/pdf,image/png,image/jpeg" className="sr-only" onChange={e => { take(e.target.files[0]); e.target.value = '' }} /></label>}
    {err ? <p role="alert" className="mt-2 font-semibold text-red-700">{err}</p> : <p className="mt-1 text-sm text-slate-500">Only our team can open it. We use it for the shipping papers.</p>}</div>
}

/* ---------- after booking ---------- */
function Done({ b, file }) {
  const [state, setState] = useState(file ? 'sending' : ''), started = useRef(false)
  const go = () => { setState('sending'); send(b.id, file).then(() => setState('sent')).catch(e => setState(e.message)) }
  useEffect(() => { if (file && !started.current) { started.current = true; go() } }, [])
  const rest = b.estimated_price - b.wallet_paid
  return <div className="mx-auto max-w-2xl px-4 py-14"><div className="card p-7 text-center sm:p-10"><span className="pop-in mx-auto grid h-20 w-20 place-items-center rounded-full bg-green-600 text-white"><Check size={44} strokeWidth={3} /></span><h1 className="mt-5 text-3xl font-black text-navy">Booking confirmed</h1><p className="mt-2 text-slate-600">Our team will call you to arrange the pickup.</p>
      <div className="mt-6 rounded-xl bg-slate-50 p-5"><p className="text-slate-500">Your tracking number (AWB)</p><p className="break-all text-2xl font-black text-navy">{b.awb}</p></div>
      <dl className="mt-6 space-y-2 text-left">{[['Courier', b.carrier], ...(b.wallet_paid ? [['Paid from wallet', rupees(b.wallet_paid)]] : []), [rest ? 'To pay in cash' : 'Total', rupees(rest || b.estimated_price)]].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-slate-500">{k}</dt><dd className="font-bold text-navy">{v}</dd></div>)}</dl>
      {state === 'sending' && <p role="status" className="mt-5 rounded-xl bg-blue-50 p-3 text-navy">Sending your document. Keep this page open.</p>}{state === 'sent' && <p role="status" className="mt-5 rounded-xl bg-green-50 p-3 font-semibold text-green-900">Your document is saved.</p>}
      {state && !['sending', 'sent'].includes(state) && <div role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-red-800"><p className="font-semibold">Your booking is saved, but the document was not sent. {state}</p><button type="button" onClick={go} className="mt-2 font-bold underline">Send the document again</button></div>}
      <div className="mt-7 flex flex-wrap justify-center gap-3"><Link to={`/track?awb=${b.awb}`} className="btn bg-brand text-white">Track this shipment</Link><Link to="/profile" className="btn border border-slate-300 text-navy">See my bookings</Link></div></div></div>
}

/* ---------- the page ---------- */
export default function BookingPage() {
  const [draft] = useState(() => load(DRAFT))
  const [f, setF] = useState(() => ({ sender_name: '', sender: { country: 'India', number: draft?.phone || '' }, pickup_address: '', receiver_name: '', receiver: { country: dialCountry(draft?.destination_country) || 'India', number: '' }, receiver_address: '', notes: '', insurance: false, from_city: '', from_state: '', to_city: '', to_state: '', ...load(FORM) }))
  const [file, setFile] = useState(null), [place, setPlace] = useState('')
  const [typed, setTyped] = useState(() => load(OFFER) || ''), [coupon, setCoupon] = useState(typed), [round, setRound] = useState(0)
  const [bill, setBill] = useState(null), [billErr, setBillErr] = useState(''), [loading, setLoading] = useState(true)
  const [useWallet, setUseWallet] = useState(true), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(null), [out, setOut] = useState(!isLoggedIn())
  const ask = draft && { shipment_type: draft.shipment_type, destination_country: draft.destination_country || '', pickup_pincode: draft.shipment_type === 'domestic' ? draft.pickup_pincode : '', delivery_pincode: draft.shipment_type === 'domestic' ? draft.delivery_pincode : '', category: draft.category, weight_kg: draft.weight_kg, length_cm: draft.length_cm, width_cm: draft.width_cm, height_cm: draft.height_cm, carrier: draft.carrier, coupon }
  const set = (k, v) => setF(x => ({ ...x, [k]: v })), box = k => ({ value: f[k], onChange: e => set(k, e.target.value) })
  const failed = (e, show) => { if (e.status === 401) { setToken(null); setOut(true) } else show(e.status ? e.message : 'We cannot reach the server. Check your internet and try again.') }
  // Inside India: the pincode gives the city and state. The customer can still change them.
  const domestic = draft?.shipment_type === 'domestic', from = usePlace(domestic ? draft.pickup_pincode : ''), to = usePlace(domestic ? draft.delivery_pincode : '')
  useEffect(() => { if (from || to) setF(x => ({ ...x, from_city: x.from_city || from?.city || '', from_state: x.from_state || from?.state || '', to_city: x.to_city || to?.city || '', to_state: x.to_state || to?.state || '' })) }, [from, to])
  const full = (address, k, pin) => (domestic ? `${address.trim()}\n${f[`${k}_city`].trim()}, ${f[`${k}_state`].trim()} ${pin}` : address)
  useEffect(() => { document.title = 'Complete your booking' }, [])
  useEffect(() => { if (draft && !done) keep(FORM, f) }, [f])
  useEffect(() => { if (!out && draft) api('/api/auth/me', { auth: true }).then(u => setF(x => ({ ...x, sender_name: x.sender_name || u.name }))).catch(e => failed(e, () => {})) }, [])
  useEffect(() => {
    if (!draft || out) return
    let live = true
    setLoading(true)
    api('/api/bookings/summary', { method: 'POST', auth: true, body: ask }).then(b => { if (live) { setBill(b); setBillErr('') } }).catch(e => live && failed(e, setBillErr)).finally(() => live && setLoading(false))
    return () => { live = false }
  }, [coupon, round, out])
  // The wallet pays first, as far as it goes. The rest is cash.
  const cash = bill?.methods.includes('cod'), part = bill?.wallet_on && (useWallet || !cash) ? Math.min(bill.wallet, bill.total) : 0
  const way = !part ? 'cod' : part === bill.total ? 'wallet' : 'wallet_cod', pay = bill?.methods.includes(way) ? way : ''
  if (!draft) return <Navigate to="/shipping_rate" replace />
  if (out) return <Navigate to="/signin?next=/booking" replace />
  if (done) return <Done b={done} file={file} />
  const here = () => {
    if (!navigator.geolocation) return setPlace('Your browser cannot share the location. Type the address.')
    setPlace('Finding your location')
    navigator.geolocation.getCurrentPosition(p => { const link = `https://www.google.com/maps?q=${p.coords.latitude.toFixed(6)},${p.coords.longitude.toFixed(6)}`; setF(x => ({ ...x, pickup_address: [x.pickup_address.replace(/\n?https:\/\/www\.google\.com\/maps\?q=\S+/, '').trim(), link].filter(Boolean).join('\n') })); setPlace('A map link is added. Add your flat or house number too.') },
      e => setPlace(e.code === 1 ? 'Location is turned off for this website. Type the address, or allow location in your browser.' : 'We could not find your location. Type the address.'), { enableHighAccuracy: true, timeout: 15000 })
  }
  const confirm = async e => {
    e.preventDefault(); setErr('')
    const bad = phoneProblem(f.sender, 'sender') || phoneProblem(f.receiver, 'receiver') || [['pickup_address', 'sender'], ['receiver_address', 'receiver']].map(([k, who]) => (f[k].trim().length < 8 ? `Enter the full address of the ${who}.` : '')).find(Boolean)
    if (bad) return setErr(bad)
    setBusy(true)
    try {
      const b = await api('/api/bookings/confirm', { method: 'POST', auth: true, body: { ...ask, coupon: bill.coupon, sender_name: f.sender_name, phone: fullPhone(f.sender), pickup_address: full(f.pickup_address, 'from', draft.pickup_pincode), receiver_name: f.receiver_name, receiver_phone: fullPhone(f.receiver), receiver_address: full(f.receiver_address, 'to', draft.delivery_pincode), notes: f.notes, insurance: f.insurance, payment_method: pay, total: bill.total, wallet_used: part } })
      keep(DRAFT, null); keep(FORM, null); keep(OFFER, null); setDone(b); window.scrollTo(0, 0)
    } catch (x) { if (x.status === 409) setRound(n => n + 1); failed(x, m => setErr(x.status ? m : 'We cannot reach the server. Look in My account before you try again, because the booking may be saved.')); setBusy(false) }
  }
  const fact = (k, v) => <div><dt className="text-sm text-slate-500">{k}</dt><dd className="font-bold text-navy">{v}</dd></div>
  const cost = (k, v, c = '') => <div className={`flex justify-between gap-3 ${c}`}><dt>{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
  const town = k => domestic && <div className="grid gap-5 sm:grid-cols-2"><Label text="City *"><input className="input" required maxLength={80} {...box(`${k}_city`)} /></Label><Label text="State *"><input className="input" required maxLength={80} {...box(`${k}_state`)} /></Label></div>
  return <div className="bg-slate-50 pb-16 pt-8"><div className="mx-auto max-w-6xl px-4"><Link to={domestic ? '/domestic-quote' : '/shipping_rate'} className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline"><ArrowLeft size={18} />Back to quotes</Link>
    <div className="mb-8 mt-2 text-center"><h1 className="text-3xl font-black text-navy sm:text-4xl">Complete your booking</h1><p className="mt-2 text-slate-600">Fill in the details to confirm your shipment</p></div>
    <form onSubmit={confirm} className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]"><div className="min-w-0 space-y-6">
        <Box icon={User} title="Sender information"><div className="grid gap-5 sm:grid-cols-2"><Label text="Full name *"><input className="input" required minLength={2} maxLength={120} autoComplete="name" {...box('sender_name')} /></Label><Phone value={f.sender} onChange={v => set('sender', v)} /></div>
          <div><Label text={domestic ? `Pickup address, pincode ${draft.pickup_pincode} *` : 'Address *'}><textarea className="input min-h-28" required maxLength={800} autoComplete="street-address" {...box('pickup_address')} /></Label><button type="button" onClick={here} className="mt-2 inline-flex items-center gap-2 font-semibold text-brand hover:underline"><MapPin size={18} />Use current location</button><p role="status" className="text-sm text-slate-500">{place || 'This adds a Google Maps link of your position to the address.'}</p></div>{town('from')}<Document file={file} onChange={setFile} /></Box>
        <Box icon={UserRound} title="Receiver information"><div className="grid gap-5 sm:grid-cols-2"><Label text="Full name *"><input className="input" required minLength={2} maxLength={120} autoComplete="off" {...box('receiver_name')} /></Label><Phone value={f.receiver} onChange={v => set('receiver', v)} /></div><Label text={domestic ? `Address, pincode ${draft.delivery_pincode} *` : `Address in ${draft.destination_country} *`}><textarea className="input min-h-28" required maxLength={800} autoComplete="off" {...box('receiver_address')} /></Label>{town('to')}</Box>
        <Box icon={FileText} title="Additional information"><Label text="Notes (optional)"><textarea className="input min-h-24" maxLength={1000} {...box('notes')} /></Label><label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-1 h-5 w-5 accent-blue-600" checked={f.insurance} onChange={e => set('insurance', e.target.checked)} /><span><b className="text-navy">I want insurance</b><span className="block text-sm text-slate-500">It is not in this total. We tell you the price before pickup.</span></span></label></Box></div>
      <aside aria-label="Booking summary" className="card space-y-5 p-5 sm:p-6"><h2 className="flex items-center gap-3 text-xl font-extrabold text-navy"><Package size={22} className="text-brand" />Booking summary</h2>
        <dl className="grid grid-cols-2 gap-4">{fact('Service', draft.carrier)}{fact(domestic ? 'Route' : 'Destination', domestic ? from?.state && to?.state ? `${draft.pickup_pincode} ${from.state} to ${draft.delivery_pincode} ${to.state}` : `${draft.pickup_pincode} to ${draft.delivery_pincode}` : draft.destination_country)}{fact('Weight', `${draft.weight_kg} kg${bill && bill.chargeable_weight_kg !== draft.weight_kg ? `, billed ${bill.chargeable_weight_kg} kg` : ''}`)}{fact('Category', draft.category)}</dl>
        {bill ? <dl aria-busy={loading} className={`space-y-2 border-t border-slate-200 pt-4 text-slate-600 ${loading ? 'opacity-50' : ''}`}>{cost('Quoted rate', rupees(bill.quoted))}{bill.discount > 0 && cost(`Coupon ${bill.coupon}`, `−${rupees(bill.discount)}`, 'text-green-700')}{bill.gst_percent > 0 && <>{cost('Subtotal without GST', rupees(bill.subtotal))}{cost(`GST (${bill.gst_percent}%)`, rupees(bill.gst))}</>}<div className="flex items-baseline justify-between gap-3 border-t border-slate-200 pt-3 text-navy"><dt className="font-bold">{bill.gst_percent > 0 || bill.gst_included ? 'Total with GST' : 'Total'}</dt><dd className="text-2xl font-black tabular-nums">{rupees(bill.total)}</dd></div></dl>
          : billErr ? <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-800"><p className="font-semibold">{billErr}</p><button type="button" onClick={() => setRound(n => n + 1)} className="mt-2 font-bold underline">Try again</button></div> : <div className="space-y-3"><div className="skeleton h-5 rounded" /><div className="skeleton h-5 rounded" /><div className="skeleton h-8 rounded" /></div>}
        {bill && <><div><span className="mb-1 block font-semibold text-navy">Coupon</span>{bill.coupon ? <div className="flex items-center gap-2 rounded-xl bg-green-50 p-3 font-semibold text-green-900"><CircleCheck size={20} /><span className="flex-1">{bill.coupon} is applied</span><button type="button" className="font-bold underline" onClick={() => { keep(OFFER, null); setCoupon(''); setTyped('') }}>Remove</button></div> : <><div className="flex gap-2"><input aria-label="Coupon code" className="input min-w-0 !py-2.5" placeholder="Enter coupon" maxLength={40} value={typed} onChange={e => setTyped(e.target.value.toUpperCase())} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); setCoupon(typed.trim()) } }} /><button type="button" disabled={!typed.trim()} onClick={() => { setCoupon(typed.trim()); setRound(n => n + 1) }} className="btn shrink-0 bg-brand !px-5 !py-2.5 text-white disabled:opacity-50">Apply</button></div>{coupon && bill.coupon_error && !loading && <p role="alert" className="mt-1 text-sm font-semibold text-red-700">{bill.coupon_error}</p>}</>}</div>
          {bill.wallet_on && <label className={`flex items-start gap-3 rounded-xl border p-3 ${bill.wallet ? 'cursor-pointer' : 'opacity-70'} ${part ? 'border-brand bg-blue-50' : 'border-slate-300'}`}><input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-blue-600" disabled={!bill.wallet || !cash} checked={part > 0} onChange={e => setUseWallet(e.target.checked)} /><Wallet size={20} className="mt-0.5 shrink-0 text-brand" /><span><b className="text-navy">Use my wallet</b><span className="block text-sm text-slate-600">{bill.wallet ? `You have ${rupees(bill.wallet)}` : 'Your wallet is empty'}</span></span></label>}
          <dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-slate-600">{part > 0 && cost('Paid from your wallet', `−${rupees(part)}`, 'text-green-700')}<div className="flex items-baseline justify-between gap-3 text-navy"><dt className="font-bold">{bill.total > part ? (cash ? 'To pay in cash' : 'Still missing') : 'To pay'}</dt><dd className="text-2xl font-black tabular-nums">{rupees(bill.total - part)}</dd></div>{part > 0 && part < bill.wallet && <p className="text-sm">{rupees(bill.wallet - part)} stays in your wallet.</p>}</dl>{!pay && <p role="alert" className="rounded-xl bg-amber-50 p-3 font-semibold text-amber-900">Your wallet does not have enough money, and cash is not offered now. Contact us to add money.</p>}</>}
        {err && <p role="alert" className="rounded-xl bg-red-50 p-3 font-semibold text-red-800">{err}</p>}<button type="submit" disabled={!bill || loading || busy || !pay || Boolean(billErr)} className="btn w-full bg-brand !py-3.5 text-white disabled:opacity-50"><CircleCheck size={20} />{busy ? 'Please wait' : 'Confirm booking'}</button><p className="text-sm text-slate-500">We weigh the parcel again at pickup. If the weight is different, we tell you the new price first.</p></aside></form></div></div>
}
