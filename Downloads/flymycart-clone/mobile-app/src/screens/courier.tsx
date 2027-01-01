import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import * as Clipboard from 'expo-clipboard'
import { CircleCheck, Copy, PackageSearch } from 'lucide-react-native'
import { useFocusEffect } from '@react-navigation/native'
import React, { useCallback, useEffect, useState } from 'react'
import { View } from 'react-native'
import { api, type Booking, type QuoteResult, type Shipment, type TrackEvent, type Tracking } from '../api'
import { CATEGORIES, COUNTRIES, day, rupees, statusLabel, validPhone, validPin } from '../data'
import { useAction, useLoad } from '../hooks'
import { contact, useNav, type Stack, type Tabs } from '../nav'
import { useStore } from '../store'
import { c } from '../theme'
import { Btn, Card, Chip, Empty, Field, Loading, Note, Row, Screen, Segments, Select, T } from '../ui'

const digits = (v: string) => v.replace(/\D/g, '')
const decimal = (v: string) => v.replace(',', '.').replace(/[^\d.]/g, '')
const route = (s: { shipment_type: string; destination_country: string; pickup_pincode?: string; delivery_pincode?: string }) =>
  s.shipment_type === 'domestic' ? (s.pickup_pincode ? `${s.pickup_pincode} to ${s.delivery_pincode}` : 'Inside India') : `India to ${s.destination_country}`

export function Rates({ route: r }: BottomTabScreenProps<Tabs, 'Rates'>) {
  const nav = useNav()
  const { user } = useStore()
  const [type, setType] = useState<'international' | 'domestic'>('international')
  const [country, setCountry] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [category, setCategory] = useState('')
  const [weight, setWeight] = useState('')
  const [phone, setPhone] = useState('')
  const [dims, setDims] = useState(['', '', ''])
  const { busy, error, setError, run } = useAction()

  useEffect(() => { // values sent from the Home quick quote
    const p = r.params
    if (!p?.at) return
    if (p.type) setType(p.type)
    if (p.country) setCountry(p.country)
    if (p.category) setCategory(p.category)
    if (p.weight) setWeight(p.weight)
    setError('')
  }, [r.params?.at])
  useEffect(() => { if (user?.phone && !phone) setPhone(digits(user.phone).slice(-10)) }, [user])

  const submit = () => {
    const kg = parseFloat(weight)
    const size = dims.map(d => parseFloat(d) || 0)
    const filled = size.filter(x => x > 0).length
    if (type === 'international' && !country) return setError('Select the destination country.')
    if (type === 'domestic' && (!validPin(from) || !validPin(to))) return setError('Enter a 6-digit pickup pincode and delivery pincode.')
    if (!category) return setError('Select the package category.')
    if (!(kg > 0)) return setError('Enter the weight in kg.')
    if (!validPhone(phone)) return setError('Enter a 10-digit Indian mobile number.')
    if (filled > 0 && filled < 3) return setError('Enter length, width and height, or leave all three empty.')
    const shipment: Shipment = {
      shipment_type: type, category, weight_kg: kg, destination_country: type === 'international' ? country : '',
      pickup_pincode: type === 'domestic' ? from : '', delivery_pincode: type === 'domestic' ? to : '',
      length_cm: size[0] || null, width_cm: size[1] || null, height_cm: size[2] || null,
    }
    void run(async () => { const result = await api<QuoteResult>('/api/rates/quote', 'POST', shipment); nav.navigate('Results', { shipment, phone, result }) })
  }
  return (
    <Screen bottom>
      <Segments value={type} onChange={v => { setType(v); setError('') }} options={[['international', 'International'], ['domestic', 'Domestic']]} />
      <Card style={{ gap: 16 }}>
        {type === 'international'
          ? <Select label="Destination country *" value={country} options={COUNTRIES} onChange={setCountry} placeholder="Select country" />
          : <Row style={{ alignItems: 'flex-start' }}><Field style={{}} label="Pickup pincode *" value={from} onChangeText={v => setFrom(digits(v))} maxLength={6} keyboardType="number-pad" placeholder="560043" />
            <Field style={{}} label="Delivery pincode *" value={to} onChangeText={v => setTo(digits(v))} maxLength={6} keyboardType="number-pad" placeholder="110001" /></Row>}
        <Select label="Package category *" value={category} options={CATEGORIES} onChange={setCategory} placeholder="Select category" />
        <Field label="Weight in kg *" value={weight} onChangeText={v => setWeight(decimal(v))} keyboardType="decimal-pad" placeholder="For example 2.5" />
        <View style={{ gap: 6 }}>
          <Row style={{ alignItems: 'flex-end', gap: 8 }}>{['Length cm', 'Width cm', 'Height cm'].map((l, i) =>
            <Field key={l} style={{}} label={l} value={dims[i]} onChangeText={v => setDims(dims.map((x, j) => (j === i ? decimal(v) : x)))} keyboardType="decimal-pad" placeholder="0" />)}</Row>
          <T k="small">Size is optional, but big light boxes cost more. Carriers bill the higher of actual weight and size weight (L × W × H ÷ 5000), minimum 0.5 kg.</T>
        </View>
        <Field label="Mobile number *" prefix="+91" value={phone} onChangeText={v => setPhone(digits(v))} maxLength={10} keyboardType="phone-pad" placeholder="10-digit number" />
        {error ? <Note tone="error">{error}</Note> : null}
        <Btn title="Get a quote" busy={busy} onPress={submit} />
      </Card>
    </Screen>
  )
}

