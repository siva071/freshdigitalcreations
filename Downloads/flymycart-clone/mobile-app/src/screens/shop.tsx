import * as Clipboard from 'expo-clipboard'
import { Copy, Gift, Plus, Search, ShoppingCart } from 'lucide-react-native'
import React, { useEffect, useState } from 'react'
import { Image, Pressable, View, type ImageSourcePropType } from 'react-native'
import { api, type Order, type Product } from '../api'
import { brand } from '../brand'
import { COUNTRIES, day, rupees, SHOP_BRANDS, statusLabel, validPhone } from '../data'
import { useAction, useLoad } from '../hooks'
import { contact, useNav } from '../nav'
import { photo, picture } from '../picture'
import { useStore } from '../store'
import { c } from '../theme'
import { Btn, Card, Chip, Empty, Field, Head, Label, Loading, Note, Pic, Row, Screen, Select, Shelf, Stepper, T } from '../ui'

const COLLECTIONS: [string, ImageSourcePropType][] = [['Ethnic wear', photo.ethnic], ['Gifts and decor', photo.decor], ['Pooja items', photo.pooja], ['Pickles', photo.pickles], ['Sweets and snacks', photo.snacks], ['Kitchen', photo.kitchen], ['Diwali', photo.diwali], ['Holi', photo.holi], ['Golu dolls', photo.golu], ['Christmas', photo.christmas], ['New Year', photo.newyear]]
const Thumb = ({ product, size }: { product: Product; size?: number }) => <View style={{ width: size ?? '100%', aspectRatio: 1, borderRadius: size ? 10 : 0, overflow: 'hidden', backgroundColor: c.yellowSoft, alignItems: 'center', justifyContent: 'center' }}>
  <Pic source={picture(product.image)} label={product.name} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} fallback={<Gift size={size ? 24 : 48} color={c.onYellow} />} /></View>

