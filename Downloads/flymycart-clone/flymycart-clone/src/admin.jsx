import React, { useCallback, useEffect, useState } from 'react'
import { SeoPagesAdmin } from './adminSeo.jsx'

const API_URL = (import.meta.env.VITE_API_URL || 'https://flymycart-api.vercel.app').replace(/\/$/, '')
const KEY = 'fmc_admin_token'
const getToken = () => localStorage.getItem(KEY)

async function adminApi(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const e = new Error(typeof data.detail === 'string' ? data.detail
      : Array.isArray(data.detail) ? data.detail.map(d => `${(d.loc || []).at(-1)}: ${d.msg}`).join('\n')
      : `Request failed (${res.status})`)
    e.status = res.status
    throw e
  }
  return data
}

// Shrinks a photo before saving. Pictures are stored in the database and sent with every
// product list, and Vercel refuses replies over 4.5 MB, so full-size photos would break the page.
async function shrinkImage(file, max = 700) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('This image could not be read. Use a JPG, PNG or WebP file.')); i.src = url })
    const k = Math.min(1, max / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * k)); canvas.height = Math.max(1, Math.round(img.height * k))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.75)
  } finally { URL.revokeObjectURL(url) }
}

const BOOKING_STATUSES = ['booked', 'pickup_scheduled', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered']
const ORDER_STATUSES = ['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled']
const label = s => (s || '').replaceAll('_', ' ')
const fmtDate = s => (s ? new Date(s).toLocaleString('en-IN') : '')

const inputCls = 'border border-slate-300 rounded-lg px-3 py-2 w-full text-sm bg-white text-slate-900'
const btnCls = 'bg-brand text-white font-bold rounded-lg px-4 py-2 text-sm disabled:opacity-50'
const ghostCls = 'border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-semibold bg-white'

function Table({ head, children }) {
  return (
    <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200">
      <table className="min-w-full text-sm">
        <thead><tr className="bg-slate-50 text-left">{head.map(h => <th key={h} className="px-4 py-3 font-extrabold text-navy whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
const Td = ({ children, className = '' }) => <td className={`px-4 py-3 align-top border-t border-slate-100 ${className}`}>{children}</td>

function useLoad(path, deps = []) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const load = useCallback(() => {
    adminApi(path).then(setData).catch(e => setErr(e.message))
  }, [path, ...deps])
  useEffect(load, [load])
  useEffect(() => { // show new bookings, orders and enquiries without a page reload
    if (/products|offers/.test(path)) return // these lists carry pictures, so load them only when opened
    const t = setInterval(() => { if (!document.hidden) adminApi(path).then(setData).catch(() => {}) }, 20000)
    return () => clearInterval(t)
  }, [path])
  return { data, err, reload: load }
}

function Dashboard({ go }) {
  const { data, err } = useLoad('/api/admin/stats')
  if (err) return <p className="text-red-600 font-semibold">{err}</p>
  if (!data) return <p>Loading…</p>
  const cards = [
    ['Bookings', data.bookings, `${data.bookings_active} active`, 'bookings'],
    ['Users', data.users, '', 'users'],
    ['Shopza Products', data.products, `${data.products_active} active`, 'products'],
    ['Shopza Orders', data.orders, `₹${data.revenue_orders_total} total`, 'orders'],
    ['Offers', data.offers, `${data.offers_active} active`, 'offers'],
    ['Enquiries', data.enquiries, `${data.enquiries_unhandled} unhandled`, 'enquiries'],
    ['Vendor Applications', data.vendor_applications, `${data.vendor_pending} pending`, 'vendors'],
    ['SEO pages', data.seo_pages ?? 0, `${data.seo_pages_published ?? 0} published`, 'seo'],
  ]
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {cards.map(([t, n, sub, tab]) => (
        <button key={t} onClick={() => go(tab)} className="bg-white rounded-2xl border border-slate-200 p-5 text-left hover:border-brand">
          <div className="text-sm font-bold text-slate-500">{t}</div>
          <div className="text-4xl font-black text-navy mt-1">{n}</div>
          {sub && <div className="text-sm text-brand font-semibold mt-1">{sub}</div>}
        </button>
      ))}
      <div className="bg-amber-50 rounded-2xl border border-amber-200 p-5 text-sm">
        <b className="text-navy">Note:</b> Blog posts are static content in code for now, so blog editing is not in this panel. You control the database records here. The records are bookings, tracking, products, orders, offers, enquiries, vendors and users.
      </div>
    </div>
  )
}

function Bookings() {
  const { data, err, reload } = useLoad('/api/admin/bookings')
  const [loc, setLoc] = useState({})
  const act = async fn => { try { await fn(); reload() } catch (e) { alert(e.message) } }
  if (err) return <p className="text-red-600 font-semibold">{err}</p>
  if (!data) return <p>Loading…</p>
  if (!data.length) return <p className="bg-white rounded-2xl border p-6">No bookings yet.</p>
  return (
    <Table head={['AWB / Customer', 'Route', 'Weight / Price', 'Status (tracking)', 'History', '']}>
      {data.map(b => (
        <tr key={b.id}>
          <Td><b>{b.awb}</b><br />{b.user_name}<br /><span className="text-slate-500">{b.user_email}<br />{b.phone}<br />{fmtDate(b.created_at)}</span></Td>
          <Td>{b.origin} → {b.destination_country || '-'}<br /><span className="text-slate-500">{label(b.shipment_type)} · {b.carrier || 'carrier not set'} · {b.category}
            {b.pickup_address && <><br /><b>Pickup:</b> {b.pickup_address}</>}
            {(b.pickup_pincode || b.delivery_pincode) && <><br /><b>Pincodes:</b> {b.pickup_pincode} → {b.delivery_pincode}</>}
            <br /><b>Receiver:</b> {b.receiver_name}<br />{b.receiver_address}</span></Td>
          <Td>{b.chargeable_weight_kg} kg<br />₹{b.estimated_price}</Td>
          <Td>
            <select className={inputCls} value={b.status}
              onChange={e => act(() => adminApi(`/api/admin/bookings/${b.id}`, { method: 'PATCH', body: { status: e.target.value, location: loc[b.id] || '' } }))}>
              {BOOKING_STATUSES.map(s => <option key={s} value={s}>{label(s)}</option>)}
            </select>
            <input className={`${inputCls} mt-2`} placeholder="Location (e.g. Bangalore hub)"
              value={loc[b.id] || ''} onChange={e => setLoc({ ...loc, [b.id]: e.target.value })} />
          </Td>
          <Td className="min-w-48">{b.events.map(e => <div key={e.id} className="text-xs mb-1"><b>{label(e.status)}</b> {e.location && `@ ${e.location}`}<br /><span className="text-slate-500">{fmtDate(e.created_at)}</span></div>)}</Td>
          <Td><button className="text-red-600 font-bold" onClick={() => confirm(`Delete booking ${b.awb}?`) && act(() => adminApi(`/api/admin/bookings/${b.id}`, { method: 'DELETE' }))}>Delete</button></Td>
        </tr>
      ))}
    </Table>
  )
}

function Users() {
  const { data, err, reload } = useLoad('/api/admin/users')
  if (err) return <p className="text-red-600 font-semibold">{err}</p>
  if (!data) return <p>Loading…</p>
  return (
    <Table head={['Name', 'Email', 'Phone', 'Bookings', 'Orders', 'Joined', '']}>
      {data.map(u => (
        <tr key={u.id}>
          <Td><b>{u.name}</b>{u.is_admin ? ' (admin)' : ''}</Td><Td>{u.email}</Td><Td>{u.phone}</Td>
          <Td>{u.bookings}</Td><Td>{u.orders}</Td><Td>{fmtDate(u.created_at)}</Td>
          <Td><button className="text-red-600 font-bold" onClick={async () => { if (confirm(`Delete user ${u.email}?`)) { await adminApi(`/api/admin/users/${u.id}`, { method: 'DELETE' }); reload() } }}>Delete</button></Td>
        </tr>
      ))}
    </Table>
  )
}

const emptyProduct = { name: '', brand: 'Kanti Sweets', tag: '', description: '', price: 0, mrp: 0, image: '', rating: '', is_active: true, stock: 0 }
function Products() {
  const { data, err, reload } = useLoad('/api/admin/products')
  const [form, setForm] = useState(emptyProduct)
  const [editId, setEditId] = useState(null)
  const onImageFile = e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { alert('Please choose an image file.'); return }
    shrinkImage(file).then(src => setForm(f => ({ ...f, image: src }))).catch(ex => alert(ex.message))
  }
  const save = async e => {
    e.preventDefault()
    const body = { ...form, price: Number(form.price), mrp: Number(form.mrp), stock: Number(form.stock) }
    try {
      await adminApi(editId ? `/api/admin/products/${editId}` : '/api/admin/products', { method: editId ? 'PUT' : 'POST', body })
      setForm(emptyProduct); setEditId(null); reload()
    } catch (ex) { alert(ex.message) }
  }
  if (err) return <p className="text-red-600 font-semibold">{err}</p>
  return (
    <div className="space-y-6">
      <form onSubmit={save} className="bg-white rounded-2xl border border-slate-200 p-5 grid sm:grid-cols-3 gap-3">
        <h3 className="sm:col-span-3 font-extrabold text-navy">{editId ? 'Edit product' : 'Add product'}</h3>
        {[['name', 'Name *'], ['brand', 'Brand'], ['tag', 'Tag'], ['price', 'Price ₹ *'], ['mrp', 'MRP ₹'], ['stock', 'Stock'], ['image', 'Image path/URL'], ['rating', 'Rating']].map(([k, ph]) => (
          <input key={k} className={inputCls} placeholder={ph} type={['price', 'mrp', 'stock'].includes(k) ? 'number' : 'text'}
            value={String(form[k]).startsWith('data:') ? '' : form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} required={k === 'name'} />
        ))}
        <input className={inputCls} placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        <div className="space-y-2">
          <label className="block text-sm font-semibold">Upload product image
            <input className={inputCls} type="file" accept="image/*" onChange={onImageFile} />
          </label>
          {form.image && <div className="flex items-center gap-3">
            <img src={form.image} alt="Product preview" className="h-14 w-14 rounded-lg object-cover border" />
            <button type="button" className={ghostCls} onClick={() => setForm({ ...form, image: '' })}>Remove image</button>
          </div>}
        </div>
        <label className="flex items-center gap-2 font-semibold text-sm">
          <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Active (visible in Shopza)
        </label>
        <div className="flex gap-2">
          <button className={btnCls}>{editId ? 'Save changes' : 'Add product'}</button>
          {editId && <button type="button" className={ghostCls} onClick={() => { setEditId(null); setForm(emptyProduct) }}>Cancel</button>}
        </div>
      </form>
      {!data ? <p>Loading…</p> : (
        <Table head={['Product', 'Price', 'Stock', 'Active', '']}>
          {data.map(p => (
            <tr key={p.id}>
              <Td><b>{p.name}</b><br /><span className="text-slate-500">{p.brand} · {p.tag}</span></Td>
              <Td>₹{p.price} {p.mrp ? <span className="line-through text-slate-400">₹{p.mrp}</span> : null}</Td>
              <Td>{p.stock}</Td><Td>{p.is_active ? 'Yes' : 'No'}</Td>
              <Td className="whitespace-nowrap">
                <button className="text-brand font-bold mr-3" onClick={() => { setEditId(p.id); setForm(p); window.scrollTo(0, 0) }}>Edit</button>
                <button className="text-red-600 font-bold" onClick={async () => { if (confirm(`Delete ${p.name}?`)) { await adminApi(`/api/admin/products/${p.id}`, { method: 'DELETE' }); reload() } }}>Delete</button>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  )
}

function Orders() {
  const { data, err, reload } = useLoad('/api/admin/orders')
  const act = async fn => { try { await fn(); reload() } catch (e) { alert(e.message) } }
  if (err) return <p className="text-red-600 font-semibold">{err}</p>
  if (!data) return <p>Loading…</p>
  if (!data.length) return <p className="bg-white rounded-2xl border p-6">No Shopza orders yet.</p>
  return (
    <Table head={['Order', 'Items', 'Total', 'Status', 'Payment', '']}>
      {data.map(o => (
        <tr key={o.id}>
          <Td><b>#{o.id}</b> {o.user_name}<br /><span className="text-slate-500">{o.user_email}<br />{o.delivery_country} · {fmtDate(o.created_at)}{o.note ? <><br />Note: {o.note}</> : null}</span></Td>
          <Td>{o.items.map((i, x) => <div key={x}>{i.product_name} × {i.quantity} (₹{i.unit_price})</div>)}</Td>
          <Td>₹{o.total}</Td>
          <Td><select className={inputCls} value={o.status} onChange={e => act(() => adminApi(`/api/admin/orders/${o.id}`, { method: 'PATCH', body: { status: e.target.value } }))}>
            {ORDER_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}</select></Td>
          <Td><select className={inputCls} value={o.payment_status} onChange={e => act(() => adminApi(`/api/admin/orders/${o.id}`, { method: 'PATCH', body: { payment_status: e.target.value } }))}>
            {['pending', 'paid', 'failed', 'refunded'].map(s => <option key={s} value={s}>{s}</option>)}</select>
            <span className="text-slate-500 text-xs">{o.payment_method}</span></Td>
          <Td><button className="text-red-600 font-bold" onClick={() => confirm(`Delete order #${o.id}?`) && act(() => adminApi(`/api/admin/orders/${o.id}`, { method: 'DELETE' }))}>Delete</button></Td>
        </tr>
      ))}
    </Table>
  )
}

const emptyOffer = { code: '', title: '', description: '', discount_percent: 0, valid_from: '', valid_to: '', is_active: true, image_url: '' }
function Offers() {
  const { data, err, reload } = useLoad('/api/admin/offers')
  const [form, setForm] = useState(emptyOffer)
  const [editId, setEditId] = useState(null)
  const onImageFile = e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { alert('Please choose an image file.'); return }
    shrinkImage(file).then(src => setForm(f => ({ ...f, image_url: src }))).catch(ex => alert(ex.message))
  }
  const save = async e => {
    e.preventDefault()
    try {
      await adminApi(editId ? `/api/admin/offers/${editId}` : '/api/admin/offers',
        { method: editId ? 'PUT' : 'POST', body: { ...form, discount_percent: Number(form.discount_percent) } })
      setForm(emptyOffer); setEditId(null); reload()
    } catch (ex) { alert(ex.message) }
  }
  if (err) return <p className="text-red-600 font-semibold">{err}</p>
  return (
    <div className="space-y-6">
      <form onSubmit={save} className="bg-white rounded-2xl border border-slate-200 p-5 grid sm:grid-cols-3 gap-3">
        <h3 className="sm:col-span-3 font-extrabold text-navy">{editId ? 'Edit offer' : 'Add offer'}</h3>
        <input className={inputCls} placeholder="Code * (e.g. SAVE20)" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} required />
        <input className={inputCls} placeholder="Title *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
        <input className={inputCls} placeholder="Discount %" type="number" min="0" max="100" value={form.discount_percent} onChange={e => setForm({ ...form, discount_percent: e.target.value })} />
        <input className={inputCls} placeholder="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        <label className="text-sm font-semibold">Valid from<input className={inputCls} type="date" value={form.valid_from} onChange={e => setForm({ ...form, valid_from: e.target.value })} /></label>
        <label className="text-sm font-semibold">Valid to<input className={inputCls} type="date" value={form.valid_to} onChange={e => setForm({ ...form, valid_to: e.target.value })} /></label>
        <label className="flex items-center gap-2 font-semibold text-sm">
          <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} /> Active
        </label>
        <div className="sm:col-span-3 grid sm:grid-cols-[1fr_auto] gap-3 items-start">
          <div className="space-y-2">
            <input className={inputCls} placeholder="Offer image URL (paste link, or upload below)" value={form.image_url?.startsWith('data:') ? '' : (form.image_url || '')} onChange={e => setForm({ ...form, image_url: e.target.value })} />
            <label className="block text-sm font-semibold">Upload offer image
              <input className={inputCls} type="file" accept="image/*" onChange={onImageFile} />
            </label>
            {form.image_url && <button type="button" className={ghostCls} onClick={() => setForm({ ...form, image_url: '' })}>Remove image</button>}
          </div>
          {form.image_url
            ? <img src={form.image_url} alt="Offer preview" className="w-56 h-32 object-cover rounded-xl border border-slate-200" />
            : <div className="w-56 h-32 rounded-xl border border-dashed border-slate-300 grid place-items-center text-slate-400 text-sm font-semibold">No image</div>}
        </div>
        <div className="flex gap-2">
          <button className={btnCls}>{editId ? 'Save changes' : 'Add offer'}</button>
          {editId && <button type="button" className={ghostCls} onClick={() => { setEditId(null); setForm(emptyOffer) }}>Cancel</button>}
        </div>
      </form>
      {!data ? <p>Loading…</p> : (
        <Table head={['Image', 'Code', 'Title', 'Discount', 'Validity', 'Active', '']}>
          {data.map(o => (
            <tr key={o.id}>
              <Td>{o.image_url ? <img src={o.image_url} alt={o.title} className="w-24 h-14 object-cover rounded-lg" /> : <span className="text-slate-400 text-xs font-semibold">No image</span>}</Td>
              <Td><b>{o.code}</b></Td><Td>{o.title}<br /><span className="text-slate-500">{o.description}</span></Td>
              <Td>{o.discount_percent}%</Td><Td>{o.valid_from} → {o.valid_to}</Td><Td>{o.is_active ? 'Yes' : 'No'}</Td>
              <Td className="whitespace-nowrap">
                <button className="text-brand font-bold mr-3" onClick={() => { setEditId(o.id); setForm({ ...emptyOffer, ...o }); window.scrollTo(0, 0) }}>Edit</button>
                <button className="text-red-600 font-bold" onClick={async () => { if (confirm(`Delete offer ${o.code}?`)) { await adminApi(`/api/admin/offers/${o.id}`, { method: 'DELETE' }); reload() } }}>Delete</button>
              </Td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  )
}

function Enquiries() {
  const { data, err, reload } = useLoad('/api/admin/enquiries')
  if (err) return <p className="text-red-600 font-semibold">{err}</p>
  if (!data) return <p>Loading…</p>
  if (!data.length) return <p className="bg-white rounded-2xl border p-6">No enquiries yet.</p>
  return (
    <Table head={['From', 'Subject / Message', 'Handled', '']}>
      {data.map(e => (
        <tr key={e.id} className={e.handled ? 'opacity-60' : ''}>
          <Td><b>{e.name}</b><br /><span className="text-slate-500">{e.email}<br />{e.phone}<br />{fmtDate(e.created_at)}</span></Td>
          <Td><b>{e.subject}</b><br />{e.message}</Td>
          <Td><input type="checkbox" checked={e.handled} onChange={async ev => { await adminApi(`/api/admin/enquiries/${e.id}`, { method: 'PATCH', body: { handled: ev.target.checked } }); reload() }} /></Td>
          <Td><button className="text-red-600 font-bold" onClick={async () => { if (confirm('Delete this enquiry?')) { await adminApi(`/api/admin/enquiries/${e.id}`, { method: 'DELETE' }); reload() } }}>Delete</button></Td>
        </tr>
      ))}
    </Table>
  )
}

function Vendors() {
  const { data, err, reload } = useLoad('/api/admin/vendor-applications')
  const act = async fn => { try { await fn(); reload() } catch (e) { alert(e.message) } }
  if (err) return <p className="text-red-600 font-semibold">{err}</p>
  if (!data) return <p>Loading…</p>
  if (!data.length) return <p className="bg-white rounded-2xl border p-6">No vendor applications yet.</p>
  return (
    <Table head={['Business', 'Contact', 'Message', 'Status', '']}>
      {data.map(v => (
        <tr key={v.id}>
          <Td><b>{v.business_name}</b><br /><span className="text-slate-500">{v.city} · {fmtDate(v.created_at)}</span></Td>
          <Td>{v.contact_name}<br /><span className="text-slate-500">{v.email}<br />{v.phone}</span></Td>
          <Td>{v.message}</Td>
          <Td><select className={inputCls} value={v.status} onChange={e => act(() => adminApi(`/api/admin/vendor-applications/${v.id}`, { method: 'PATCH', body: { status: e.target.value } }))}>
            {['pending', 'approved', 'rejected'].map(s => <option key={s} value={s}>{s}</option>)}</select></Td>
          <Td><button className="text-red-600 font-bold" onClick={() => confirm('Delete this application?') && act(() => adminApi(`/api/admin/vendor-applications/${v.id}`, { method: 'DELETE' }))}>Delete</button></Td>
        </tr>
      ))}
    </Table>
  )
}

const TABS = [
  ['dashboard', 'Dashboard'], ['bookings', 'Bookings & Tracking'], ['users', 'Users'],
  ['products', 'Shopza Products'], ['orders', 'Shopza Orders'], ['offers', 'Offers'],
  ['enquiries', 'Enquiries'], ['vendors', 'Vendor Applications'], ['seo', 'SEO pages'],
]

export function AdminPage() {
  const [authed, setAuthed] = useState(Boolean(getToken()))
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('dashboard')

  useEffect(() => { document.title = 'Admin | FlyMyCart' }, [])

  const login = async e => {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      const r = await adminApi('/api/admin/login', { method: 'POST', body: { password } })
      localStorage.setItem(KEY, r.access_token)
      setAuthed(true); setPassword('')
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const logout = () => { localStorage.removeItem(KEY); setAuthed(false) }

  if (!authed) return (
    <main className="min-h-[70vh] bg-slate-100 flex items-center justify-center px-4 py-16">
      <form onSubmit={login} className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 w-full max-w-sm">
        <h1 className="text-2xl font-black text-navy">FlyMyCart Admin</h1>
        <p className="text-sm text-slate-500 mt-1 mb-6">Enter the admin password to control bookings, tracking, products, orders, offers and more.</p>
        <label className="text-sm font-bold text-navy">Admin password</label>
        <input type="password" className={`${inputCls} mt-1`} value={password} autoFocus
          onChange={e => setPassword(e.target.value)} placeholder="••••••••••••" required />
        {err && <p className="text-red-600 font-semibold text-sm mt-3">{err}</p>}
        <button className={`${btnCls} w-full mt-5`} disabled={busy}>{busy ? 'Checking…' : 'Login'}</button>
      </form>
    </main>
  )

  return (
    <main className="min-h-[70vh] bg-slate-100 px-4 py-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 className="text-3xl font-black text-navy">Admin Panel</h1>
          <button className={ghostCls} onClick={logout}>Logout</button>
        </div>
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <nav className="flex lg:flex-col flex-wrap gap-2 lg:w-56 shrink-0">
            {TABS.map(([k, t]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`text-left rounded-xl px-4 py-2.5 font-bold text-sm ${tab === k ? 'bg-navy text-white' : 'bg-white border border-slate-200 text-navy'}`}>{t}</button>
            ))}
          </nav>
          <section className="flex-1 w-full min-w-0">
            <h2 className="text-xl font-extrabold text-navy mb-4">{TABS.find(([k]) => k === tab)[1]}</h2>
            {tab === 'dashboard' && <Dashboard go={setTab} />}
            {tab === 'bookings' && <Bookings />}
            {tab === 'users' && <Users />}
            {tab === 'products' && <Products />}
            {tab === 'orders' && <Orders />}
            {tab === 'offers' && <Offers />}
            {tab === 'enquiries' && <Enquiries />}
            {tab === 'vendors' && <Vendors />}
            {tab === 'seo' && <SeoPagesAdmin adminApi={adminApi} />}
          </section>
        </div>
      </div>
    </main>
  )
}
