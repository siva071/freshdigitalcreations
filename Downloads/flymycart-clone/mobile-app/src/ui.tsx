import { Check, ChevronDown, ChevronRight, Minus, Plane, Plus, Truck, X, type LucideIcon } from 'lucide-react-native'
import JsBarcode from 'jsbarcode'
import React, { useMemo, useState } from 'react'
import { ActivityIndicator, FlatList, Image, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type ImageSourcePropType, type ImageStyle, type StyleProp, type TextInputProps, type TextProps, type ViewProps } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Rect } from 'react-native-svg'
import { CODE, STAGES, statusLabel } from './data'
import { c, f, readable, shade } from './theme'

const DARK = ['h1', 'h2', 'h3', 'price', 'code'] // headings use the admin panel's dark colour
type Kind = 'h1' | 'h2' | 'h3' | 'body' | 'muted' | 'small' | 'price' | 'code'
export const T = ({ k = 'body', color, b, style, ...p }: TextProps & { k?: Kind; color?: string; b?: boolean }) =>
  <Text accessibilityRole={k === 'h1' || k === 'h2' ? 'header' : undefined} {...p} style={[t[k], { color: DARK.includes(k) ? c.head : k === 'body' ? c.text : c.muted }, b ? { fontFamily: f.bold } : null, color ? { color } : null, style]} />
const t = StyleSheet.create({
  h1: { fontFamily: f.black, fontSize: 28, lineHeight: 35 },
  h2: { fontFamily: f.head, fontSize: 20, lineHeight: 26 },
  h3: { fontFamily: f.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: f.body, fontSize: 16, lineHeight: 24 },
  muted: { fontFamily: f.body, fontSize: 15, lineHeight: 21 },
  small: { fontFamily: f.medium, fontSize: 13, lineHeight: 18 },
  price: { fontFamily: f.black, fontSize: 23, lineHeight: 29 },
  code: { fontFamily: f.black, fontSize: 34, lineHeight: 42 },
})

export function Screen({ children, refreshing, onRefresh, bottom, flush }: { children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; bottom?: boolean; flush?: boolean }) {
  const inset = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'web' ? undefined : 'padding'} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 60}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: flush ? 0 : 16, gap: flush ? 0 : 16, paddingBottom: (flush ? 0 : 32) + (bottom ? 0 : inset.bottom) }}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.blue} colors={[c.blue]} /> : undefined}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
export const Card = ({ style, ...p }: ViewProps) => <View {...p} style={[{ backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.line, padding: 16, gap: 12 }, style]} />
export const Row = ({ style, ...p }: ViewProps) => <View {...p} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]} />
export const Head = ({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) =>
  <Row style={{ justifyContent: 'space-between' }}><T k="h2" style={{ flex: 1 }}>{title}</T>{action ? <Pressable accessibilityRole="button" hitSlop={12} onPress={onPress}><T b color={c.blue}>{action}</T></Pressable> : null}</Row>
/** Sideways list that runs to the screen edge */
export const Shelf = ({ children }: { children: React.ReactNode }) => <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>{children}</ScrollView>

export function Btn({ title, onPress, tone = 'blue', busy, disabled, icon: Icon }: { title: string; onPress: () => void; tone?: 'blue' | 'yellow' | 'navy' | 'plain' | 'danger' | 'green'; busy?: boolean; disabled?: boolean; icon?: LucideIcon }) {
  const [bg, fg] = { blue: [c.blue, c.onBlue], yellow: [c.yellow, c.onYellow], navy: [c.navy, readable('#ffffff', c.navy)], green: [c.wa, '#fff'], plain: [c.blueSoft, c.head], danger: [c.redSoft, shade(c.red, c.redSoft)] }[tone]
  const off = busy || disabled
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 52, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, opacity: off ? 0.55 : 1, transform: [{ scale: pressed ? 0.975 : 1 }] })}>
      {busy ? <ActivityIndicator color={fg} /> : Icon ? <Icon size={20} color={fg} /> : null}
      <Text style={{ color: fg, fontFamily: f.bold, fontSize: 17, textAlign: 'center', flexShrink: 1 }}>{title}</Text>
    </Pressable>
  )
}