export function Results({ route: r, navigation }: NativeStackScreenProps<Stack, 'Results'>) {
  const { shipment, phone, result } = r.params
  const rows = [...result.quotes].sort((a, b) => a.price - b.price)
  return (
    <Screen>
      <Card style={{ gap: 4 }}><T k="h2">{route(shipment)}</T><T k="muted">{shipment.category} · billed weight {result.chargeable_weight_kg} kg</T>
        {result.dimensional_weight_kg > shipment.weight_kg ? <T k="small">Billed by size, because the box size weight is {result.dimensional_weight_kg} kg.</T> : null}</Card>
      {rows.map((q, i) => (
        <Card key={q.carrier}>
          {i === 0 ? <Chip label="Lowest price" bg={c.yellow} /> : null}
          <Row style={{ justifyContent: 'space-between' }}><View style={{ flex: 1 }}><T k="h3">{q.carrier}</T><T k="muted">{q.transit.replace('-', ' to ').toLowerCase()}</T></View><T k="price">{rupees(q.price)}</T></Row>
          <Btn title={`Book ${q.carrier}`} tone={i === 0 ? 'blue' : 'plain'} onPress={() => navigation.navigate('Book', { shipment, phone, quote: q })} />
        </Card>))}
      <Note tone="warn">These prices are estimates. Our team confirms the final price after weighing your parcel at pickup.</Note>
    </Screen>
  )
}

export function Book({ route: r, navigation }: NativeStackScreenProps<Stack, 'Book'>) {
  const { shipment, phone, quote } = r.params
  const { signedIn } = useStore()
  const [pickup, setPickup] = useState('')
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const { busy, error, setError, run } = useAction()
  const submit = () => {
    if (pickup.trim().length < 10) return setError('Enter the full pickup address.')
    if (!name.trim()) return setError('Enter the receiver name.')
    if (address.trim().length < 10) return setError('Enter the full receiver address.')
    void run(async () => {
      const booking = await api<Booking>('/api/bookings', 'POST', { ...shipment, carrier: quote.carrier, phone, pickup_address: pickup.trim(), receiver_name: name.trim(), receiver_address: address.trim() })
      navigation.reset({ index: 1, routes: [{ name: 'Main' }, { name: 'Booked', params: { booking } }] })
    })
  }
  return (
    <Screen>
      <Card style={{ gap: 4 }}><Row style={{ justifyContent: 'space-between' }}><T k="h2" style={{ flex: 1 }}>{quote.carrier}</T><T k="price">{rupees(quote.price)}</T></Row>
        <T k="muted">{route(shipment)} · {shipment.category} · {shipment.weight_kg} kg</T><T k="small">Estimated price. Pay nothing now.</T></Card>
      {!signedIn ? <Card><T k="h2">Sign in to book</T><T k="muted">Your account keeps your bookings and AWB numbers. This quote will stay here.</T>
        <Btn title="Sign in" onPress={() => navigation.navigate('SignIn')} /><Btn tone="plain" title="Create an account" onPress={() => navigation.navigate('SignUp')} /></Card>
        : <Card style={{ gap: 16 }}>
          <Field label="Pickup address *" value={pickup} onChangeText={setPickup} multiline placeholder="House, street, area, city, pincode" />
          <Field label="Receiver name *" value={name} onChangeText={setName} autoCapitalize="words" maxLength={120} placeholder="Full name" />
          <Field label="Receiver address *" value={address} onChangeText={setAddress} multiline placeholder="Address, city, postcode, country, phone" />
          <T k="small">We will call +91 {phone} to confirm the pickup.</T>
          {error ? <Note tone="error">{error}</Note> : null}
          <Btn title="Confirm booking" busy={busy} onPress={submit} />
        </Card>}
    </Screen>
  )
}

