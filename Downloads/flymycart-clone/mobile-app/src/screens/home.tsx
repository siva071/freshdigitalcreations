import { ChevronDown, ChevronUp, Globe, MapPinned, MessageCircle, PackageSearch, Phone, ShoppingBag, Truck, type LucideIcon } from 'lucide-react-native'
import React, { useState } from 'react'
import { Linking, Pressable, View } from 'react-native'
import { brand } from '../brand'
import { CARRIERS, CATEGORIES, COUNTRIES, FAQS } from '../data'
import { contact, useNav } from '../nav'
import { c } from '../theme'
import { Btn, Card, Chip, Row, Screen, Select, Stepper, T } from '../ui'

export function Home() {
  const nav = useNav()
  const [country, setCountry] = useState('United States')
  const [category, setCategory] = useState('')
  const [weight, setWeight] = useState(2)
  const services: [LucideIcon, string, string, () => void][] = [
    [Globe, 'International', 'Parcels abroad', () => nav.navigate('Main', { screen: 'Rates', params: { type: 'international', at: Date.now() } })],
    [Truck, 'Domestic', 'Across India', () => nav.navigate('Main', { screen: 'Rates', params: { type: 'domestic', at: Date.now() } })],
    [ShoppingBag, brand.shopName, 'Indian products', () => nav.navigate('Main', { screen: 'Shop' })],
    [PackageSearch, 'Track', 'By AWB number', () => nav.navigate('Main', { screen: 'Track' })],
  ]
  return (
    <Screen bottom>
      <View style={{ backgroundColor: c.navy, borderRadius: 20, padding: 20, gap: 8 }}>
        <Chip label={brand.tagline} bg={c.yellow} />
        <T k="h1" color="#fff">Compare courier prices. <T k="h1" color={c.yellow}>Book in minutes.</T></T>
        <T color="#cdd8f0">Send documents and parcels from India to the world.</T>
      </View>
      <Card>
        <T k="h2">Quick quote</T>
        <Select label="Destination country" value={country} options={COUNTRIES} onChange={setCountry} placeholder="Select country" />
        <Select label="What are you sending?" value={category} options={CATEGORIES} onChange={setCategory} placeholder="Select category" />
        <Row style={{ justifyContent: 'space-between' }}><View><T k="h3">Weight in kg</T><T k="small">We weigh it again at pickup</T></View>
          <Stepper name="weight" value={weight} min={1} max={70} onChange={setWeight} /></Row>
        <Btn title="Compare carrier rates" onPress={() => nav.navigate('Main', { screen: 'Rates', params: { type: 'international', country, category, weight: String(weight), at: Date.now() } })} />
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{services.map(([Icon, title, sub, go]) => (
        <Pressable key={title} accessibilityRole="button" accessibilityLabel={`${title}, ${sub}`} onPress={go} style={({ pressed }) => ({ flexGrow: 1, flexBasis: '45%', opacity: pressed ? 0.7 : 1 })}>
          <Card style={{ gap: 6 }}><Icon size={26} color={c.blue} /><T k="h3">{title}</T><T k="small">{sub}</T></Card></Pressable>))}</View>
      <T k="h2">Carriers you can compare</T>
      <Card style={{ gap: 0, paddingVertical: 4 }}>{CARRIERS.map((x, i) => (
        <Row key={x.name} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: x.color }} />
          <View style={{ flex: 1 }}><T k="h3">{x.name}</T><T k="small">{x.best}</T></View><T k="muted">{x.transit}</T></Row>))}</Card>
      <T k="h2">Common questions</T>
      <Faqs />
      <Card style={{ backgroundColor: c.navy }}>
        <T k="h2" color="#fff">Need help with a parcel?</T><T color="#cdd8f0">Tell us the destination and weight. We reply with the price and the papers you need.</T>
        <Btn tone="yellow" icon={MessageCircle} title={brand.whatsapp ? 'Chat on WhatsApp' : 'Send an enquiry'} onPress={() => contact(nav, 'Shipping quote', `Hi ${brand.name}, I want a shipping quote.`)} />
        {brand.phone ? <Btn tone="plain" icon={Phone} title={`Call ${brand.phone}`} onPress={() => { void Linking.openURL(`tel:${brand.phone.replace(/\s/g, '')}`) }} /> : null}
        {brand.branches.length ? <Btn tone="plain" icon={MapPinned} title="Find a branch" onPress={() => nav.navigate('Branches')} /> : null}
      </Card>
    </Screen>
  )
}

export function Faqs() {
  const [open, setOpen] = useState(-1)
  return <Card style={{ gap: 0, paddingVertical: 4 }}>{FAQS.map(([q, a], i) => (
    <View key={q} style={{ borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === i }} onPress={() => setOpen(open === i ? -1 : i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, paddingVertical: 10 }}>
        <T k="h3" style={{ flex: 1 }}>{q}</T>{open === i ? <ChevronUp size={18} color={c.muted} /> : <ChevronDown size={18} color={c.muted} />}</Pressable>
      {open === i ? <T k="muted" style={{ paddingBottom: 14 }}>{a}</T> : null}</View>))}</Card>
}
