import { ArrowRight, Banknote, Check, Gift, PackageCheck, Pencil, Plus, RotateCcw, ShieldCheck, ShoppingCart, Smartphone, Tag, Trash2, Truck, X, type LucideIcon } from 'lucide-react-native'
import { useRoute, type RouteProp } from '@react-navigation/native'
import React, { useEffect, useRef, useState } from 'react'
import { Alert, Linking, Modal, Platform, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'
import { api, ApiError, type Address, type Bill, type Order, type PayInfo, type Product, type StoreConfig } from '../api'
import { brand } from '../brand'
import { COUNTRIES, rupees, validPhone } from '../data'
import { useAction, useLoad } from '../hooks'
import { useNav, type Stack } from '../nav'
import { picture } from '../picture'
import { useStore, type CartLine } from '../store'
import { c } from '../theme'
import { Btn, Card, Chip, Empty, Field, Loading, Note, Pic, Row, Screen, Select, Stepper, T } from '../ui'

/* ---------- shared ---------- */
export const Thumb = ({ product, size }: { product?: Product; size?: number }) => <View style={{ width: size ?? '100%', aspectRatio: 1, borderRadius: size ? 10 : 0, overflow: 'hidden', backgroundColor: c.yellowSoft, alignItems: 'center', justifyContent: 'center' }}>
  <Pic source={picture(product?.image)} label={product?.name ?? ''} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} fallback={<Gift size={size ? 24 : 48} color={c.onYellow} />} /></View>
const sure = (title: string, yes: string, run: () => void) => {
  if (Platform.OS === 'web') { if (window.confirm(title)) run() } else Alert.alert(title, undefined, [{ text: 'No', style: 'cancel' }, { text: yes, style: 'destructive', onPress: run }])
}
const Link = ({ title, icon: I, onPress, tone = c.blue }: { title: string; icon?: LucideIcon; onPress: () => void; tone?: string }) =>
  <Pressable accessibilityRole="button" hitSlop={8} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36 }}>{I ? <I size={16} color={tone} /> : null}<T b color={tone}>{title}</T></Pressable>