export function Field({ label, hint, prefix, style, ...p }: TextInputProps & { label: string; hint?: string; prefix?: string }) {
  const [focus, setFocus] = useState(false)
  return (
    <View style={{ gap: 6, flex: style ? 1 : undefined }}>
      <T b style={{ fontSize: 15 }}>{label}</T>
      <View style={[s.input, { backgroundColor: c.card, borderColor: c.line }, focus && { borderColor: c.blue, backgroundColor: c.card }, p.multiline && { alignItems: 'flex-start' }]}>
        {prefix ? <T b>{prefix}</T> : null}
        <TextInput accessibilityLabel={label} placeholderTextColor="#6f7b93" {...p} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          style={[{ flex: 1, minWidth: 0, fontFamily: f.medium, fontSize: 17, color: c.head, paddingVertical: 13 }, p.multiline && { minHeight: 88, textAlignVertical: 'top' }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]} />
      </View>
      {hint ? <T k="small">{hint}</T> : null}
    </View>
  )
}

export function Select({ label, value, options, onChange, placeholder, children }: { label: string; value: string; options: string[]; onChange: (v: string) => void; placeholder: string; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const inset = useSafeAreaInsets()
  return (
    <View style={{ gap: 6 }}>
      {children ? null : <T b style={{ fontSize: 15 }}>{label}</T>}
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value || placeholder}`} onPress={() => setOpen(true)} style={children ? undefined : [s.input, { minHeight: 52, backgroundColor: c.card, borderColor: c.line }]}>
        {children ?? <><Text style={{ flex: 1, fontFamily: f.medium, fontSize: 17, color: value ? c.head : c.muted }}>{value || placeholder}</Text><ChevronDown size={20} color={c.head} /></>}
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable accessibilityLabel="Close list" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(7,18,46,.55)' }]} onPress={() => setOpen(false)} />
          <View style={{ backgroundColor: c.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '78%', paddingBottom: inset.bottom, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
            <Row style={{ padding: 16, justifyContent: 'space-between' }}><T k="h2">{label.replace(' *', '')}</T>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={() => setOpen(false)}><X color={c.head} /></Pressable></Row>
            <FlatList data={options} keyExtractor={x => x} renderItem={({ item }) => (
              <Pressable accessibilityRole="button" accessibilityLabel={item} accessibilityState={{ selected: item === value }} onPress={() => { onChange(item); setOpen(false) }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 16, borderTopWidth: 1, borderColor: c.line, backgroundColor: item === value ? c.yellowSoft : pressed ? c.bg : c.card })}>
                {CODE[item] ? <T style={{ fontFamily: f.head, fontSize: 16, width: 46 }} color={c.blue}>{CODE[item]}</T> : null}<T style={{ flex: 1 }}>{item}</T>{item === value ? <Check size={20} color={c.head} /> : null}
              </Pressable>)} />
          </View>
        </View>
      </Modal>
    </View>
  )
}

export function Segments<V extends string>({ options, value, onChange }: { options: [V, string, LucideIcon][]; value: V; onChange: (v: V) => void }) {
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 8 }}>{options.map(([v, label, Icon]) => { const on = v === value; return (
    <Pressable key={v} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(v)} style={{ flex: 1, minHeight: 52, borderRadius: 12, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.navy : c.card }}>
      <Icon size={19} color={on ? c.yellow : c.muted} /><Text style={{ fontFamily: f.bold, fontSize: 16, color: on ? '#fff' : c.head }}>{label}</Text></Pressable>) })}</View>
}

export const Note = ({ tone = 'info', children }: { tone?: 'info' | 'error' | 'ok' | 'warn'; children: React.ReactNode }) => {
  const [bg, fg] = { info: [c.blueSoft, c.head], error: [c.redSoft, shade(c.red, c.redSoft)], ok: [c.greenSoft, shade('#14532d', c.greenSoft)], warn: [c.yellowSoft, c.head] }[tone]
  return <View accessibilityLiveRegion="polite" accessibilityRole={tone === 'error' ? 'alert' : undefined} style={{ backgroundColor: bg, borderRadius: 10, padding: 12 }}><T k="muted" color={fg}>{children}</T></View>
}
export const Chip = ({ label, bg = c.blueSoft, fg = c.head }: { label: string; bg?: string; fg?: string }) =>
  <View style={{ backgroundColor: bg, borderRadius: 6, paddingHorizontal: 9, paddingVertical: 4, alignSelf: 'flex-start' }}><Text style={{ color: fg, fontSize: 13, fontFamily: f.bold }}>{label}</Text></View>

export function Stepper({ value, onChange, min = 0, max = 100, step = 1, name, unit }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; name: string; unit?: string }) {
  const btn = (Icon: LucideIcon, d: number, label: string) => {
    const off = d < 0 ? value <= min : value >= max
    return <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${name}`} disabled={off} onPress={() => onChange(Math.min(max, Math.max(min, value + d)))} style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? c.line : c.blueSoft, opacity: off ? 0.4 : 1 })}><Icon size={20} color={c.head} /></Pressable>
  }
  return <Row style={{ gap: 8 }}>{btn(Minus, -step, 'Less')}<T style={{ minWidth: unit ? 72 : 32, textAlign: 'center', fontFamily: f.head, fontSize: 18 }} color={c.head}>{value}{unit ? ` ${unit}` : ''}</T>{btn(Plus, step, 'More')}</Row>
}

