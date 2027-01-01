import AsyncStorage from '@react-native-async-storage/async-storage'
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import { useFocusEffect } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import * as Clipboard from 'expo-clipboard'
import { Copy, Globe, MessageCircle, Package, PackageSearch, Truck, UserRound } from 'lucide-react-native'
import React, { useCallback, useEffect, useState } from 'react'
import { View } from 'react-native'
import { api, type Booking, type QuoteResult, type Shipment, type TrackEvent, type Tracking } from '../api'
import { carrierColor, CATEGORIES, COUNTRIES, day, rupees, statusLabel, validPhone, validPin } from '../data'
import { useAction, useLoad } from '../hooks'
import { contact, useNav, type Stack, type Tabs } from '../nav'
import { live } from '../site'
import { useStore } from '../store'
import { c } from '../theme'
import { Barcode, Btn, Card, Chip, Empty, Field, Label, Loading, Note, Perforation, Progress, RouteLine, routeOf, Row, Screen, Segments, Select, T } from '../ui'

const digits = (v: string) => v.replace(/\D/g, '')
const decimal = (v: string) => v.replace(',', '.').replace(/[^\d.]/g, '')
const transit = (v: string) => v.replace('-', ' to ').toLowerCase()
const isAir = (x: { destination_country: string }) => !!x.destination_country

export function Rates({ route: r }: BottomTabScreenProps<Tabs, 'Rates'>) {
  const nav = useNav()
  const [type, setType] = useState<'international' | 'domestic'>('international')
  const [country, setCountry] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [category, setCategory] = useState('')
  const [weight, setWeight] = useState('')
  const [dims, setDims] = useState(['', '', ''])
  const { busy, error, setError, run } = useAction()
  useEffect(() => { if (r.params?.at) { setType(r.params.type); setError(''); if (r.params.country) setCountry(r.params.country); if (r.params.weight) setWeight(String(r.params.weight)) } }, [r.params?.at])

  const submit = () => {
    const kg = parseFloat(weight)
    const size = dims.map(d => parseFloat(d) || 0)
    const filled = size.filter(x => x > 0).length
    const intl = type === 'international'
    if (intl && !country) return setError('Choose the destination country.')
    if (!intl && (!validPin(from) || !validPin(to))) return setError('Enter both pincodes. Each one has 6 digits.')
    if (!category) return setError('Choose what is inside the parcel.')
    if (!(kg > 0)) return setError('Enter the weight in kg.')
    if (filled > 0 && filled < 3) return setError('Enter length, width and height, or leave all three empty.')
    const shipment: Shipment = {
      shipment_type: type, category, weight_kg: kg, destination_country: intl ? country : '', pickup_pincode: intl ? '' : from, delivery_pincode: intl ? '' : to,
      length_cm: size[0] || null, width_cm: size[1] || null, height_cm: size[2] || null,
    }
    void run(async () => nav.navigate('Results', { shipment, result: await api<QuoteResult>('/api/rates/quote', 'POST', shipment) }))
  }
  return (
    <Screen bottom>
      <View style={{ gap: 6 }}><T k="h1">{live.pages.rate?.title ?? 'Shipping rate calculator'}</T><T k="muted">{live.pages.rate?.text ?? 'Enter the destination, category and weight to see each carrier price.'}</T></View>
      <Segments value={type} onChange={v => { setType(v); setError('') }} options={[['international', 'Abroad', Globe], ['domestic', 'Within India', Truck]]} />
      <Card style={{ gap: 18 }}>
        {type === 'international'
          ? <Select label="Destination country" value={country} options={COUNTRIES} onChange={setCountry} placeholder="Choose a country" />
          : <Row style={{ alignItems: 'flex-start' }}><Field style={{}} label="Pickup pincode" value={from} onChangeText={v => setFrom(digits(v))} maxLength={6} keyboardType="number-pad" placeholder="560043" />
            <Field style={{}} label="Delivery pincode" value={to} onChangeText={v => setTo(digits(v))} maxLength={6} keyboardType="number-pad" placeholder="110001" /></Row>}
        <Select label="What is inside?" value={category} options={CATEGORIES} onChange={setCategory} placeholder="Choose a category" />
        <Field label="Weight in kg" value={weight} onChangeText={v => setWeight(decimal(v))} keyboardType="decimal-pad" placeholder="For example 2.5" />
        <View style={{ gap: 6 }}>
          <Row style={{ alignItems: 'flex-end', gap: 8 }}>{['Length cm', 'Width cm', 'Height cm'].map((l, i) =>
            <Field key={l} style={{}} label={l} value={dims[i]} onChangeText={v => setDims(dims.map((x, j) => (j === i ? decimal(v) : x)))} keyboardType="decimal-pad" placeholder="0" />)}</Row>
          <T k="small">Box size is optional. Add it for a closer price, because carriers charge big light boxes by size.</T>
        </View>
        {error ? <Note tone="error">{error}</Note> : null}
        <Btn title="See prices" busy={busy} onPress={submit} />
      </Card>
    </Screen>
  )
}

