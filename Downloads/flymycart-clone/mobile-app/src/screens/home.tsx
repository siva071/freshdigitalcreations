import { ArrowRight, ChevronDown, ChevronUp, Gift, MapPinned, MessageCircle, PackageSearch, Phone, Truck } from 'lucide-react-native'
import React, { useState } from 'react'
import { Image, Linking, Pressable, View, type ImageSourcePropType } from 'react-native'
import { api, type Booking, type Offer, type Product, type QuoteResult, type Shipment } from '../api'
import { POSTS, postPhoto } from '../blog'
import { brand } from '../brand'
import { CARRIERS, CATEGORIES, COUNTRIES, FAQS, rupees } from '../data'
import { useAction, useLoad } from '../hooks'
import { contact, useNav } from '../nav'
import { photo, picture } from '../picture'
import { useStore } from '../store'
import { c, f } from '../theme'
import { Btn, Card, Head, Label, Note, Perforation, Pic, Progress, RouteLine, routeOf, Row, Screen, Select, Shelf, Stepper, T } from '../ui'

export function Home() {
  const nav = useNav()
  const { user, signedIn } = useStore()
  const [country, setCountry] = useState('United States')
  const [category, setCategory] = useState('')
  const [weight, setWeight] = useState(2)
  const { busy, error, setError, run } = useAction()
  const bookings = useLoad<Booking[]>('/api/bookings', signedIn, true)
  const products = useLoad<Product[]>('/api/shopza/products')
  const offers = useLoad<Offer[]>('/api/offers')
  const active = signedIn ? (bookings.data ?? []).find(b => b.status !== 'delivered') : undefined
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const live = (offers.data ?? []).filter(o => (!o.valid_to || o.valid_to >= today) && o.valid_from <= today)

  const quote = () => {
    if (!category) return setError('Choose what is inside the parcel.')
    const shipment: Shipment = { shipment_type: 'international', destination_country: country, category, weight_kg: weight, pickup_pincode: '', delivery_pincode: '', length_cm: null, width_cm: null, height_cm: null }
    void run(async () => nav.navigate('Results', { shipment, result: await api<QuoteResult>('/api/rates/quote', 'POST', shipment) }))
  }
  return (
    <Screen bottom flush>
      <View style={{ backgroundColor: c.navy, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 18, gap: 4 }}>
        {user ? <T color={c.onNavy}>Hello, {user.name.split(' ')[0]}</T> : null}
        <T k="h1" color="#fff">Where in the world is your parcel going?</T>
      </View>
      <View style={{ height: 250, overflow: 'hidden', backgroundColor: '#c9a347' }}><Image source={photo.hero} accessibilityLabel="FlyMyCart courier holding a parcel" resizeMode="cover" style={{ width: '100%', height: 300 }} /></View>

      <View style={{ paddingHorizontal: 16, marginTop: -58, gap: 28 }}>
        <Label>
          <Select label="Destination country" value={country} options={COUNTRIES} onChange={setCountry} placeholder="Select country">
            <View style={{ padding: 16, paddingBottom: 6 }}><RouteLine air stops={routeOf({ destination_country: country })} />
              <Row style={{ gap: 4, justifyContent: 'flex-end' }}><T b color={c.blue}>Change country</T><ChevronDown size={18} color={c.blue} /></Row></View>
          </Select>
          <Perforation />
          <View style={{ padding: 16, paddingTop: 8, gap: 16 }}>
            <Select label="What is inside?" value={category} options={CATEGORIES} onChange={v => { setCategory(v); setError('') }} placeholder="Choose a category" />
            <Row style={{ justifyContent: 'space-between' }}><T b style={{ flexShrink: 1 }}>Weight, roughly</T><Stepper name="weight" unit="kg" value={weight} min={1} max={70} onChange={setWeight} /></Row>
            {error ? <Note tone="error">{error}</Note> : null}
            <Btn title="See prices" busy={busy} onPress={quote} />
          </View>
        </Label>

        {active ? <View style={{ gap: 12 }}><Head title="Your parcel" action="All bookings" onPress={() => nav.navigate('Bookings')} />
          <Pressable accessibilityRole="button" accessibilityLabel={`Track ${active.awb}`} onPress={() => nav.navigate('Main', { screen: 'Track', params: { awb: active.awb } })}><Card><Progress status={active.status} /><T k="muted">{active.awb} with {active.carrier}</T></Card></Pressable></View> : null}

        <View style={{ flexDirection: 'row', gap: 12, height: 232 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${brand.shopName}, buy from India`} onPress={() => nav.navigate('Main', { screen: 'Shop' })} style={{ flex: 1.15, borderRadius: 14, overflow: 'hidden', backgroundColor: c.navy }}>
            <Image source={photo.pooja} style={{ width: '100%', height: 132 }} /><View style={{ padding: 14 }}><T k="h2" color="#fff">{brand.shopName}</T><T k="small" color={c.onNavy}>Indian sweets, clothes and gifts, sent to you</T></View></Pressable>
          <View style={{ flex: 1, gap: 12 }}>
            <Tile bg={c.yellow} fg={c.navy} icon={Truck} title="Within India" sub="Price by pincode" onPress={() => nav.navigate('Main', { screen: 'Rates', params: { type: 'domestic', at: Date.now() } })} />
            <Tile bg={c.blue} fg="#fff" icon={PackageSearch} title="Track a parcel" sub="By AWB number" onPress={() => nav.navigate('Main', { screen: 'Track' })} /></View>
        </View>

        {live.length ? <View style={{ gap: 12 }}><Head title="Offers for you" action="See all" onPress={() => nav.navigate('Offers')} />
          <Shelf>{live.map(o => <Pressable key={o.id} accessibilityRole="button" accessibilityLabel={`${o.title}, ${o.discount_percent}% off`} onPress={() => nav.navigate('Offers')} style={{ width: 250 }}><Label style={{ flexDirection: 'row', minHeight: 92 }}>
            <View style={{ backgroundColor: c.yellow, width: 88, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontFamily: f.black, fontSize: 34, lineHeight: 36 }} color={c.navy}>{o.discount_percent}%</T><T k="small" color={c.navy}>off</T></View>
            <View style={{ flex: 1, padding: 12, justifyContent: 'center' }}><T k="h3" numberOfLines={2}>{o.title}</T><T k="small">Code {o.code}</T></View></Label></Pressable>)}</Shelf></View> : null}

        {products.data?.length ? <View style={{ gap: 12 }}><Head title={`Popular in ${brand.shopName}`} action="Shop all" onPress={() => nav.navigate('Main', { screen: 'Shop' })} />
          <Shelf>{products.data.slice(0, 8).map(p => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.name}, ${rupees(p.price)}`} onPress={() => nav.navigate('Main', { screen: 'Shop' })} style={{ width: 142, gap: 6 }}>
            <Pic source={picture(p.image)} label={p.name} style={{ width: 142, height: 142, borderRadius: 14 }} fallback={<View style={{ width: 142, height: 142, borderRadius: 14, backgroundColor: c.yellowSoft, alignItems: 'center', justifyContent: 'center' }}><Gift size={46} color={c.navy} /></View>} />
            <T k="h3" numberOfLines={1}>{p.name}</T><T b color={c.blue}>{rupees(p.price)}</T></Pressable>)}</Shelf></View> : null}

        <View style={{ gap: 12 }}><Head title="How sending works" /><Card style={{ gap: 18 }}>{[['Compare and book', 'Pick the carrier and price that suits you. You pay nothing at this step.'], ['We collect it', 'Pickup is free in Bengaluru. We weigh the parcel in front of you and confirm the price.'], ['Follow it home', 'Track every step with your AWB number.']].map(([a, b], i) =>
          <Row key={a} style={{ alignItems: 'flex-start', gap: 14 }}><T style={{ fontFamily: f.black, fontSize: 40, lineHeight: 42, width: 26 }} color={c.blue}>{i + 1}</T><View style={{ flex: 1 }}><T k="h3">{a}</T><T k="muted">{b}</T></View></Row>)}</Card></View>

        <View style={{ gap: 12 }}><Head title="Carriers we book" /><Card style={{ gap: 0, paddingVertical: 4 }}>{CARRIERS.map((x, i) => (
          <Row key={x.name} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line }}><View style={{ width: 5, height: 36, borderRadius: 2, backgroundColor: x.color }} />
            <View style={{ flex: 1 }}><T k="h3">{x.name}</T><T k="small">{x.best}</T></View><T b>{x.transit}</T></Row>))}</Card></View>

        <View style={{ gap: 12 }}><Head title="From the blog" action="All articles" onPress={() => nav.navigate('Blog')} />
          <Shelf>{POSTS.slice(0, 5).map(p => <Pressable key={p.slug} accessibilityRole="button" accessibilityLabel={p.title} onPress={() => nav.navigate('Article', { slug: p.slug })} style={{ width: 236 }}><PostCard title={p.title} meta={`${p.readMins} minute read`} source={postPhoto(p.slug)} /></Pressable>)}</Shelf></View>

        <View style={{ gap: 12 }}><Head title="Questions people ask" /><Faqs items={FAQS} /></View>

        <Card style={{ backgroundColor: c.navy, gap: 14, padding: 20 }}><T k="h2" color="#fff">Not sure what you can send? Ask us.</T>
          <Btn tone="yellow" icon={MessageCircle} title={brand.whatsapp ? 'Chat on WhatsApp' : 'Send a message'} onPress={() => contact(nav, 'Shipping quote', `Hi ${brand.name}, I want a shipping quote.`)} />
          <Row>{brand.phone ? <View style={{ flex: 1 }}><Btn tone="plain" icon={Phone} title="Call us" onPress={() => { Linking.openURL(`tel:${brand.phone.replace(/\s/g, '')}`).catch(() => {}) }} /></View> : null}
            {brand.branches.length ? <View style={{ flex: 1 }}><Btn tone="plain" icon={MapPinned} title="Branches" onPress={() => nav.navigate('Branches')} /></View> : null}</Row></Card>
      </View>
    </Screen>
  )
}