export function LinkRow({ icon: Icon, title, sub, onPress, last }: { icon: LucideIcon; title: string; sub?: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 8, opacity: pressed ? 0.6 : 1, borderBottomWidth: last ? 0 : 1, borderColor: c.line })}>
      <Icon size={22} color={c.blue} /><View style={{ flex: 1 }}><T k="h3">{title}</T>{sub ? <T k="small">{sub}</T> : null}</View><ChevronRight size={18} color={c.muted} />
    </Pressable>
  )
}

/** Picture that quietly falls back when it cannot load */
export function Pic({ source, label, style, fallback = null }: { source: ImageSourcePropType | null; label: string; style: StyleProp<ImageStyle>; fallback?: React.ReactNode }) {
  const key = source && typeof source === 'object' && 'uri' in source ? source.uri : String(source)
  const [bad, setBad] = useState<string | undefined>()
  return source && bad !== key ? <Image source={source} accessibilityLabel={label} resizeMode="cover" onError={() => setBad(key)} style={style} /> : <>{fallback}</>
}

/* ---- The courier label: the one shape that ties quote, booking and tracking together ---- */
export function Perforation({ bg = c.bg }: { bg?: string }) {
  const hole = { width: 18, height: 18, borderRadius: 9, backgroundColor: bg } as const
  return <View style={{ flexDirection: 'row', alignItems: 'center', height: 18 }}><View style={[hole, { marginLeft: -9 }]} /><View style={{ flex: 1, flexDirection: 'row', overflow: 'hidden', gap: 6, paddingHorizontal: 8 }}>{Array.from({ length: 48 }, (_, i) => <View key={i} style={{ width: 7, height: 2, backgroundColor: c.line }} />)}</View><View style={[hole, { marginRight: -9 }]} /></View>
}
export const Label = ({ children, style }: ViewProps) => <View style={[{ backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }, style]}>{children}</View>

