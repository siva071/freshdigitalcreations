import { Gift, Search, ShoppingCart } from 'lucide-react-native'
import React, { useEffect, useState } from 'react'
import { Image, View } from 'react-native'
import { api, type Order, type Product } from '../api'
import { brand } from '../brand'
import { COUNTRIES, day, rupees, statusLabel, validPhone } from '../data'
import { useAction, useLoad } from '../hooks'
import { contact, useNav } from '../nav'
import { useStore } from '../store'
import { c } from '../theme'
import { Btn, Card, Chip, Empty, Field, Loading, Note, Row, Screen, Select, Stepper, T } from '../ui'

const picture = (p: string) => (/^https:\/\//.test(p) ? p : p.startsWith('/') && brand.imageBaseUrl ? brand.imageBaseUrl.replace(/\/$/, '') + p : '')
function Pic({ product, size }: { product: Product; size: number }) {
  const [bad, setBad] = useState(false)
  const uri = picture(product.image)
  return uri && !bad ? <Image source={{ uri }} accessibilityLabel={product.name} onError={() => setBad(true)} style={{ width: size, height: size, borderRadius: 12, backgroundColor: c.amberSoft }} />
    : <View style={{ width: size, height: size, borderRadius: 12, backgroundColor: c.amberSoft, alignItems: 'center', justifyContent: 'center' }}><Gift size={size * 0.4} color="#a16207" /></View>
}

export function Shop() {
  const nav = useNav()
  const { cart, setQty, cartCount, cartTotal, syncCart } = useStore()
  const { data, error, refreshing, reload } = useLoad<Product[]>('/api/shopza/products')
  const [q, setQ] = useState('')
  useEffect(() => { if (data) syncCart(data) }, [data])
  const shown = (data ?? []).filter(p => `${p.name} ${p.brand} ${p.tag}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen bottom refreshing={refreshing} onRefresh={reload}>
        <View style={{ gap: 4 }}><T k="h1">Indian products, shipped to you</T><T k="muted">We pack your order in India and send it to your address.</T></View>
        <Field label="Search products" value={q} onChangeText={setQ} placeholder="Product or brand" />
        {error ? <><Note tone="error">{error}</Note><Btn title="Try again" onPress={reload} /></> : !data ? <Loading /> : !shown.length ? <Empty title="Nothing found" text="Try another word, or ask us to buy it for you." /> : null}
        {shown.map(p => {
          const qty = cart.find(l => l.product.id === p.id)?.qty ?? 0
          const off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0
          return <Card key={p.id}><Row style={{ alignItems: 'flex-start' }}><Pic product={p} size={92} />
            <View style={{ flex: 1, gap: 3 }}>{p.tag ? <Chip label={p.tag} bg={c.yellow} /> : null}<T k="h3">{p.name}</T><T k="small">{p.description}</T>
              <Row style={{ gap: 6, flexWrap: 'wrap' }}><T k="price">{rupees(p.price)}</T>{off ? <><T k="small" style={{ textDecorationLine: 'line-through' }}>{rupees(p.mrp)}</T><T k="small" color={c.green} style={{ fontWeight: '700' }}>{off}% off</T></> : null}</Row></View></Row>
            {qty ? <Row style={{ justifyContent: 'space-between' }}><T k="muted">In your cart</T><Stepper name={p.name} value={qty} onChange={n => setQty(p, n)} /></Row> : <Btn title="Add to cart" onPress={() => setQty(p, 1)} />}</Card>
        })}
        <Card><T k="h2">Cannot find it?</T><T k="muted">Tell us the product or brand. We buy it in India, pack it and ship it to you.</T>
          <Btn tone="navy" icon={Search} title="Ask us to buy it" onPress={() => contact(nav, 'Buy for me', 'Hi, please buy this product in India for me: ')} /></Card>
      </Screen>
      {cartCount ? <View style={{ padding: 12, backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line }}><Btn tone="yellow" icon={ShoppingCart} title={`View cart · ${cartCount} · ${rupees(cartTotal)}`} onPress={() => nav.navigate('Cart')} /></View> : null}
    </View>
  )
}

export function Cart() {
  const nav = useNav()
  const { cart, cartTotal, setQty, clearCart, signedIn, user } = useStore()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [country, setCountry] = useState('')
  const [address, setAddress] = useState('')
  const [done, setDone] = useState<Order | null>(null)
  const { busy, error, setError, run } = useAction()
  useEffect(() => { if (user) { setName(n => n || user.name); setPhone(p => p || user.phone) } }, [user])
  const submit = () => {
    if (!name.trim()) return setError('Enter the receiver name.')
    const indian = country === 'India'
    const d = phone.replace(/\D/g, '')
    if (!country) return setError('Select the delivery country.')
    if (indian ? !validPhone(d.slice(-10)) : d.length < 7) return setError('Enter a phone number the carrier can call.')
    if (address.trim().length < 10) return setError('Enter the full delivery address.')
    void run(async () => {
      const order = await api<Order>('/api/shopza/orders', 'POST', { items: cart.map(l => ({ product_id: l.product.id, quantity: l.qty })), payment_method: 'whatsapp', delivery_country: country, note: `Deliver to: ${name.trim()}, ${phone.trim()}, ${address.trim()}` })
      setDone(order); clearCart()
    })
  }
  if (done) return <Screen><Empty title={`Order #${done.id} placed`} text={`Product total ${rupees(done.total)}. Our team will confirm stock, shipping cost and how to pay. You have not been charged.`} action="See my orders" onPress={() => nav.replace('Orders')} />
    <Btn tone="plain" title="Ask about this order" onPress={() => contact(nav, `Order #${done.id}`, `Hi, I placed order #${done.id}. Please confirm the price, shipping and payment.`)} /></Screen>
  if (!cart.length) return <Screen><Empty title="Your cart is empty" text="Add a product to start." action="Go to shop" onPress={() => nav.navigate('Main', { screen: 'Shop' })} /></Screen>
  return (
    <Screen>
      {cart.map(l => <Card key={l.product.id}><Row><Pic product={l.product} size={56} /><View style={{ flex: 1 }}><T k="h3">{l.product.name}</T><T k="muted">{rupees(l.product.price)} each</T></View><T k="h3">{rupees(l.product.price * l.qty)}</T></Row>
        <Row style={{ justifyContent: 'space-between' }}><T k="muted">Quantity</T><Stepper name={l.product.name} value={l.qty} onChange={n => setQty(l.product, n)} /></Row></Card>)}
      <Card><Row style={{ justifyContent: 'space-between' }}><T k="h2">Product total</T><T k="price">{rupees(cartTotal)}</T></Row><T k="small">Shipping is extra. We confirm it before you pay.</T></Card>
      {!signedIn ? <Card><T k="h2">Sign in to order</T><T k="muted">Your cart will stay here.</T><Btn title="Sign in" onPress={() => nav.navigate('SignIn')} /><Btn tone="plain" title="Create an account" onPress={() => nav.navigate('SignUp')} /></Card>
        : <Card style={{ gap: 16 }}><T k="h2">Deliver to</T>
          <Field label="Receiver name *" value={name} onChangeText={setName} maxLength={120} autoCapitalize="words" />
          <Select label="Country *" value={country} options={['India', ...COUNTRIES]} onChange={setCountry} placeholder="Select country" />
          <Field label="Phone number *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={20} hint="Add the country code for numbers outside India." />
          <Field label="Full address *" value={address} onChangeText={setAddress} multiline placeholder="House, street, city, state, postcode" />
          {error ? <Note tone="error">{error}</Note> : null}
          <Btn title="Place order" busy={busy} onPress={submit} /></Card>}
    </Screen>
  )
}

export function Orders() {
  const nav = useNav()
  const { signedIn } = useStore()
  const { data, error, refreshing, reload } = useLoad<Order[]>('/api/shopza/orders', signedIn)
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      {!signedIn ? <Empty title="Sign in first" text="Sign in to see your orders." action="Sign in" onPress={() => nav.navigate('SignIn')} />
        : error ? <><Note tone="error">{error}</Note><Btn title="Try again" onPress={reload} /></> : !data ? <Loading />
          : !data.length ? <Empty title="No orders yet" text="Products you order will appear here." action="Go to shop" onPress={() => nav.navigate('Main', { screen: 'Shop' })} />
            : data.map(o => <Card key={o.id}><Row style={{ justifyContent: 'space-between' }}><T k="h3">Order #{o.id}</T><Chip label={statusLabel(o.status)} /></Row>
              {o.items.map(i => <Row key={i.product_id} style={{ justifyContent: 'space-between' }}><T k="muted" style={{ flex: 1 }}>{i.product_name} × {i.quantity}</T><T k="muted">{rupees(i.unit_price * i.quantity)}</T></Row>)}
              <Row style={{ justifyContent: 'space-between' }}><T k="small">{[day(o.created_at), o.delivery_country].filter(Boolean).join(' · ')} · payment {statusLabel(o.payment_status).toLowerCase()}</T><T k="h3">{rupees(o.total)}</T></Row></Card>)}
    </Screen>
  )
}
