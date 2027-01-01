import * as Clipboard from 'expo-clipboard'
import { Copy, Plus, Search, ShoppingCart } from 'lucide-react-native'
import React, { useEffect, useState } from 'react'
import { Image, Pressable, View, type ImageSourcePropType } from 'react-native'
import type { Product } from '../api'
import { brand } from '../brand'
import { rupees, SHOP_BRANDS } from '../data'
import { useLoad } from '../hooks'
import { contact, useNav } from '../nav'
import { photo } from '../picture'
import { useStore } from '../store'
import { c } from '../theme'
import { Btn, Card, Chip, Empty, Field, Head, Label, Loading, Note, Row, Screen, Shelf, Stepper, T } from '../ui'
import { Thumb } from './checkout'

const COLLECTIONS: [string, ImageSourcePropType][] = [['Ethnic wear', photo.ethnic], ['Gifts and decor', photo.decor], ['Pooja items', photo.pooja], ['Pickles', photo.pickles], ['Sweets and snacks', photo.snacks], ['Kitchen', photo.kitchen], ['Diwali', photo.diwali], ['Holi', photo.holi], ['Golu dolls', photo.golu], ['Christmas', photo.christmas], ['New Year', photo.newyear]]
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