type Stop = { code: string; name: string }
export const routeOf = (x: { shipment_type?: string; destination_country: string; pickup_pincode?: string; delivery_pincode?: string }): [Stop, Stop] =>
  x.destination_country ? [{ code: 'IND', name: 'India' }, { code: CODE[x.destination_country] ?? x.destination_country.slice(0, 3).toUpperCase(), name: x.destination_country }]
    : [{ code: x.pickup_pincode || 'IND', name: x.pickup_pincode ? 'Pickup pincode' : 'India' }, { code: x.delivery_pincode || 'IND', name: x.delivery_pincode ? 'Delivery pincode' : 'India' }]
export function RouteLine({ stops: [from, to], air }: { stops: [Stop, Stop]; air: boolean }) {
  const Icon = air ? Plane : Truck
  const small = from.code.length > 3 ? { fontSize: 23, lineHeight: 42 } : null
  return <View accessible accessibilityLabel={`${from.name} ${from.code} to ${to.name} ${to.code}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    <View><T k="code" style={small}>{from.code}</T><T k="small">{from.name}</T></View>
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -16 }}><View style={{ flex: 1, height: 2, backgroundColor: c.line }} /><Icon size={24} color={c.blue} style={air ? { transform: [{ rotate: '45deg' }] } : undefined} /><View style={{ flex: 1, height: 2, backgroundColor: c.line }} /></View>
    <View style={{ alignItems: 'flex-end', maxWidth: '40%' }}><T k="code" style={small}>{to.code}</T><T k="small" style={{ textAlign: 'right' }}>{to.name}</T></View>
  </View>
}
/** A real Code 128 barcode, so branch staff can scan the AWB from the phone */
export function Barcode({ value }: { value: string }) {
  const bits = useMemo(() => { try { const o: { encodings?: { data: string }[] } = {}; JsBarcode(o, value, { format: 'CODE128' }); return (o.encodings ?? []).map(e => e.data).join('') } catch { return '' } }, [value])
  if (!bits) return null
  const bars: [number, number][] = []
  for (let i = 0; i < bits.length; i++) if (bits[i] === '1') { let w = 1; while (bits[i + w] === '1') w++; bars.push([i, w]); i += w }
  return <View style={{ backgroundColor: '#fff', paddingVertical: 4 }} accessibilityLabel={`Barcode for ${value}`}><Svg width="100%" height={58} viewBox={`-10 0 ${bits.length + 20} 58`} preserveAspectRatio="none">{bars.map(([x, w]) => <Rect key={x} x={x} y={0} width={w} height={58} fill="#000" />)}</Svg></View>
}
export function Progress({ status }: { status: string }) {
  const at = STAGES.indexOf(status)
  if (at < 0) return <Chip label={statusLabel(status)} />
  return <View style={{ gap: 8 }} accessible accessibilityLabel={`${statusLabel(status)}, step ${at + 1} of ${STAGES.length}`}>
    <Row style={{ justifyContent: 'space-between' }}><T style={{ fontFamily: f.head, fontSize: 18 }} color={at === 5 ? c.green : c.blue}>{statusLabel(status)}</T><T k="small">Step {at + 1} of {STAGES.length}</T></Row>
    <View style={{ flexDirection: 'row', gap: 4 }}>{STAGES.map((x, i) => <View key={x} style={{ flex: 1, height: 7, borderRadius: 2, backgroundColor: i <= at ? (at === 5 ? c.green : c.blue) : c.line }} />)}</View></View>
}

export const Loading = () => <View style={{ padding: 40 }}><ActivityIndicator size="large" color={c.blue} accessibilityLabel="Loading" /></View>
export const Empty = ({ title, text, action, onPress, icon: Icon }: { title: string; text: string; action?: string; onPress?: () => void; icon?: LucideIcon }) =>
  <Card style={{ alignItems: 'center', paddingVertical: 36 }}>{Icon ? <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}><Icon size={34} color={c.onYellow} /></View> : null}<T k="h2" style={{ textAlign: 'center' }}>{title}</T><T k="muted" style={{ textAlign: 'center' }}>{text}</T>{action && onPress ? <Btn title={action} onPress={onPress} /> : null}</Card>

const s = StyleSheet.create({ input: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14 } })