function Tile({ bg, fg, icon: Icon, title, sub, onPress }: { bg: string; fg: string; icon: typeof Truck; title: string; sub: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${sub}`} onPress={onPress} style={({ pressed }) => ({ flex: 1, borderRadius: 14, padding: 14, justifyContent: 'space-between', backgroundColor: bg, transform: [{ scale: pressed ? 0.975 : 1 }] })}>
    <Row style={{ justifyContent: 'space-between' }}><Icon size={28} color={fg} /><ArrowRight size={18} color={fg} /></Row><View><T style={{ fontFamily: f.head, fontSize: 21, lineHeight: 24 }} color={fg}>{title}</T><T k="small" color={fg}>{sub}</T></View></Pressable>
}

export const PostCard = ({ title, meta, source, tall }: { title: string; meta: string; source: ImageSourcePropType | null; tall?: boolean }) =>
  <Label style={{ flexGrow: 1 }}><Pic source={source} label="" style={{ width: '100%', height: tall ? 190 : 124 }} fallback={<View style={{ height: 10, backgroundColor: c.blue }} />} /><View style={{ padding: 14, gap: 4 }}><T k={tall ? 'h2' : 'h3'} numberOfLines={3}>{title}</T><T k="small">{meta}</T></View></Label>

export function Faqs({ items }: { items: string[][] }) {
  const [open, setOpen] = useState(-1)
  return <Card style={{ gap: 0, paddingVertical: 4 }}>{items.map(([q, a], i) => (
    <View key={q} style={{ borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === i }} onPress={() => setOpen(open === i ? -1 : i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 12 }}>
        <T k="h3" style={{ flex: 1 }}>{q}</T>{open === i ? <ChevronUp size={20} color={c.blue} /> : <ChevronDown size={20} color={c.blue} />}</Pressable>
      {open === i ? <T k="muted" style={{ paddingBottom: 16 }}>{a}</T> : null}</View>))}</Card>
}