export function Results({ route: r, navigation }: NativeStackScreenProps<Stack, 'Results'>) {
  const { shipment, result } = r.params
  const rows = [...result.quotes].sort((a, b) => a.price - b.price)
  return (
    <Screen>
      <Label><View style={{ padding: 16, paddingBottom: 10 }}><RouteLine air={isAir(shipment)} stops={routeOf(shipment)} /></View><Perforation />
        <Row style={{ padding: 16, paddingTop: 8, justifyContent: 'space-between' }}><View><T k="small">Inside</T><T k="h3">{shipment.category}</T></View><View style={{ alignItems: 'flex-end' }}><T k="small">Billed weight</T><T k="h3">{result.chargeable_weight_kg} kg</T></View></Row>
        {result.dimensional_weight_kg > shipment.weight_kg ? <T k="small" style={{ paddingHorizontal: 16, paddingBottom: 14 }}>Charged by box size, which counts as {result.dimensional_weight_kg} kg. A smaller box costs less.</T> : null}</Label>
      {rows.map((q, i) => (
        <Label key={q.carrier} style={{ flexDirection: 'row' }}><View style={{ width: 7, backgroundColor: carrierColor(q.carrier) }} />
          <View style={{ flex: 1, padding: 16, gap: 12 }}>
            <Row style={{ alignItems: 'flex-start' }}><View style={{ flex: 1, gap: 4 }}>{i === 0 ? <Chip label="Lowest price" bg={c.yellow} /> : null}<T k="h3" style={{ fontSize: 18 }}>{q.carrier}</T><T k="muted">Arrives in {transit(q.transit)}</T></View><T k="price">{rupees(q.price)}</T></Row>
            <Btn title={`Book ${q.carrier}`} tone={i === 0 ? 'blue' : 'plain'} onPress={() => navigation.navigate('Book', { shipment, quote: q })} /></View></Label>))}
      <Note tone="warn">These are estimates. We confirm the final price after weighing your parcel at pickup.</Note>
    </Screen>
  )
}

