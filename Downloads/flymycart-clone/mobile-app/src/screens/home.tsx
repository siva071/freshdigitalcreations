/* Home: the website's home page, section by section, in the order set in Admin > Website > Home page. */
import { ArrowRight, Check, ChevronDown, ChevronUp, Globe, MapPin, MapPinned, MessageCircle, PackageSearch, Phone, Plane, Star, Truck } from 'lucide-react-native'
import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Image, Linking, Pressable, ScrollView, useWindowDimensions, View, type ImageSourcePropType, type ViewProps } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { api, type Booking, type Product, type QuoteResult, type Shipment } from '../api'
import { brand } from '../brand'
import { CATEGORIES, CODE, COUNTRIES, rupees, validPin } from '../data'
import { useAction, useLoad } from '../hooks'
import { Icon } from '../icons'
import { contact, useNav, useOpen } from '../nav'
import { photo, picture } from '../picture'
import { listedCountry } from '../remote'
import { live, useSite, type Section } from '../site'
import { useStore } from '../store'
import { c, f, readable, shade, tint } from '../theme'
import { Btn, Card, Field, Head, Label, Note, Pic, Progress, Row, Screen, Select, Shelf, Stepper, T } from '../ui'

const lines = (t: string) => t.split('\n').map(x => x.trim()).filter(Boolean)
const shadow = { shadowColor: '#0f172a', shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 3 } as const
const Box = ({ style, ...p }: ViewProps) => <View {...p} style={[{ backgroundColor: c.card, borderRadius: 20, borderWidth: 1, borderColor: c.line, padding: 18, ...shadow }, style]} />
/** Background of the section, when the admin chose one */
const OwnBg = createContext<string | undefined>(undefined)
/** One home page section, with the website's alternating backgrounds */
const Part = ({ bg, style, ...p }: ViewProps & { bg?: string }) => <View {...p} style={[{ backgroundColor: useContext(OwnBg) ?? bg ?? c.page, paddingHorizontal: 16, paddingVertical: 34, gap: 20 }, style]} />
const Title = ({ s, sub, light }: { s: Section; sub?: string; light?: boolean }) => { const own = useContext(OwnBg); return <View style={{ alignItems: 'center', gap: 10 }}>
  {s.badge ? <View style={{ backgroundColor: light ? 'rgba(255,255,255,.12)' : c.blueSoft, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 6 }}><T b style={{ fontSize: 13 }} color={light ? c.yellow : c.blue}>{s.badge}</T></View> : null}
  {s.title || s.accent ? <T k="h1" style={{ textAlign: 'center' }} color={s.c_head || (light ? '#fff' : own ? readable(c.head, own) : c.head)}>{s.title}{s.accent ? <T k="h1" color={light ? c.yellow : c.blue}> {s.accent}</T> : null}</T> : null}
  {s.text || sub ? <T style={{ textAlign: 'center' }} color={s.c_text || (light ? c.onNavy : own ? readable(c.muted, own, '#334155', '#e2e8f0') : c.muted)}>{[s.text, sub].filter(Boolean).join(' ')}</T> : null}</View> }

function Slider() {
  const open = useOpen()
  const { width } = useWindowDimensions()
  const w = Math.min(width, 520) - 32
  const [at, setAt] = useState(0)
  const box = useRef<React.ComponentRef<typeof ScrollView>>(null)
  const { slide: slides, slider: set } = live
  useEffect(() => {
    if (!set.auto || slides.length < 2) return
    const timer = setInterval(() => setAt(i => { const n = (i + 1) % slides.length; box.current?.scrollTo({ x: n * w, animated: true }); return n }), Math.max(1, set.seconds) * 1000)
    return () => clearInterval(timer)
  }, [set.auto, set.seconds, slides.length, w])
  return <View style={{ gap: 10 }}>{set.heading ? <T k="h2" color="#fff">{set.heading}</T> : null}
    <ScrollView ref={box} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e => setAt(Math.round(e.nativeEvent.contentOffset.x / w))} style={{ width: w, borderRadius: 20 }}>{slides.map(s => <Pressable key={s.id} accessibilityRole={s.link ? 'link' : 'image'} accessibilityLabel={s.title || 'Offer'} disabled={!s.link} onPress={() => open(s.link)} style={{ width: w, height: w * 9 / 16, backgroundColor: s.color, alignItems: 'center', justifyContent: 'center' }}>{picture(s.image) ? <Image source={picture(s.image)!} resizeMode={s.style === 'logo' ? 'contain' : 'cover'} style={s.style === 'logo' ? { width: '60%', height: '55%' } : { width: '100%', height: '100%' }} /> : null}</Pressable>)}</ScrollView>
    {set.dots && slides.length > 1 ? <Row style={{ justifyContent: 'center', gap: 6 }}>{slides.map((s, i) => <View key={s.id} style={{ width: i === at ? 26 : 9, height: 9, borderRadius: 9, backgroundColor: i === at ? c.yellow : '#94a3b8' }} />)}</Row> : null}</View>
}