/** The bill from the server. Keeps the last one on screen while a new one loads. */
function useBill(cart: CartLine[], country: string, coupon = '', option = '') {
  const [bill, setBill] = useState<Bill | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const [round, setRound] = useState(0)
  const key = JSON.stringify([cart.map(l => [l.product.id, l.qty]), country, coupon, option, round])
  useEffect(() => {
    if (!cart.length) return
    let on = true
    setBusy(true)
    const t = setTimeout(() => {
      api<Bill>('/api/shopza/summary', 'POST', { items: cart.map(l => ({ product_id: l.product.id, quantity: l.qty })), country, coupon, option })
        .then(x => { if (on) { setBill(x); setError('') } })
        .catch(e => { if (on) setError((e as ApiError).status === 404 ? 'The checkout is being updated. Try again in a few minutes.' : (e as Error).message) })
        .finally(() => { if (on) setBusy(false) })
    }, 200)
    return () => { on = false; clearTimeout(t) }
  }, [key])
  return { bill, error, busy, again: () => setRound(n => n + 1) }
}
const Cost = ({ name, value, green, big }: { name: string; value: string; green?: boolean; big?: boolean }) => <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', ...(big ? { borderTopWidth: 1, borderColor: c.line, paddingTop: 12 } : null) }}><T k={big ? 'h2' : 'body'} color={green ? c.green : undefined} style={{ flex: 1 }}>{name}</T><T k={big ? 'h2' : 'body'} b color={green ? c.green : big ? undefined : c.head}>{value}</T></Row>
function BillView({ x, busy }: { x: Bill | Order; busy?: boolean }) {
  const isBill = 'mrp' in x, off = isBill ? x.mrp - x.goods : 0, code = isBill ? x.coupon : x.coupon_code
  const settled = !isBill && (x.payment_status === 'paid' || x.status === 'cancelled')
  return <View style={{ gap: 8, opacity: busy ? 0.5 : 1 }}><Cost name={isBill ? `Price of ${x.items} ${x.items === 1 ? 'item' : 'items'}` : 'Products'} value={rupees(x.goods + off)} />{off > 0 ? <Cost green name="Product discount" value={`−${rupees(off)}`} /> : null}{x.discount > 0 ? <Cost green name={`Coupon ${code}`} value={`−${rupees(x.discount)}`} /> : null}
    <Cost name="Delivery charge" green={!x.shipping && !(isBill && x.delivery_error)} value={isBill && x.delivery_error ? 'Not available' : x.shipping ? rupees(x.shipping) : 'Free'} />{x.handling > 0 ? <Cost name="Handling charge" value={rupees(x.handling)} /> : null}<Cost big name={settled ? 'Total' : 'To pay'} value={rupees(x.total)} /></View>
}
function FreeBar({ goods, country }: { goods: number; country: string }) {
  const { data: s } = useLoad<StoreConfig>('/api/shopza/config')
  if (country !== 'India' || !s?.free_above || !s.fee) return null
  const left = s.free_above - goods
  return <View style={{ backgroundColor: c.greenSoft, borderRadius: 12, padding: 12, gap: 8 }}><T b color={c.head}>{left > 0 ? `Add ${rupees(left)} more for free delivery` : 'You get free delivery'}</T><View style={{ height: 6, borderRadius: 3, backgroundColor: c.line, overflow: 'hidden' }}><View style={{ height: 6, borderRadius: 3, backgroundColor: c.wa, width: `${Math.min(100, (goods / s.free_above) * 100)}%` }} /></View></View>
}
function Lines() {
  const { cart, setQty } = useStore()
  return <Card style={{ gap: 14 }}>{cart.map((l, i) => <Row key={l.product.id} style={{ alignItems: 'flex-start', ...(i ? { borderTopWidth: 1, borderColor: c.line, paddingTop: 14 } : null) }}><Thumb product={l.product} size={60} /><View style={{ flex: 1, gap: 4 }}><T k="h3">{l.product.name}</T>{l.product.unit ? <T k="small">{l.product.unit}</T> : null}<Row style={{ justifyContent: 'space-between' }}><Stepper name={l.product.name} value={l.qty} onChange={n => setQty(l.product, n)} /><T k="h3">{rupees(l.product.price * l.qty)}</T></Row></View></Row>)}</Card>
}
const Bottom = ({ children }: { children: React.ReactNode }) => { const inset = useSafeAreaInsets(); return <View style={{ padding: 12, paddingBottom: 12 + inset.bottom, backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line }}>{children}</View> }

/* ---------- cart ---------- */
export function Cart() {
  const nav = useNav()
  const { cart, cartTotal, lastCountry } = useStore()
  const { bill, error, busy, again } = useBill(cart, lastCountry)
  if (!cart.length) return <Screen><Empty icon={ShoppingCart} title="Your cart is empty" text="Add a product to start." action="Go to shop" onPress={() => nav.navigate('Main', { screen: 'Shop' })} /></Screen>
  return <View style={{ flex: 1, backgroundColor: c.bg }}><Screen bottom><FreeBar goods={cartTotal} country={lastCountry} /><Lines />
      <Card>{error ? <><Note tone="error">{error}</Note><Btn tone="plain" title="Try again" onPress={again} /></> : bill ? <><BillView x={bill} busy={busy} /><T k="small">Delivery to {lastCountry}. You choose the address next.</T></> : <Loading />}</Card></Screen>
    <Bottom><Btn icon={ArrowRight} title="Go to checkout" onPress={() => nav.navigate('Checkout')} /></Bottom></View>
}

