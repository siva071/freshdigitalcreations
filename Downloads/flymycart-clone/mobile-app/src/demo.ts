// In-memory stand-in for the backend. Only used when EXPO_PUBLIC_DEMO=1 (the browser preview).
import type { Address, Bill, Booking, Order, Product, Shipment, User } from './api'

const ZONE: Record<string, number> = { 'United Arab Emirates': 420, 'Saudi Arabia': 480, Qatar: 480, Singapore: 520, Malaysia: 520, 'United Kingdom': 680, 'United States': 780, Canada: 820, Australia: 860, 'New Zealand': 920 }
const EU = ['Germany', 'France', 'Netherlands', 'Ireland', 'Italy']
const products: Product[] = [
  { id: 1, name: 'Kaju Katli', brand: 'Sweets', tag: 'Signature', description: 'Thin cashew sweet.', price: 127, mrp: 134, image: '/images/kaju-katli.webp', rating: '' },
  { id: 2, name: 'Motichoor Laddu', brand: 'Sweets', tag: 'Festive', description: 'Soft laddu made with ghee.', price: 450, mrp: 500, image: '/images/sweets-box.webp', rating: '' },
  { id: 3, name: 'Mysore Pak', brand: 'Sweets', tag: 'Traditional', description: 'Rich gram flour and ghee sweet.', price: 150, mrp: 200, image: '/images/festive.webp', rating: '' },
  { id: 4, name: 'Ghee Laddu', brand: 'Sweets', tag: 'Classic', description: 'Round laddu with a strong ghee taste.', price: 78, mrp: 82, image: '/images/ghee-laddu.webp', rating: '' },
]
let user: User | null = null
const bookings: Booking[] = []
const orders: Order[] = []
let addresses: Address[] = []

function quote(s: Shipment) {
  const dim = s.length_cm && s.width_cm && s.height_cm ? (s.length_cm * s.width_cm * s.height_cm) / 5000 : 0
  const kg = Math.max(s.weight_kg, dim, 0.5)
  const rate = s.shipment_type === 'domestic' ? 90 : EU.includes(s.destination_country) ? 720 : ZONE[s.destination_country] ?? 750
  const rows: [string, string, number][] = s.shipment_type === 'domestic'
    ? [['Blue Dart', '1-3 Days', 1.15], ['Delhivery', '2-4 Days', 1]]
    : [['DHL Express', '2-4 Days', 1.18], ['FedEx Priority', '3-5 Days', 1.08], ['UPS Worldwide', '3-5 Days', 1], ['Aramex Priority', '2-4 Days', 0.94]]
  return { note: 'Estimate only.', chargeable_weight_kg: +kg.toFixed(2), dimensional_weight_kg: +dim.toFixed(2), quotes: rows.map(([carrier, transit, m]) => ({ carrier, transit, price: Math.round(kg * rate * m) })) }
}

export async function demoApi(path: string, method: string, body: any, token: string | null): Promise<unknown> {
  await new Promise(r => setTimeout(r, 250))
  const fail = (m: string) => { throw new Error(m) }
  const now = new Date().toISOString()
  if (path === '/api/auth/signup' || path === '/api/auth/login') {
    user = { id: 1, name: body.name || user?.name || 'Preview User', email: body.email, phone: body.phone || user?.phone || '', is_admin: false }
    return { access_token: 'preview', user }
  }
  if (path === '/api/auth/me') {
    if (!token || !user) fail('Please sign in to continue.')
    if (method === 'PUT') user = { ...user!, ...body }
    return user
  }
  if (path === '/api/rates/quote') return quote(body)
  if (path === '/api/bookings') {
    if (method === 'GET') return bookings
    const q = quote(body)
    const b: Booking = {
      ...body, id: bookings.length + 1, awb: 'GBC' + Date.now(), chargeable_weight_kg: q.chargeable_weight_kg, status: 'booked', created_at: now,
      estimated_price: q.quotes.find(x => x.carrier === body.carrier)?.price ?? 0,
      events: [{ status: 'booked', description: 'Shipment booked & AWB generated', location: 'Bengaluru, India', created_at: now }, { status: 'pickup_scheduled', description: 'Our team will call you to schedule the pickup', location: 'Bengaluru, India', created_at: now }],
    }
    bookings.unshift(b)
    return b
  }
  if (path.startsWith('/api/track/')) return bookings.find(b => b.awb === path.slice(11)) ?? fail('No shipment found for this AWB number.')
  if (path === '/api/shopza/products') return products
  const bill = (b: any): Bill => {
    const lines = b.items.map((l: any) => ({ p: products.find(x => x.id === l.product_id)!, n: l.quantity }))
    const goods = lines.reduce((t: number, l: any) => t + l.p.price * l.n, 0), mrp = lines.reduce((t: number, l: any) => t + l.p.mrp * l.n, 0), shipping = goods >= 499 ? 0 : 49
    return { items: lines.reduce((t: number, l: any) => t + l.n, 0), mrp, goods, discount: 0, coupon: '', coupon_error: b.coupon ? 'This coupon code is not correct.' : '', options: [{ id: 'standard', name: 'Standard delivery', transit: '2 to 5 days', price: shipping }], option: 'standard', shipping, delivery_error: '', handling: 0, total: goods + shipping, weight_kg: 1, min_order: 0, methods: ['cod'] }
  }
  if (path === '/api/shopza/config') return { fee: 49, free_above: 499, eta: '2 to 5 days', handling: 0, min_order: 0, cod: true, cod_limit: 5000, online: false }
  if (path === '/api/shopza/summary') return bill(body)
  if (path.startsWith('/api/addresses')) {
    const id = Number(path.split('/')[3])
    if (method === 'GET') return addresses
    if (method === 'DELETE') { addresses = addresses.filter(x => x.id !== id); return null }
    const a: Address = { ...body, id: id || Date.now() }
    addresses = id ? addresses.map(x => (x.id === id ? a : x)) : [...addresses, a]
    return a
  }
  if (path.startsWith('/api/shopza/orders')) {
    const [, , , , id, step] = path.split('/')
    if (id) { const o = orders.find(x => x.id === Number(id)) ?? fail('Order not found.')!; if (step === 'cancel') { o.status = 'cancelled'; o.events = [...(o.events ?? []), { status: 'cancelled', at: now }] } return { ...o } }
    if (method === 'GET') return orders
    const b = bill(body)
    const o: Order = { id: orders.length + 1, total: b.total, goods: b.goods, discount: 0, coupon_code: '', shipping: b.shipping, shipping_method: 'Standard delivery, 2 to 5 days', handling: 0, status: 'placed', payment_status: 'pending', payment_method: body.payment_method, delivery_country: body.address.country, address: body.address, events: [{ status: 'placed', at: now }], created_at: now, items: body.items.map((l: any) => { const p = products.find(x => x.id === l.product_id)!; return { product_id: p.id, product_name: p.name, unit_price: p.price, quantity: l.quantity } }) }
    orders.unshift(o)
    return o
  }
  if (path === '/api/seo-pages') return []
  if (path === '/api/offers') return [{ id: 1, code: 'SAMPLE10', title: 'New customer offer', description: 'Offers you add in the admin panel appear here.', discount_percent: 10, valid_from: '', valid_to: '' }]
  return { message: 'Received. This is a preview, so nothing was sent.' }
}