export function Booked({ route: r, navigation }: NativeStackScreenProps<Stack, 'Booked'>) {
  const { booking: b } = r.params
  const nav = useNav()
  const [copied, setCopied] = useState(false)
  return (
    <Screen>
      <Card style={{ alignItems: 'center', paddingVertical: 24 }}><CircleCheck size={52} color={c.green} /><T k="h1">Booking sent</T>
        <T k="muted">Your AWB number</T><T k="h2" selectable>{b.awb}</T>
        <Btn tone="plain" icon={Copy} title={copied ? 'Copied' : 'Copy AWB number'} onPress={() => { Clipboard.setStringAsync(b.awb).then(() => setCopied(true)).catch(() => {}) }} /></Card>
      <Card><T k="h3">What happens next</T><T>1. Our team calls you to fix a pickup time.</T><T>2. We weigh the parcel and confirm the final price. The estimate is {rupees(b.estimated_price)}.</T><T>3. We dispatch it and update the tracking.</T></Card>
      <Btn icon={PackageSearch} title="Track this parcel" onPress={() => navigation.navigate('Main', { screen: 'Track', params: { awb: b.awb } })} />
      <Btn tone="plain" title="Ask about this booking" onPress={() => contact(nav, `Booking ${b.awb}`, `Hi, I booked ${b.awb} with ${b.carrier}. Please confirm the pickup.`)} />
    </Screen>
  )
}

const Timeline = ({ events }: { events: TrackEvent[] }) => <View>{[...events].reverse().map((e, i) => (
  <Row key={i} style={{ alignItems: 'stretch' }}>
    <View style={{ alignItems: 'center', width: 16 }}><View style={{ width: 14, height: 14, borderRadius: 7, marginTop: 4, backgroundColor: i ? '#b9c6e0' : c.blue }} />{i < events.length - 1 ? <View style={{ flex: 1, width: 2, backgroundColor: c.line }} /> : null}</View>
    <View style={{ flex: 1, paddingBottom: 16 }}><T k="h3">{statusLabel(e.status)}</T><T k="muted">{e.description}</T><T k="small">{[e.location, day(e.created_at)].filter(Boolean).join(' · ')}</T></View>
  </Row>))}</View>

export function Track({ route: r }: BottomTabScreenProps<Tabs, 'Track'>) {
  const nav = useNav()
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
      <Card><T k="h2">Track your shipment</T><T k="muted">Enter the AWB number from your booking.</T>
        <Field label="AWB number" value={awb} onChangeText={setAwb} autoCapitalize="characters" autoCorrect={false} placeholder="FMC..." returnKeyType="search" onSubmitEditing={() => find(awb)} />
        <Btn icon={PackageSearch} title="Track" busy={busy} onPress={() => find(awb)} /></Card>
      {error ? <><Note tone="error">{error}</Note><Btn tone="plain" title="Get help with tracking" onPress={() => contact(nav, 'Tracking help', `Hi, please help me track ${awb || 'my parcel'}.`)} /></> : null}
      {res ? <Card><Row style={{ justifyContent: 'space-between' }}><T k="h3" style={{ flex: 1 }}>{res.awb}</T><Chip label={statusLabel(res.status)} /></Row>
        <T k="muted">{[res.carrier, res.destination_country].filter(Boolean).join(' · ')}</T><Timeline events={res.events} /></Card> : null}
    </Screen>
  )
}

export function Bookings() {
  const nav = useNav()
  const { signedIn } = useStore()
  const { data, error, refreshing, reload } = useLoad<Booking[]>('/api/bookings', signedIn, true)
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      {!signedIn ? <Empty title="Sign in first" text="Sign in to see your bookings." action="Sign in" onPress={() => nav.navigate('SignIn')} />
        : error && !data ? <><Note tone="error">{error}</Note><Btn title="Try again" onPress={reload} /></> : !data ? <Loading />
          : !data.length ? <Empty title="No bookings yet" text="Compare prices and book your first parcel." action="Get a quote" onPress={() => nav.navigate('Main', { screen: 'Rates' })} />
            : data.map(b => <Card key={b.id}><Row style={{ justifyContent: 'space-between' }}><T k="h3" style={{ flex: 1 }}>{b.awb}</T><Chip label={statusLabel(b.status)} /></Row>
              <T k="muted">{route(b)} · {b.carrier} · {b.chargeable_weight_kg} kg</T><T k="muted">{day(b.created_at)} · estimate {rupees(b.estimated_price)}</T>
              <Btn tone="plain" title="Track" onPress={() => nav.navigate('Main', { screen: 'Track', params: { awb: b.awb } })} /></Card>)}
    </Screen>
  )
}