/* ---------- checkout ---------- */
const Step = ({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) => <Card style={{ gap: 14 }}><Row><View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? c.wa : c.blueSoft }}>{done ? <Check size={18} strokeWidth={3} color="#fff" /> : <T b color={c.blue}>{n}</T>}</View><T k="h2" style={{ flex: 1 }}>{title}</T></Row>{children}</Card>
const Choice = ({ on, onPress, title, text, right, icon: I }: { on: boolean; onPress: () => void; title: string; text: string; right?: string; icon?: LucideIcon }) => <Pressable accessibilityRole="radio" accessibilityLabel={title} accessibilityState={{ checked: on }} onPress={onPress} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: on ? c.blue : c.line, backgroundColor: on ? c.blueSoft : c.card }}>
  <View style={{ width: 20, height: 20, marginTop: 2, borderRadius: 10, borderWidth: 2, borderColor: on ? c.blue : c.muted, alignItems: 'center', justifyContent: 'center' }}>{on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.blue }} /> : null}</View>{I ? <I size={20} color={c.blue} style={{ marginTop: 2 }} /> : null}<View style={{ flex: 1, gap: 2 }}><T b color={c.head}>{title}</T><T k="muted">{text}</T></View>{right ? <T b color={c.head}>{right}</T> : null}</Pressable>
const METHODS: Record<string, [string, string, LucideIcon]> = { online: ['UPI, card or net banking', 'Pay now in a secure Razorpay window.', Smartphone], cod: ['Cash on delivery', 'Pay the courier when the order arrives.', Banknote], later: ['Pay after we accept the order', 'We check stock and send you a payment request. We ship after you pay.', ShieldCheck] }
const NEW: Address = { label: 'Home', full_name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India', is_default: false }
const where = (a: Omit<Address, 'label' | 'is_default'>) => [a.line1, a.line2, a.city, a.state, a.pincode, a.country].filter(Boolean).join(', ')
function wrong(a: Address) {
  const digits = a.phone.replace(/\D/g, '')
  if (!a.full_name.trim()) return 'Enter the receiver name.'
  if (a.country === 'India' ? !validPhone(digits.slice(-10)) : digits.length < 7) return a.country === 'India' ? 'Enter a 10-digit Indian mobile number.' : 'Enter a phone number the courier can call.'
  if (a.country === 'India' ? !/^[1-9]\d{5}$/.test(a.pincode.trim()) : a.pincode.trim().length < 3) return a.country === 'India' ? 'Enter a 6-digit pincode.' : 'Enter the postal code.'
  if (a.line1.trim().length < 3) return 'Enter the house and street.'
  if (!a.city.trim()) return 'Enter the city.'
  return a.country === 'India' && !a.state.trim() ? 'Enter the state.' : ''
}
function AddressForm({ start, onSaved, onCancel }: { start: Address; onSaved: (a: Address) => void; onCancel?: () => void }) {
  const [a, setA] = useState(start)
  const { busy, error, setError, run } = useAction()
  const set = (k: keyof Address) => (v: string) => setA(old => ({ ...old, [k]: v }))
  const india = a.country === 'India'
  const save = () => {
    const bad = wrong(a)
    if (bad) return setError(bad)
    const { id, ...body } = a
    void run(async () => onSaved(await api<Address>(`/api/addresses${id ? `/${id}` : ''}`, id ? 'PUT' : 'POST', Object.fromEntries(Object.entries(body).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])))))
  }
  return <View style={{ gap: 14 }}><Select label="Country" value={a.country} options={[...new Set(['India', ...COUNTRIES, a.country])]} onChange={set('country')} placeholder="Select country" /><Field label={india ? 'Pincode' : 'Postal code'} value={a.pincode} onChangeText={set('pincode')} keyboardType={india ? 'number-pad' : 'default'} maxLength={12} autoComplete="postal-code" /><Field label="Receiver name" value={a.full_name} onChangeText={set('full_name')} maxLength={120} autoCapitalize="words" autoComplete="name" /><Field label="Phone number" value={a.phone} onChangeText={set('phone')} keyboardType="phone-pad" maxLength={20} autoComplete="tel" hint={india ? undefined : 'Start with the country code.'} />
    <Field label="House, building and street" value={a.line1} onChangeText={set('line1')} maxLength={255} autoComplete="street-address" /><Field label="Area or landmark (optional)" value={a.line2} onChangeText={set('line2')} maxLength={255} /><Field label="City" value={a.city} onChangeText={set('city')} maxLength={80} /><Field label={india ? 'State' : 'State or region'} value={a.state} onChangeText={set('state')} maxLength={80} />
    <Row>{['Home', 'Work', 'Other'].map(l => <Pressable key={l} accessibilityRole="button" accessibilityState={{ selected: a.label === l }} onPress={() => set('label')(l)} style={{ flex: 1, minHeight: 44, borderRadius: 99, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: a.label === l ? c.blue : c.line, backgroundColor: a.label === l ? c.blue : c.card }}><T b color={a.label === l ? c.onBlue : c.head}>{l}</T></Pressable>)}</Row>
    {error ? <Note tone="error">{error}</Note> : null}<Btn title="Save address" busy={busy} onPress={save} />{onCancel ? <Btn tone="plain" title="Cancel" onPress={onCancel} /> : null}</View>
}