export function Book({ route: r, navigation }: NativeStackScreenProps<Stack, 'Book'>) {
  const { shipment, quote } = r.params
  const { signedIn, user } = useStore()
  const [phone, setPhone] = useState('')
  const [pickup, setPickup] = useState('')
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const { busy, error, setError, run } = useAction()
  useEffect(() => { if (user?.phone) setPhone(p => p || digits(user.phone).slice(-10)) }, [user])
  useEffect(() => { if (signedIn) AsyncStorage.getItem('pickup').then(v => { if (v) setPickup(p => p || v) }).catch(() => {}) }, [signedIn])
  const submit = () => {
    if (pickup.trim().length < 10) return setError('Enter the full pickup address.')
    if (!validPhone(phone)) return setError('Enter a 10-digit Indian mobile number for the pickup call.')
    if (!name.trim()) return setError('Enter the receiver name.')
    if (address.trim().length < 10) return setError('Enter the full receiver address.')
    void run(async () => {
      const booking = await api<Booking>('/api/bookings', 'POST', { ...shipment, carrier: quote.carrier, phone, pickup_address: pickup.trim(), receiver_name: name.trim(), receiver_address: address.trim() })
      AsyncStorage.setItem('pickup', pickup.trim()).catch(() => {})
      navigation.reset({ index: 1, routes: [{ name: 'Main' }, { name: 'Booked', params: { booking } }] })
    })
  }
  return (
    <Screen>
      <Label><View style={{ padding: 16, paddingBottom: 10 }}><RouteLine air={isAir(shipment)} stops={routeOf(shipment)} /></View><Perforation />
        <Row style={{ padding: 16, paddingTop: 8 }}><View style={{ flex: 1 }}><T k="h3">{quote.carrier}</T><T k="muted">Arrives in {transit(quote.transit)}</T></View><T k="price">{rupees(quote.price)}</T></Row></Label>
      {!signedIn ? <Card><T k="h2">Sign in to book this</T><T k="muted">Your account keeps your bookings and AWB numbers together. We will bring you back here.</T>
        <Btn title="Create an account" onPress={() => navigation.navigate('SignUp')} /><Btn tone="plain" title="I have an account" onPress={() => navigation.navigate('SignIn')} /></Card>
        : <><Card style={{ gap: 16 }}><T k="h2">Where do we collect it?</T>
          <Field label="Pickup address" value={pickup} onChangeText={setPickup} multiline placeholder="House, street, area, city, pincode" />
          <Field label="Your mobile number" prefix="+91" value={phone} onChangeText={v => setPhone(digits(v))} maxLength={10} keyboardType="phone-pad" hint="We call this number to fix the pickup time." /></Card>
          <Card style={{ gap: 16 }}><T k="h2">Who receives it?</T>
            <Field label="Receiver name" value={name} onChangeText={setName} autoCapitalize="words" maxLength={120} />
            <Field label="Receiver address" value={address} onChangeText={setAddress} multiline placeholder="Address, city, postcode, country and phone" />
            {error ? <Note tone="error">{error}</Note> : null}
            <Btn title="Book pickup" busy={busy} onPress={submit} /></Card></>}
    </Screen>
  )
}

export function Booked({ route: r, navigation }: NativeStackScreenProps<Stack, 'Booked'>) {
  const { booking: b } = r.params
  const nav = useNav()
  const [copied, setCopied] = useState(false)
  return (
    <Screen>
      <View style={{ backgroundColor: c.navy, margin: -16, marginBottom: 0, padding: 16, paddingBottom: 24, gap: 4 }}><T k="h1" color="#fff">Pickup booked</T><T color={c.onNavy}>We will call you soon to fix a pickup time.</T></View>
      <Label><View style={{ padding: 16, paddingBottom: 10 }}><RouteLine air={isAir(b)} stops={routeOf(b)} /></View><Perforation />
        <View style={{ padding: 16, paddingTop: 8, gap: 12 }}>
          <Row style={{ justifyContent: 'space-between' }}><View><T k="small">Carrier</T><T k="h3">{b.carrier}</T></View><View style={{ alignItems: 'flex-end' }}><T k="small">Estimate</T><T k="h3">{rupees(b.estimated_price)}</T></View></Row>
          <Barcode value={b.awb} /><View style={{ alignItems: 'center' }}><T k="small">AWB number</T><T k="h2" selectable>{b.awb}</T></View>
          <Btn tone="plain" icon={Copy} title={copied ? 'Copied' : 'Copy AWB number'} onPress={() => { Clipboard.setStringAsync(b.awb).then(() => setCopied(true)).catch(() => {}) }} /></View></Label>
      <Btn icon={PackageSearch} title="Track this parcel" onPress={() => navigation.navigate('Main', { screen: 'Track', params: { awb: b.awb } })} />
      <Btn tone="plain" icon={MessageCircle} title="Ask about this booking" onPress={() => contact(nav, `Booking ${b.awb}`, `Hi, I booked ${b.awb} with ${b.carrier}. Please confirm the pickup.`)} />
    </Screen>
  )
}

const Timeline = ({ events }: { events: TrackEvent[] }) => <View>{[...events].reverse().map((e, i) => (
  <Row key={i} style={{ alignItems: 'stretch' }}>
    <View style={{ alignItems: 'center', width: 16 }}><View style={{ width: 14, height: 14, borderRadius: 7, marginTop: 4, backgroundColor: i ? '#aebbd1' : c.blue }} />{i < events.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: c.line }} /> : null}</View>
    <View style={{ flex: 1, paddingBottom: 16 }}><T k="h3">{statusLabel(e.status)}</T><T k="muted">{e.description}</T><T k="small">{[e.location, day(e.created_at)].filter(Boolean).join(', ')}</T></View>
  </Row>))}</View>