export function Shop() {
  const nav = useNav()
  const { cart, setQty, cartCount, cartTotal, syncCart } = useStore()
  const { data, error, refreshing, reload } = useLoad<Product[]>('/api/shopza/products')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [copied, setCopied] = useState(false)
  const cats = [...new Set((data ?? []).map(p => p.category || '').filter(Boolean))]
  useEffect(() => { if (data) syncCart(data) }, [data])
  const shown = (data ?? []).filter(p => !cat || p.category === cat).filter(p => `${p.name} ${p.brand} ${p.tag} ${p.category ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Screen bottom flush refreshing={refreshing} onRefresh={reload}>
        <Image source={photo.taste} accessibilityLabel="Indian sweets and snacks" style={{ width: '100%', height: 210 }} />
        <View style={{ padding: 16, gap: 28 }}>
          <View style={{ gap: 12 }}><T k="h1">A taste of India, packed for your door</T><Field label="Search the shop" value={q} onChangeText={setQ} placeholder="Laddu, rice, saree..." />
            {cats.length > 1 ? <Shelf>{['', ...cats].map(n => <Pressable key={n} accessibilityRole="button" accessibilityState={{ selected: cat === n }} onPress={() => setCat(n)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 99, borderWidth: 1, borderColor: cat === n ? c.blue : c.line, backgroundColor: cat === n ? c.blue : c.card }}><T b color={cat === n ? c.onBlue : c.head}>{n || 'All'}</T></Pressable>)}</Shelf> : null}</View>
          {error && !data ? <><Note tone="error">{error}</Note><Btn title="Try again" onPress={reload} /></> : !data ? <Loading /> : !shown.length ? <Empty icon={Search} title="Not in the shop yet" text="Ask us to buy it in India for you." action="Ask us" onPress={() => contact(nav, 'Buy for me', `Hi ${brand.shopName}, please buy this for me: ${q}`)} /> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 }}>{shown.map(p => {
            const qty = cart.find(l => l.product.id === p.id)?.qty ?? 0
            const off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0
            return <Label key={p.id} style={{ width: '48%' }}><Thumb product={p} />{off ? <View style={{ position: 'absolute', top: 8, left: 8 }}><Chip label={`${off}% off`} bg={c.yellow} /></View> : null}
              <View style={{ padding: 12, gap: 8, flex: 1, justifyContent: 'space-between' }}><View style={{ gap: 2 }}><T k="h3" numberOfLines={2}>{p.name}</T>{p.unit || p.description ? <T k="small" numberOfLines={2}>{p.unit || p.description}</T> : null}{p.left ? <T k="small" b color={c.red}>Only {p.left} left</T> : null}
                <Row style={{ gap: 6, flexWrap: 'wrap' }}><T k="h2">{rupees(p.price)}</T>{off ? <T k="small" style={{ textDecorationLine: 'line-through' }}>{rupees(p.mrp)}</T> : null}</Row></View>
                {qty ? <Stepper name={p.name} value={qty} onChange={n => setQty(p, n)} /> : <Btn title="Add" icon={Plus} onPress={() => setQty(p, 1)} />}</View></Label>
          })}</View>
          <View style={{ gap: 12 }}><Head title="We can also find you" /><Shelf>{COLLECTIONS.map(([n, src]) => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Ask about ${n}`} onPress={() => contact(nav, n, `Hi ${brand.shopName}, I want ${n} products shipped.`)} style={{ width: 168, gap: 6 }}><Image source={src} style={{ width: 168, height: 112, borderRadius: 14 }} /><T k="h3">{n}</T></Pressable>)}</Shelf></View>
          <View style={{ gap: 12 }}><Head title="Brands we buy from" /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{SHOP_BRANDS.map(n => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Ask about ${n}`} onPress={() => contact(nav, n, `Hi ${brand.shopName}, I want to shop from ${n}.`)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 10, backgroundColor: c.card }}><T b>{n}</T></Pressable>)}</View></View>
          {brand.shopAddress ? <Card style={{ backgroundColor: c.navy, gap: 12, padding: 20 }}><T k="h2" color="#fff">Shopping online in India? Send it to us.</T><T color={c.onNavy}>Use our address at checkout on any Indian site. We pack your orders together and ship them to you.</T>
            <T color="#fff" b selectable>{brand.shopAddress}{brand.phone ? `, ${brand.phone}` : ''}</T>
            <Btn tone="yellow" icon={Copy} title={copied ? 'Address copied' : 'Copy address'} onPress={() => { Clipboard.setStringAsync(`${brand.shopAddress}, ${brand.phone}`).then(() => setCopied(true)).catch(() => {}) }} /></Card> : null}
        </View>
      </Screen>
      {cartCount ? <View style={{ padding: 12, backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line }}><Btn tone="yellow" icon={ShoppingCart} title={`View cart (${cartCount})  ${rupees(cartTotal)}`} onPress={() => nav.navigate('Cart')} /></View> : null}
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
  if (done) return <Screen><Empty title={`Order #${done.id} placed`} icon={ShoppingCart} text={`Product total ${rupees(done.total)}. Our team will confirm stock, shipping cost and how to pay. You have not been charged.`} action="See my orders" onPress={() => nav.replace('Orders')} />
    <Btn tone="plain" title="Ask about this order" onPress={() => contact(nav, `Order #${done.id}`, `Hi, I placed order #${done.id}. Please confirm the price, shipping and payment.`)} /></Screen>
  if (!cart.length) return <Screen><Empty icon={ShoppingCart} title="Your cart is empty" text="Add a product to start." action="Go to shop" onPress={() => nav.navigate('Main', { screen: 'Shop' })} /></Screen>
  return (
    <Screen>
      {cart.map(l => <Card key={l.product.id}><Row><Thumb product={l.product} size={56} /><View style={{ flex: 1 }}><T k="h3">{l.product.name}</T><T k="muted">{rupees(l.product.price)} each</T></View><T k="h3">{rupees(l.product.price * l.qty)}</T></Row>
        <Row style={{ justifyContent: 'space-between' }}><T k="muted">Quantity</T><Stepper name={l.product.name} value={l.qty} onChange={n => setQty(l.product, n)} /></Row></Card>)}
      <Card><Row style={{ justifyContent: 'space-between' }}><T k="h2">Product total</T><T k="price">{rupees(cartTotal)}</T></Row><T k="small">Shipping is extra. We confirm it before you pay.</T></Card>
      {!signedIn ? <Card><T k="h2">Sign in to order</T><T k="muted">Your cart will stay here.</T><Btn title="Sign in" onPress={() => nav.navigate('SignIn')} /><Btn tone="plain" title="Create an account" onPress={() => nav.navigate('SignUp')} /></Card>
        : <Card style={{ gap: 16 }}><T k="h2">Deliver to</T>
          <Field label="Receiver name" value={name} onChangeText={setName} maxLength={120} autoCapitalize="words" />
          <Select label="Country" value={country} options={['India', ...COUNTRIES]} onChange={setCountry} placeholder="Select country" />
          <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={20} hint="Add the country code for numbers outside India." />
          <Field label="Full address" value={address} onChangeText={setAddress} multiline placeholder="House, street, city, state, postcode" />
          {error ? <Note tone="error">{error}</Note> : null}
          <Btn title="Place order" busy={busy} onPress={submit} /></Card>}
    </Screen>
  )
}

export function Orders() {
  const nav = useNav()
  const { signedIn } = useStore()
  const { data, error, refreshing, reload } = useLoad<Order[]>('/api/shopza/orders', signedIn, true)
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      {!signedIn ? <Empty title="Sign in first" text="Sign in to see your orders." action="Sign in" onPress={() => nav.navigate('SignIn')} />
        : error && !data ? <><Note tone="error">{error}</Note><Btn title="Try again" onPress={reload} /></> : !data ? <Loading />
          : !data.length ? <Empty icon={Gift} title="No orders yet" text="Products you order will appear here." action="Go to shop" onPress={() => nav.navigate('Main', { screen: 'Shop' })} />
            : data.map(o => <Card key={o.id}><Row style={{ justifyContent: 'space-between' }}><T k="h3">Order #{o.id}</T><Chip label={statusLabel(o.status)} /></Row>
              {o.items.map(i => <Row key={i.product_id} style={{ justifyContent: 'space-between' }}><T k="muted" style={{ flex: 1 }}>{i.product_name} × {i.quantity}</T><T k="muted">{rupees(i.unit_price * i.quantity)}</T></Row>)}
              <Row style={{ justifyContent: 'space-between' }}><T k="small">{day(o.created_at)}, payment {statusLabel(o.payment_status).toLowerCase()}</T><T k="h3">{rupees(o.total)}</T></Row></Card>)}
    </Screen>
  )
}