/** Razorpay's own payment page inside the app. Card and UPI details go only to Razorpay. */
type Paid = { razorpay_payment_id: string; razorpay_signature: string }
function PayWindow({ pay, about, onDone }: { pay: PayInfo; about: string; onDone: (r: Paid | null, error?: string) => void }) {
  const inset = useSafeAreaInsets()
  const options = JSON.stringify({ key: pay.key, order_id: pay.order_id, amount: pay.amount, currency: pay.currency, name: pay.name || brand.shopName, description: about, prefill: pay.prefill, theme: { color: c.blue } }).replace(/</g, '\\u003c')
  const html = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#f8fafc"><script>const say=x=>window.ReactNativeWebView.postMessage(JSON.stringify(x));function start(){const o=${options};o.handler=r=>say({ok:r});o.modal={ondismiss:()=>say({closed:true})};new Razorpay(o).open()}</script><script src="https://checkout.razorpay.com/v1/checkout.js" onload="start()" onerror="say({failed:true})"></script>`
  return <Modal visible animationType="slide" onRequestClose={() => onDone(null)}><View style={{ flex: 1, paddingTop: inset.top, paddingBottom: inset.bottom, backgroundColor: '#f8fafc' }}><Row style={{ justifyContent: 'flex-end', padding: 10 }}><Pressable accessibilityRole="button" accessibilityLabel="Close payment" hitSlop={12} onPress={() => onDone(null)}><X color="#07122e" /></Pressable></Row>
    <WebView source={{ html, baseUrl: brand.imageBaseUrl }} originWhitelist={['*']} javaScriptEnabled domStorageEnabled setSupportMultipleWindows={false}
      onShouldStartLoadWithRequest={r => { if (/^(https?:|about:|data:|blob:)/i.test(r.url)) return true; Linking.openURL(r.url).catch(() => Alert.alert('This payment app is not on your phone. Choose another way to pay.')); return false }}
      onMessage={e => { try { const m = JSON.parse(e.nativeEvent.data); if (m.ok) onDone(m.ok); else onDone(null, m.failed ? 'The payment window did not load. Check your internet and try again.' : '') } catch { /* a message from another script */ } }} /></View></Modal>
}
const confirmPay = (id: number, r: Paid) => api<Order>(`/api/shopza/orders/${id}/paid`, 'POST', { razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature })

export function Checkout() {
  const nav = useNav()
  const { cart, clearCart, signedIn, user, lastCountry, setLastCountry } = useStore()
  const [book, setBook] = useState<Address[] | null>(null)
  const [at, setAt] = useState<number | undefined>()
  const [form, setForm] = useState<Address | null>(null)
  const [all, setAll] = useState(false)
  const [typed, setTyped] = useState('')
  const [coupon, setCoupon] = useState('')
  const [option, setOption] = useState('')
  const [method, setMethod] = useState('')
  const [order, setOrder] = useState<Order | null>(null)
  const { busy, error, setError, run } = useAction()
  const finished = useRef(false)
  const address = book?.find(a => a.id === at), country = address?.country ?? lastCountry
  const { bill, error: billError, busy: billBusy, again } = useBill(cart, country, coupon, option)
  const loadBook = () => { api<Address[]>('/api/addresses').then(list => { setBook(list); setAt((list.find(a => a.country === lastCountry) ?? list[0])?.id) }).catch(e => setError((e as Error).message)) }
  useEffect(() => { if (signedIn) loadBook(); else setBook(null) }, [signedIn])
  useEffect(() => { setOption('') }, [country])
  useEffect(() => { if (address) setLastCountry(address.country) }, [address?.country])
  useEffect(() => { if (bill && !bill.methods.includes(method)) setMethod(bill.methods[0]) }, [bill])
  const open = (o: Order, note?: string) => nav.replace('Order', { id: o.id, placed: true, note })
  if (order?.pay) return <PayWindow pay={order.pay} about={`Order #${order.id}`} onDone={(r, e) => { const o = order; setOrder(null); if (r) confirmPay(o.id, r).then(x => open(x)).catch(x => open(o, (x as Error).message)); else open(o, e) }} />
  if (finished.current) return <Screen><Loading /></Screen>
  if (!cart.length) return <Screen><Empty icon={ShoppingCart} title="Your cart is empty" text="Add a product to check out." action="Go to shop" onPress={() => nav.navigate('Main', { screen: 'Shop' })} /></Screen>
  const saved = (a: Address) => { setBook(b => (b?.some(x => x.id === a.id) ? b.map(x => (x.id === a.id ? a : x)) : [...(b ?? []), a])); setAt(a.id); setForm(null); setError('') }
  const remove = (a: Address) => sure(`Delete the address of ${a.full_name}?`, 'Delete', () => { api(`/api/addresses/${a.id}`, 'DELETE').then(() => { const left = (book ?? []).filter(x => x.id !== a.id); setBook(left); if (at === a.id) setAt(left[0]?.id) }).catch(e => setError((e as Error).message)) })
  const place = () => {
    if (!address || !bill) return setError('Add a delivery address first.')
    const bad = wrong(address)
    if (bad) { setForm(address); return setError(`Check the address. ${bad}`) }
    void run(async () => {
      const { id, label, is_default, ...to } = address
      try {
        const o = await api<Order>('/api/shopza/orders', 'POST', { items: cart.map(l => ({ product_id: l.product.id, quantity: l.qty })), address: to, payment_method: method, coupon: bill.coupon, option: bill.option, total: bill.total })
        finished.current = true // the order exists now, so the cart is finished even when the payment window is closed
        clearCart()
        if (o.pay) setOrder(o); else open(o)
      } catch (e) { if ((e as ApiError).status === 409) again(); if ((e as ApiError).status === 0) throw new Error('We could not reach the store. Look in My orders before you try again.'); throw e }
    })
  }
  const blank = { ...NEW, country: lastCountry, full_name: user?.name ?? '', phone: user?.phone ?? '' }
  const shown = all ? book ?? [] : address ? [address] : [], ready = signedIn && address && !form && bill && !bill.delivery_error && !bill.min_order && !billError && !billBusy
  return <View style={{ flex: 1, backgroundColor: c.bg }}><Screen bottom>
      <Step n={1} title="Account" done={signedIn}>{signedIn ? <T>{user ? `${user.name}, ${user.email}` : 'Signed in'}</T> : <><T k="muted">Your cart stays here.</T><Btn title="Sign in" onPress={() => nav.navigate('SignIn')} /><Btn tone="plain" title="Create an account" onPress={() => nav.navigate('SignUp')} /></>}</Step>
      <Step n={2} title="Delivery address" done={!!address && !form}>{!signedIn ? <T k="muted">Sign in first. Then you can pick or add an address.</T> : !book ? <Loading /> : form || !book.length ? <AddressForm key={form?.id ?? 'new'} start={form ?? blank} onSaved={saved} onCancel={book.length ? () => setForm(null) : undefined} />
        : <>{shown.map(a => <View key={a.id}><Choice on={a.id === at} onPress={() => { setAt(a.id); setAll(false) }} title={`${a.label}, ${a.full_name}`} text={`${where(a)}\n${a.phone}`} /><Row style={{ gap: 24, paddingLeft: 14 }}><Link title="Edit" icon={Pencil} onPress={() => setForm(a)} /><Link title="Delete" icon={Trash2} tone={c.red} onPress={() => remove(a)} /></Row></View>)}{book.length > 1 ? <Link title={all ? 'Show less' : `Change address (${book.length} saved)`} onPress={() => setAll(!all)} /> : null}<Link title="Add a new address" icon={Plus} onPress={() => setForm({ ...blank, country: 'India' })} /></>}</Step>
      <Step n={3} title="Delivery" done={!!address && !!bill?.option}>{bill?.delivery_error ? <Note tone="error">{bill.delivery_error}</Note> : bill ? <>{bill.options.map(o => <Choice key={o.id} icon={Truck} on={o.id === (bill.options.some(x => x.id === option) ? option : bill.option)} onPress={() => setOption(o.id)} title={o.name} text={`Arrives in ${o.transit.toLowerCase()} after dispatch`} right={o.price ? rupees(o.price) : 'Free'} />)}{country !== 'India' ? <T k="small">Parcel weight {bill.weight_kg} kg with packing. Customs in {country} can add duty.</T> : null}</> : billError ? null : <Loading />}</Step>
      <Step n={4} title="Payment">{bill ? bill.methods.map(m => METHODS[m] ? <Choice key={m} icon={METHODS[m][2]} on={method === m} onPress={() => setMethod(m)} title={METHODS[m][0]} text={METHODS[m][1]} /> : null) : billError ? null : <Loading />}</Step>
      <Lines />{bill ? <FreeBar goods={bill.goods - bill.discount} country={country} /> : null}
      <Card>{bill?.coupon ? <Row><Tag size={20} color={c.green} /><T b color={c.green} style={{ flex: 1 }}>{bill.coupon} saves {rupees(bill.discount)}</T><Link title="Remove" onPress={() => { setCoupon(''); setTyped('') }} /></Row> : <><Field label="Coupon code" value={typed} onChangeText={v => setTyped(v.toUpperCase())} autoCapitalize="characters" autoCorrect={false} maxLength={40} />{coupon && !billBusy && bill?.coupon_error ? <Note tone="error">{bill.coupon_error}</Note> : null}<Btn tone="plain" title="Apply coupon" disabled={!typed.trim()} onPress={() => { setCoupon(typed.trim()); again() }} /></>}</Card>
      <Card>{bill ? <BillView x={bill} busy={billBusy} /> : null}{billError ? <><Note tone="error">{billError}</Note><Btn tone="plain" title="Try again" onPress={again} /></> : null}{bill?.min_order ? <Note tone="warn">{`The smallest order is ${rupees(bill.min_order)}. Add more products.`}</Note> : null}</Card></Screen>
    <Bottom>{error ? <View style={{ marginBottom: 10 }}><Note tone="error">{error}</Note></View> : null}<Row><View><T k="small">To pay</T><T k="h2">{bill ? rupees(bill.total) : ''}</T></View><View style={{ flex: 1 }}><Btn title={method === 'online' ? 'Pay now' : 'Place order'} busy={busy} disabled={!ready} onPress={place} /></View></Row></Bottom></View>
}