function Hero() {
  const nav = useNav()
  const { user } = useStore()
  const s = live.site, slides = live.slider.show && live.slide.length > 0
  return <View style={{ backgroundColor: c.hero, overflow: 'hidden' }}>
    {slides || !s.hero_image ? null : <Image source={s.hero_image === '/images/fedex-plane.webp' ? photo.plane : picture(s.hero_image) ?? photo.plane} accessibilityLabel="" resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} />}
    <Svg style={{ position: 'absolute' }} width="100%" height="100%"><Defs>
      <LinearGradient id="side" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={c.hero} stopOpacity="0.93" /><Stop offset="1" stopColor={c.hero} stopOpacity="0.5" /></LinearGradient>
      <LinearGradient id="down" x1="0" y1="0" x2="0" y2="1"><Stop offset="0.76" stopColor={c.page} stopOpacity="0" /><Stop offset="1" stopColor={c.page} stopOpacity="1" /></LinearGradient></Defs>
      <Rect width="100%" height="100%" fill="url(#side)" /><Rect width="100%" height="100%" fill="url(#down)" /></Svg>
    <View style={{ padding: 16, paddingTop: 26, paddingBottom: 130, gap: 14 }}>
      {slides ? <Slider /> : null}
      {user ? <T color={c.heroText}>Hello, {user.name.split(' ')[0]}</T> : null}
      {s.hero_badge ? <View style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)', backgroundColor: 'rgba(255,255,255,.12)', borderRadius: 99, paddingHorizontal: 16, paddingVertical: 7 }}><T k="small" color={c.heroText}>{s.hero_badge}</T></View> : null}
      <T k="h1" style={{ fontSize: 42, lineHeight: 48 }} color={c.heroText}>{s.hero_title}{s.hero_accent ? <T k="h1" style={{ fontSize: 42, lineHeight: 48 }} color={c.yellow}> {s.hero_accent}</T> : null}</T>
      <T style={{ fontFamily: f.medium, fontSize: 18, lineHeight: 26 }} color={c.heroText}>{s.hero_text}</T>
      {lines(s.hero_points).map(p => <Row key={p} style={{ gap: 10 }}><View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#fff', backgroundColor: '#16a34a', alignItems: 'center', justifyContent: 'center' }}><Check size={13} strokeWidth={4} color="#fff" /></View><T style={{ fontFamily: f.medium, flex: 1 }} color={c.heroText}>{p}</T></Row>)}
      <View style={{ alignSelf: 'flex-start', marginTop: 6 }}><Btn tone="yellow" icon={Plane} title={s.hero_button} onPress={() => nav.navigate('Main', { screen: 'Rates' })} /></View>
    </View></View>
}

function Services({ first }: { first?: boolean }) {
  const open = useOpen()
  return <View style={{ paddingHorizontal: 16, gap: 16, marginTop: first ? -92 : 34, paddingBottom: 12 }}>{live.service.map((s, i) => <Pressable key={s.title + i} accessibilityRole="button" accessibilityLabel={`${s.title}. ${s.text}`} onPress={() => open(s.link)} style={({ pressed }) => ({ backgroundColor: tint(s.color, 0.08), borderRadius: 22, borderWidth: 1, borderColor: c.card, padding: 18, gap: 16, overflow: 'hidden', ...shadow, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
    <View style={{ position: 'absolute', right: -26, bottom: -26, opacity: 0.12 }}><Icon name={s.icon} size={140} strokeWidth={1.4} color={shade(s.color, c.card)} /></View>
    <Row style={{ alignItems: 'flex-start', gap: 14 }}><View style={{ backgroundColor: tint(s.color, 0.2), borderRadius: 16, padding: 14 }}><Icon name={s.icon} size={28} color={shade(s.color, c.card)} /></View><View style={{ flex: 1, gap: 4 }}><T k="h2">{s.title}</T><T>{s.text}</T></View><View style={{ backgroundColor: c.card, borderRadius: 99, padding: 10 }}><ArrowRight size={18} color={c.head} /></View></Row>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 6 }}>{s.tags.split(',').map(t => t.trim()).filter(Boolean).map((t, k) => <View key={t} style={k ? { borderLeftWidth: 1, borderColor: '#cbd5e1', marginLeft: 12, paddingLeft: 12 } : null}><T b color={c.head}>{t}</T></View>)}</View></Pressable>)}</View>
}

const Trust = () => <Part style={{ gap: 18, paddingVertical: 30 }}>{live.trust.map((t, i) => <Row key={t.title + i} style={{ gap: 16 }}><View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: tint(t.color, 0.13), alignItems: 'center', justifyContent: 'center' }}><Icon name={t.icon} size={27} color={shade(t.color, c.page)} /></View><View style={{ flex: 1 }}><T k="h3">{t.title}</T>{t.text ? <T k="muted">{t.text}</T> : null}</View></Row>)}</Part>