export function Track({ route: r }: BottomTabScreenProps<Tabs, 'Track'>) {
  const nav = useNav()
  const { signedIn } = useStore()
  const [awb, setAwb] = useState('')
  const [res, setRes] = useState<Tracking | null>(null)
  const { busy, error, setError, run } = useAction()
  const find = (value: string) => {
    const code = value.trim().toUpperCase()
    setRes(null)
    if (code.length < 6) return setError('Enter your full AWB number.')
    void run(async () => setRes(await api<Tracking>(`/api/track/${encodeURIComponent(code)}`)))
  }
  useFocusEffect(useCallback(() => { // keep the open parcel up to date with admin changes
    const code = res?.awb
    if (!code) return
    const tick = () => { api<Tracking>(`/api/track/${encodeURIComponent(code)}`).then(x => setRes(old => (old?.awb === code ? x : old))).catch(() => {}) }
    tick()
    const timer = setInterval(tick, 30000)
    return () => clearInterval(timer)
  }, [res?.awb]))
  useEffect(() => { if (r.params?.awb) { setAwb(r.params.awb); find(r.params.awb) } }, [r.params?.awb])
  return (
    <Screen bottom>
      <T k="h1">Where is my parcel?</T>
      <Card><Field label="AWB number" value={awb} onChangeText={setAwb} autoCapitalize="characters" autoCorrect={false} placeholder="Starts with GBC" returnKeyType="search" onSubmitEditing={() => find(awb)} />
        <Btn icon={PackageSearch} title="Track" busy={busy} onPress={() => find(awb)} /></Card>
      {error ? <><Note tone="error">{error}</Note><Btn tone="plain" icon={MessageCircle} title="Get help with tracking" onPress={() => contact(nav, 'Tracking help', `Hi, please help me track ${awb || 'my parcel'}.`)} /></> : null}
      {res ? <Label><View style={{ padding: 16, gap: 14, paddingBottom: 10 }}>{res.destination_country ? <RouteLine air stops={routeOf(res)} /> : null}<Progress status={res.status} /><T k="muted">{res.awb} with {res.carrier}</T></View><Perforation />
        <View style={{ padding: 16, paddingTop: 10 }}><Timeline events={res.events} /></View></Label>
        : !error && !busy ? <Empty icon={Package} title={signedIn ? 'Pick a booking to track' : 'Your AWB is on your booking'} text={signedIn ? 'Open My bookings and tap Track. You do not need to type the number.' : 'Sign in to see every parcel you booked and track it with one tap.'} action={signedIn ? 'My bookings' : 'Sign in'} onPress={() => nav.navigate(signedIn ? 'Bookings' : 'SignIn')} /> : null}
    </Screen>
  )
}

export function Bookings() {
  const nav = useNav()
  const { signedIn } = useStore()
  const { data, error, refreshing, reload } = useLoad<Booking[]>('/api/bookings', signedIn, true)
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      {!signedIn ? <Empty icon={UserRound} title="Sign in first" text="Your bookings are saved in your account." action="Sign in" onPress={() => nav.navigate('SignIn')} />
        : error && !data ? <><Note tone="error">{error}</Note><Btn title="Try again" onPress={reload} /></> : !data ? <Loading />
          : !data.length ? <Empty icon={Package} title="No bookings yet" text="Compare prices and book your first parcel." action="See prices" onPress={() => nav.navigate('Main', { screen: 'Rates' })} />
            : data.map(b => <Label key={b.id}><View style={{ padding: 16, gap: 14, paddingBottom: 10 }}><RouteLine air={isAir(b)} stops={routeOf(b)} /><Progress status={b.status} /></View><Perforation />
              <View style={{ padding: 16, paddingTop: 8, gap: 12 }}><Row><View style={{ flex: 1 }}><T k="h3">{b.carrier}</T><T k="small">{b.awb}</T><T k="small">Booked {day(b.created_at)}, {b.chargeable_weight_kg} kg</T></View><T k="price">{rupees(b.estimated_price)}</T></Row>
                <Btn tone="plain" icon={PackageSearch} title="Track" onPress={() => nav.navigate('Main', { screen: 'Track', params: { awb: b.awb } })} /></View></Label>)}
    </Screen>
  )
}