/* ---------- orders ---------- */
const STEPS = [['placed', 'Order placed'], ['confirmed', 'Confirmed'], ['packed', 'Packed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']]
const STATUS: Record<string, string> = { ...Object.fromEntries(STEPS), awaiting_payment: 'Waiting for payment', cancelled: 'Cancelled' }
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const when = (s: string) => { const d = new Date(s), h = d.getHours(); return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` }
const paidText = (o: Order) => (o.status === 'cancelled' && o.payment_status === 'pending' ? 'Not charged' : o.payment_status === 'paid' ? 'Paid online' : o.payment_status === 'refunded' ? 'Refunded' : o.payment_method === 'cod' ? 'Cash on delivery' : o.payment_method === 'online' ? 'Not paid yet' : 'We will send a payment request')

export function Orders() {
  const nav = useNav()
  const { signedIn } = useStore()
  const { data, error, refreshing, reload } = useLoad<Order[]>('/api/shopza/orders', signedIn, true)
  const { data: products } = useLoad<Product[]>('/api/shopza/products')
  return <Screen refreshing={refreshing} onRefresh={reload}>{!signedIn ? <Empty title="Sign in first" text="Sign in to see your orders." action="Sign in" onPress={() => nav.navigate('SignIn')} /> : error && !data ? <><Note tone="error">{error}</Note><Btn title="Try again" onPress={reload} /></> : !data ? <Loading /> : !data.length ? <Empty icon={Gift} title="No orders yet" text="Products you order will appear here." action="Go to shop" onPress={() => nav.navigate('Main', { screen: 'Shop' })} />
    : data.map(o => <Pressable key={o.id} accessibilityRole="button" accessibilityLabel={`Order ${o.id}`} onPress={() => nav.navigate('Order', { id: o.id })}><Card><Row style={{ justifyContent: 'space-between' }}><T k="h3">Order #{o.id}</T><Chip label={STATUS[o.status] ?? o.status} bg={o.status === 'cancelled' ? c.redSoft : o.status === 'delivered' ? c.greenSoft : o.status === 'awaiting_payment' ? c.yellowSoft : c.blueSoft} /></Row><Row><Thumb product={products?.find(p => p.id === o.items[0]?.product_id)} size={52} /><View style={{ flex: 1 }}><T numberOfLines={2}>{o.items.map(i => i.product_name).join(', ')}</T><T k="small">{when(o.created_at)}</T></View><T k="h3">{rupees(o.total)}</T></Row></Card></Pressable>)}</Screen>
}
export function OrderScreen() {
  const nav = useNav()
  const { params } = useRoute<RouteProp<Stack, 'Order'>>()
  const { signedIn, setQty, cart } = useStore()
  const path = `/api/shopza/orders/${params.id}`
  const { data, error, refreshing, reload } = useLoad<Order>(path, signedIn, true)
  const { data: products } = useLoad<Product[]>('/api/shopza/products')
  const [pay, setPay] = useState<PayInfo | null>(null)
  const { busy, error: failed, setError, run } = useAction()
  if (!signedIn) return <Screen><Empty title="Sign in first" text="Sign in to see this order." action="Sign in" onPress={() => nav.navigate('SignIn')} /></Screen>
  if (!data) return <Screen>{error ? <><Note tone="error">{error}</Note><Btn title="Try again" onPress={reload} /></> : <Loading />}</Screen>
  const o = data, waiting = o.status === 'awaiting_payment', isNew = params.placed && o.status === 'placed', at = STEPS.findIndex(s => s[0] === o.status)
  const [I, color, title, text]: [LucideIcon, string, string, string] = waiting ? [Banknote, '#b45309', 'Payment is not complete', params.note || 'The order waits for you. We start when the payment arrives.'] : o.status === 'cancelled' ? [X, '#b91c1c', 'Order cancelled', o.payment_status === 'paid' ? 'We will send the money back to the way you paid.' : 'You have not been charged.'] : o.status === 'delivered' ? [PackageCheck, '#15803d', 'Delivered', 'Thank you for shopping with us.'] : [Check, '#15803d', isNew ? 'Order placed' : STATUS[o.status] ?? o.status, isNew ? 'Thank you. You can follow the order on this page.' : o.shipping_method ?? '']
  const again = () => { let n = 0; o.items.forEach(i => { const p = products?.find(x => x.id === i.product_id); if (p) { n++; setQty(p, (cart.find(l => l.product.id === p.id)?.qty ?? 0) + i.quantity) } }); if (n) nav.navigate('Cart'); else setError('These products are not in the store now.') }
  return <Screen refreshing={refreshing} onRefresh={reload}>
    {pay ? <PayWindow pay={pay} about={`Order #${o.id}`} onDone={(r, e) => { setPay(null); if (r) void run(async () => { await confirmPay(o.id, r); await reload() }); else if (e) setError(e); else void reload() }} /> : null}
    <Card style={{ alignItems: 'center', paddingVertical: 24 }}><View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}><I size={36} strokeWidth={3} color="#fff" /></View><T k="h1" style={{ textAlign: 'center' }}>{title}</T>{text ? <T style={{ textAlign: 'center' }}>{text}</T> : null}<T k="small">Order #{o.id}, {when(o.created_at)}</T>
      <View style={{ alignSelf: 'stretch', gap: 10 }}>{waiting ? <Btn title={`Pay ${rupees(o.total)}`} busy={busy} onPress={() => void run(async () => setPay((await api<Order>(`${path}/pay`, 'POST')).pay ?? null))} /> : null}<Btn tone="plain" icon={RotateCcw} title="Order again" onPress={again} />{failed ? <Note tone="error">{failed}</Note> : null}</View></Card>
    {!waiting && o.status !== 'cancelled' ? <Card style={{ gap: 0 }}><T k="h2" style={{ marginBottom: 16 }}>Order status</T>{STEPS.map(([k, t], i) => { const e = [...(o.events ?? [])].reverse().find(x => x.status === k), on = i <= at; return <View key={k} style={{ flexDirection: 'row', gap: 14, minHeight: i < STEPS.length - 1 ? 58 : 28 }}><View style={{ alignItems: 'center' }}><View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.wa : c.card, borderWidth: on ? 0 : 2, borderColor: c.line }}>{on ? <Check size={15} strokeWidth={3} color="#fff" /> : null}</View>{i < STEPS.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: i < at ? c.wa : c.line }} /> : null}</View><View style={{ flex: 1 }}><T b color={on ? c.head : c.muted}>{t}</T>{on && e ? <T k="small">{when(e.at)}</T> : null}</View></View> })}</Card> : null}
    <Card><T k="h2">Delivery</T>{o.address ? <><T b color={c.head}>{o.address.full_name}</T><T>{where(o.address)}</T><T>{o.address.phone}</T></> : <T>{o.delivery_country || 'We will ask you for the address.'}</T>}{o.shipping_method ? <T k="small">{o.shipping_method}</T> : null}</Card>
    <Card>{o.items.map(i => <Row key={i.product_id}><Thumb product={products?.find(p => p.id === i.product_id)} size={48} /><View style={{ flex: 1 }}><T b color={c.head}>{i.product_name}</T><T k="small">{i.quantity} x {rupees(i.unit_price)}</T></View><T b color={c.head}>{rupees(i.unit_price * i.quantity)}</T></Row>)}{o.goods ? <BillView x={o} /> : <Cost big name="Product total" value={rupees(o.total)} />}<Note>{paidText(o)}</Note>
      {['placed', 'awaiting_payment'].includes(o.status) ? <Btn tone="danger" title="Cancel this order" busy={busy} onPress={() => sure(`Cancel order #${o.id}?`, 'Cancel order', () => void run(async () => { await api(`${path}/cancel`, 'POST'); await reload() }))} /> : null}</Card></Screen>
}