type Tab = 'abroad' | 'india' | 'track'
function QuoteBox() {
  const nav = useNav()
  const [tab, setTab] = useState<Tab>('abroad')
  const [country, setCountry] = useState('United States')
  const [category, setCategory] = useState('')
  const [weight, setWeight] = useState(2)
  const [pins, setPins] = useState(['', ''])
  const [awb, setAwb] = useState('')
  const { busy, error, setError, run } = useAction()
  const place = COUNTRIES.includes(country) ? country : COUNTRIES[0] ?? ''
  const go = () => {
    if (tab === 'track') return awb.trim().length < 6 ? setError('Enter your full AWB number.') : nav.navigate('Main', { screen: 'Track', params: { awb: awb.trim() } })
    if (tab === 'india' && !pins.every(validPin)) return setError('Enter both pincodes. Each one has 6 digits.')
    if (!category) return setError('Choose what you are shipping.')
    const shipment: Shipment = { shipment_type: tab === 'abroad' ? 'international' : 'domestic', destination_country: tab === 'abroad' ? place : '', category, weight_kg: weight, pickup_pincode: tab === 'india' ? pins[0] : '', delivery_pincode: tab === 'india' ? pins[1] : '', length_cm: null, width_cm: null, height_cm: null }
    void run(async () => nav.navigate('Results', { shipment, result: await api<QuoteResult>('/api/rates/quote', 'POST', shipment) }))
  }
  const pin = (i: number, label: string, hint: string) => <Field style={{}} label={label} value={pins[i]} onChangeText={v => { setPins(pins.map((p, j) => (j === i ? v.replace(/\D/g, '') : p))); setError('') }} maxLength={6} keyboardType="number-pad" placeholder={hint} />
  return <View style={{ paddingHorizontal: 16, paddingBottom: 30 }}><Box style={{ gap: 18 }}>
    <Row accessibilityRole="tablist" style={{ gap: 8 }}>{([['abroad', 'International courier', Globe], ['india', 'Inside India', Truck], ['track', 'Track package', PackageSearch]] as const).map(([k, t, I]) => { const on = tab === k; return <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { setTab(k); setError('') }} style={{ flex: 1, minHeight: 74, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 6, backgroundColor: on ? c.navy : c.bg }}><I size={21} color={on ? c.yellow : c.blue} /><T b style={{ fontSize: 12.5, lineHeight: 16, textAlign: 'center' }} color={on ? '#fff' : c.head}>{t}</T></Pressable> })}</Row>
    {tab === 'track' ? <Field label="AWB number" value={awb} onChangeText={v => { setAwb(v); setError('') }} autoCapitalize="characters" autoCorrect={false} placeholder="Enter your AWB number" onSubmitEditing={go} /> : <>
      {tab === 'abroad' ? <Select label="Destination country" value={place} options={COUNTRIES} onChange={setCountry} placeholder="Choose a country" /> : <Row style={{ alignItems: 'flex-start' }}>{pin(0, 'Pickup pincode', '560043')}{pin(1, 'Delivery pincode', '110001')}</Row>}
      <Select label="What are you shipping?" value={category} options={CATEGORIES} onChange={v => { setCategory(v); setError('') }} placeholder="Choose a category" />
      <Row style={{ justifyContent: 'space-between' }}><T b style={{ flexShrink: 1, fontSize: 15 }} color={c.head}>Weight, about</T><Stepper name="weight" unit="kg" value={weight} min={0.5} max={70} step={0.5} onChange={setWeight} /></Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[1, 2, 5, 10, 15, 20].map(w => <Pressable key={w} accessibilityRole="button" accessibilityState={{ selected: weight === w }} onPress={() => setWeight(w)} style={{ borderRadius: 99, paddingHorizontal: 13, paddingVertical: 8, backgroundColor: weight === w ? c.navy : c.blueSoft }}><T b style={{ fontSize: 14, lineHeight: 18 }} color={weight === w ? '#fff' : c.blue}>{w} kg</T></Pressable>)}</View></>}
    {error ? <Note tone="error">{error}</Note> : null}
    <Btn tone="yellow" title={tab === 'track' ? 'Track package' : 'Compare carrier rates'} busy={busy} onPress={go} /></Box></View>
}

function Rates({ s }: P) {
  const nav = useNav()
  return live.country_rate.length ? <Part bg={c.bg}><Title s={s} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{live.country_rate.map(r => { const to = listedCountry(r.country); return <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={`${r.country}, ${r.weight} kg, ${rupees(r.price)}`} onPress={() => nav.navigate('Main', { screen: 'Rates', params: { type: 'international', at: Date.now(), country: to, weight: r.weight } })} style={{ width: '48%', flexGrow: 1 }}><Box style={{ gap: 10, padding: 14 }}><Row style={{ gap: 10 }}><View style={{ backgroundColor: c.navy, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 4 }}><T b style={{ fontSize: 12, lineHeight: 16 }} color={c.yellow}>{CODE[to] ?? to.slice(0, 3).toUpperCase()}</T></View><View style={{ flex: 1 }}><T k="h3" numberOfLines={1}>{r.country}</T><T k="small">{r.weight} kg</T></View></Row><Row style={{ gap: 8, flexWrap: 'wrap' }}><T k="price" color={c.blue}>{rupees(r.price)}</T>{r.old_price > r.price ? <T k="small" style={{ textDecorationLine: 'line-through' }}>{rupees(r.old_price)}</T> : null}</Row></Box></Pressable> })}</View></Part> : null
}
function Banners({ s }: P) {
  const open = useOpen()
  return live.banner.length ? <Part><Title s={s} /><Shelf>{live.banner.map(b => <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={b.title} disabled={!b.link} onPress={() => open(b.link)}><Pic source={picture(b.image)} label="" style={{ width: 300, height: 129, borderRadius: 18 }} /></Pressable>)}</Shelf></Part> : null
}
function AccountPart({ s }: P) {
  const open = useOpen(), nav = useNav()
  const quick = [['box', 'My bookings', () => nav.navigate('Bookings')], ['bag', 'My orders', () => nav.navigate('Orders')], ['plane', 'Shipping quote', () => open('/shipping_rate')], ['map', 'Track a shipment', () => open('/track')], ['headset', 'Support', () => contact(nav, 'Help', `Hi ${brand.name}, I need help with my order.`)]] as const
  return <Part>{live.feature.length ? <Box style={{ gap: 18 }}>{live.feature.map((x, i) => <Row key={x.title + i} style={{ gap: 14 }}><View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: x.color, alignItems: 'center', justifyContent: 'center' }}><Icon name={x.icon} size={22} color="#fff" /></View><View style={{ flex: 1 }}><T k="h3">{x.title}</T>{x.text ? <T k="muted">{x.text}</T> : null}</View></Row>)}</Box> : null}
    <View style={{ marginTop: 10 }}><Title s={s} /></View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 22 }}>{live.step.map((x, i) => <View key={x.title + i} style={{ width: '33.33%', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}><View style={{ width: 60, height: 60, borderRadius: 18, backgroundColor: tint(x.color, 0.16), alignItems: 'center', justifyContent: 'center' }}><Icon name={x.icon} size={27} color={shade(x.color, c.card)} /></View><T b style={{ fontSize: 13, lineHeight: 17, textAlign: 'center' }} color={c.head}>{i + 1}. {x.title}</T></View>)}</View>
    <Row style={{ gap: 8 }}><MapPin size={18} color={c.blue} /><View style={{ flex: 1, height: 2, backgroundColor: c.line }} /><T b color={c.head}>From India to the world</T><View style={{ flex: 1, height: 2, backgroundColor: c.line }} /><Plane size={18} color={c.blue} style={{ transform: [{ rotate: '45deg' }] }} /></Row>
    <View style={{ backgroundColor: tint(c.yellow, 0.45), borderRadius: 30, padding: 16 }}><View style={{ backgroundColor: c.card, borderRadius: 20, padding: 14, gap: 10 }}>{quick.map(([icon, t, go]) => <Pressable key={t} accessibilityRole="button" onPress={go} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, borderWidth: 1, borderColor: pressed ? c.blue : c.line, borderRadius: 12, paddingHorizontal: 14 })}><Icon name={icon} size={20} color={c.blue} /><T b style={{ flex: 1 }} color={c.head}>{t}</T><ArrowRight size={16} color={c.muted} /></Pressable>)}</View></View></Part>
}
function Numbers() {
  const rows = live.stat.length ? live.stat.map(s => [s.value, s.label, s.note]) : [[`${brand.branches.length}`, 'Branches', 'Drop your parcel'], [`${live.carrier_info.length}`, 'Carrier options', 'Compare prices'], [`${COUNTRIES.length}`, 'Countries', 'In the quote form']]
  return <Part style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{rows.map(([v, l, n]) => <View key={l} style={{ flexGrow: 1, flexBasis: '45%', borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg, paddingVertical: 20, paddingHorizontal: 8, alignItems: 'center', gap: 2 }}><T style={{ fontFamily: f.black, fontSize: 34, lineHeight: 42 }} color={c.head}>{v}</T><T b style={{ textAlign: 'center' }} color={c.head}>{l}</T>{n ? <T k="small" style={{ textAlign: 'center' }}>{n}</T> : null}</View>)}</Part>
}
const Carriers = ({ s }: P) => live.carrier_info.length ? <Part><Title s={s} />{live.carrier_info.map((x, i) => <Box key={x.name + i} style={{ gap: 12 }}><Row style={{ alignItems: 'flex-start' }}><View style={{ flex: 1 }}><T k="h2" color={shade(x.color, c.card)}>{x.name}</T><T k="muted">{x.desc}</T></View></Row>
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>{[['Typical transit', x.transit], ['Doorstep pickup', x.pickup], ['Tracking', x.tracking], ['Coverage', x.coverage]].filter(r => r[1]).map(([k, v]) => <View key={k} style={{ width: '50%', paddingRight: 8 }}><T k="small">{k}</T><T b color={k === 'Doorstep pickup' ? c.green : c.head}>{v}</T></View>)}</View>
  {x.badge ? <View style={{ alignSelf: 'flex-start', backgroundColor: c.blueSoft, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 5 }}><T b style={{ fontSize: 13, lineHeight: 18 }} color={c.blue}>{x.badge}</T></View> : null}</Box>)}</Part> : null
const DOTS = ['#6366f1', '#0d9488', '#8b5cf6', '#0284c7', '#d97706', '#e11d48']
function Reviews({ s }: P) {
  const r = live.review
  if (!r.length) return null
  return <Part><Title s={s} sub={`${(r.reduce((a, x) => a + x.rating, 0) / r.length).toFixed(1)} out of 5, from the ${r.length} ${r.length === 1 ? 'review' : 'reviews'} here.`} /><Shelf>{r.map((x, i) => <Box key={x.id} style={{ width: 290, gap: 12, elevation: 0, shadowOpacity: 0 }}><Row><View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: DOTS[i % 6], alignItems: 'center', justifyContent: 'center' }}><T b color="#fff">{x.name.charAt(0).toUpperCase()}</T></View><View style={{ flex: 1 }}><T k="h3">{x.name}</T><View accessible accessibilityLabel={`${x.rating} stars`} style={{ flexDirection: 'row' }}>{Array.from({ length: x.rating }, (_, k) => <Star key={k} size={15} color="#f59e0b" fill="#f59e0b" />)}</View></View></Row><T>{x.text}</T></Box>)}</Shelf></Part>
}
const Testimonials = ({ s }: P) => live.testimonial.length ? <Part bg={c.bg}><Title s={s} />{live.testimonial.map(x => <Box key={x.id} style={{ gap: 14 }}><T>{x.text}</T><Row><Pic source={picture(x.photo)} label="" style={{ width: 46, height: 46, borderRadius: 23 }} /><View style={{ flex: 1 }}><T k="h3">{x.name}</T><T k="small">{[x.position, x.company].filter(Boolean).join(', ')}</T></View></Row></Box>)}</Part> : null
const Partners = ({ s }: P) => <Part bg={c.bg}><Title s={{ ...s, text: '' }} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>{live.carrier_info.map((x, i) => <View key={x.name + i} style={{ backgroundColor: c.card, borderRadius: 14, borderWidth: 1, borderColor: c.line, paddingHorizontal: 16, paddingVertical: 12 }}><T k="h3" color={shade(x.color, c.card)}>{x.name}</T></View>)}</View>{s.text ? <T b style={{ textAlign: 'center' }} color={c.head}>{s.text}</T> : null}</Part>
function About() {
  const nav = useNav(), s = live.site
  return <Part>{s.about_image ? <Pic source={s.about_image === '/images/team.webp' ? photo.team : picture(s.about_image)} label={`About ${brand.name}`} style={{ width: '100%', height: 240, borderRadius: 22 }} /> : null}<T b color={c.blue}>About {brand.name}</T><T k="h1">{s.about_title}</T>{s.about_text.split(/\n\s*\n/).filter(Boolean).map(t => <T key={t}>{t}</T>)}<Btn icon={MessageCircle} tone="green" title="Ask on WhatsApp" onPress={() => contact(nav, 'Question', `Hi ${brand.name}, I have a question.`)} /></Part>
}
function Shopza({ s }: P) {
  const nav = useNav()
  const products = useLoad<Product[]>('/api/shopza/products')
  const shop = () => nav.navigate('Main', { screen: 'Shop' })
  return <Part bg={tint(c.yellow, 0.09, c.page)}>{s.image ? <Pic source={s.image === '/images/shop-ship.webp' ? photo.shop : picture(s.image)} label={brand.shopName} style={{ width: '100%', height: 190, borderRadius: 22 }} /> : null}{s.badge ? <T b color={c.blue}>{s.badge}</T> : null}<T k="h1">{s.title}<T k="h1" color={c.blue}> {s.accent}</T></T><T>{s.text}</T>
    {products.data?.length ? <Shelf>{products.data.slice(0, 8).map(p => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.name}, ${rupees(p.price)}`} onPress={shop} style={{ width: 142, gap: 4 }}><Pic source={picture(p.image)} label="" style={{ width: 142, height: 142, borderRadius: 18 }} fallback={<View style={{ width: 142, height: 142, borderRadius: 18, backgroundColor: c.yellowSoft }} />} /><T k="h3" numberOfLines={1}>{p.name}</T><T b color={c.blue}>{rupees(p.price)}</T></Pressable>)}</Shelf> : null}
    <Btn tone="navy" title="Shop the collection" onPress={shop} /><Btn tone="plain" title="See offers" onPress={() => nav.navigate('Offers')} /></Part>
}
function Cta({ s }: P) {
  const nav = useNav()
  return <Part bg={c.navy}><Title light s={s} /><Btn tone="yellow" title="Calculate your shipping rate" onPress={() => nav.navigate('Main', { screen: 'Rates' })} />
    <Btn tone="green" icon={MessageCircle} title="Chat on WhatsApp" onPress={() => contact(nav, 'Shipping quote', `Hi ${brand.name}, I want a shipping quote.`)} />
    {[['India', brand.phone], ...live.contact.map(x => [x.label, x.value])].filter(x => x[1]).map(([t, n]) => <Btn key={t + n} tone="plain" icon={Phone} title={`Call ${t}: ${n}`} onPress={() => { Linking.openURL(`tel:${n.replace(/[^+\d]/g, '')}`).catch(() => {}) }} />)}</Part>
}
function Foot() {
  const nav = useNav()
  return <View style={{ backgroundColor: c.foot, borderTopWidth: 1, borderColor: 'rgba(255,255,255,.14)', padding: 16, paddingVertical: 28, gap: 14 }}><Logo light /><T k="muted" color={c.footText}>{live.site.footer_text}</T><T color={c.footText} onPress={() => { Linking.openURL(`mailto:${brand.email}`).catch(() => {}) }}>{brand.email}</T>
    {brand.branches.length ? <Btn tone="plain" icon={MapPinned} title={`Our ${brand.branches.length} branches`} onPress={() => nav.navigate('Branches')} /> : null}
    <Row style={{ gap: 24 }}><T b color={c.footText} onPress={() => nav.navigate('Legal', { page: 'terms' })}>Terms</T><T b color={c.footText} onPress={() => nav.navigate('Legal', { page: 'privacy' })}>Privacy</T></Row><T k="small" color={c.footText}>© {new Date().getFullYear()} {live.site.legal_name || brand.name}</T></View>
}
/** Company name with a globe, or the logo uploaded in the admin panel */
export function Logo({ light }: { light?: boolean }) {
  const logo = picture(live.site.logo), [first, ...rest] = brand.name.split(' ')
  if (logo) return <Image source={logo} accessibilityLabel={brand.name} resizeMode="contain" style={{ width: 170, height: 42 }} />
  return <Row accessible accessibilityRole="header" accessibilityLabel={brand.name} style={{ gap: 8, flexShrink: 1 }}><Globe size={28} color={light ? c.yellow : c.blue} /><T numberOfLines={1} style={{ fontFamily: f.black, fontSize: 21, lineHeight: 28, flexShrink: 1 }} color={light ? c.footText : c.headerText}>{first}<T style={{ fontFamily: f.black, fontSize: 21, lineHeight: 28 }} color={light ? c.yellow : c.blue}> {rest.join(' ')}</T></T></Row>
}

type P = { s: Section; first?: boolean }
const VIEW: Record<string, (p: P) => React.ReactNode> = { services: Services, trust: Trust, quote: QuoteBox, rates: Rates, banners: Banners, account: AccountPart, numbers: Numbers, carriers: Carriers, reviews: Reviews, testimonials: Testimonials, partners: Partners, about: About, shopza: Shopza, faq: ({ s }) => live.faq.length ? <Part bg={c.bg}><Title s={s} /><Faqs items={live.faq} /></Part> : null, cta: Cta }

export function Home() {
  useSite()
  const nav = useNav()
  const { signedIn } = useStore()
  const bookings = useLoad<Booking[]>('/api/bookings', signedIn, true)
  const active = signedIn ? (bookings.data ?? []).find(b => !['delivered', 'cancelled'].includes(b.status)) : undefined
  return <Screen bottom flush><Hero />
    {live.home.filter(s => s.on).map((s, i) => { const View = VIEW[s.key]; if (!View) return null
      return <OwnBg.Provider key={s.key} value={s.c_bg || undefined}><View s={s} first={!i && !s.c_bg} /></OwnBg.Provider> })}
    {active ? <Part style={{ gap: 12 }}><Head title="Your parcel" action="All bookings" onPress={() => nav.navigate('Bookings')} /><Pressable accessibilityRole="button" accessibilityLabel={`Track ${active.awb}`} onPress={() => nav.navigate('Main', { screen: 'Track', params: { awb: active.awb } })}><Box style={{ gap: 12 }}><Progress status={active.status} /><T k="muted">{active.awb} with {active.carrier}</T></Box></Pressable></Part> : null}
    <Foot /></Screen>
}

export const PostCard = ({ title, meta, source, tall }: { title: string; meta: string; source: ImageSourcePropType | null; tall?: boolean }) =>
  <Label style={{ flexGrow: 1 }}><Pic source={source} label="" style={{ width: '100%', height: tall ? 190 : 124 }} fallback={<View style={{ height: 10, backgroundColor: c.blue }} />} /><View style={{ padding: 14, gap: 4 }}><T k={tall ? 'h2' : 'h3'} numberOfLines={3}>{title}</T><T k="small">{meta}</T></View></Label>

export function Faqs({ items }: { items: string[][] }) {
  const [open, setOpen] = useState(-1)
  return <View style={{ gap: 12 }}>{items.map(([q, a], i) => <Card key={q} style={{ paddingVertical: 4, gap: 0 }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === i }} onPress={() => setOpen(open === i ? -1 : i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, paddingVertical: 12 }}>
      <T k="h3" style={{ flex: 1 }}>{q}</T>{open === i ? <ChevronUp size={20} color={c.blue} /> : <ChevronDown size={20} color={c.blue} />}</Pressable>
    {open === i ? <T k="muted" style={{ paddingBottom: 16 }}>{a}</T> : null}</Card>)}</View>
}
