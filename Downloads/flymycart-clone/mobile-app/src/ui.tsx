import { Check, ChevronDown, ChevronRight, Minus, Plus, X, type LucideIcon } from 'lucide-react-native'
import React, { useState } from 'react'
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextProps, type ViewProps } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { c } from './theme'

type Kind = 'h1' | 'h2' | 'h3' | 'body' | 'muted' | 'small' | 'price'
export const T = ({ k = 'body', color, style, ...p }: TextProps & { k?: Kind; color?: string }) =>
  <Text accessibilityRole={k === 'h1' || k === 'h2' ? 'header' : undefined} {...p} style={[t[k], color ? { color } : null, style]} />
const t = StyleSheet.create({
  h1: { fontSize: 28, lineHeight: 34, fontWeight: '900', color: c.navy },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '800', color: c.navy },
  h3: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: c.navy },
  body: { fontSize: 15, lineHeight: 22, color: c.text },
  muted: { fontSize: 14, lineHeight: 20, color: c.muted },
  small: { fontSize: 12.5, lineHeight: 18, color: c.muted },
  price: { fontSize: 20, lineHeight: 26, fontWeight: '800', color: c.blue },
})

export function Screen({ children, refreshing, onRefresh, bottom }: { children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; bottom?: boolean }) {
  const inset = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'web' ? undefined : 'padding'} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 60}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 28 + (bottom ? 0 : inset.bottom) }}
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
export const Card = ({ style, ...p }: ViewProps) => <View {...p} style={[{ backgroundColor: c.card, borderRadius: 16, padding: 16, gap: 12, borderWidth: 1, borderColor: c.line }, style]} />
export const Row = ({ style, ...p }: ViewProps) => <View {...p} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]} />

export function Btn({ title, onPress, tone = 'blue', busy, disabled, icon: Icon }: { title: string; onPress: () => void; tone?: 'blue' | 'yellow' | 'navy' | 'plain' | 'danger'; busy?: boolean; disabled?: boolean; icon?: LucideIcon }) {
  const bg = { blue: c.blue, yellow: c.yellow, navy: c.navy, plain: c.card, danger: c.card }[tone]
  const fg = { blue: '#fff', yellow: c.navy, navy: '#fff', plain: c.navy, danger: c.red }[tone]
  const off = busy || disabled
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 48, borderRadius: 24, paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, borderWidth: 1, borderColor: tone === 'plain' || tone === 'danger' ? c.line : bg, opacity: off ? 0.55 : pressed ? 0.8 : 1 })}>
      {busy ? <ActivityIndicator color={fg} /> : Icon ? <Icon size={18} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '700', fontSize: 15, textAlign: 'center', flexShrink: 1 }}>{title}</Text>
    </Pressable>
  )
}

export function Field({ label, hint, prefix, style, ...p }: TextInputProps & { label: string; hint?: string; prefix?: string }) {
  const [focus, setFocus] = useState(false)
  return (
    <View style={{ gap: 6, flex: style ? 1 : undefined }}>
      <T k="h3" style={{ fontSize: 14 }}>{label}</T>
      <View style={[s.input, focus && { borderColor: c.blue }, p.multiline && { alignItems: 'flex-start' }]}>
        {prefix ? <T style={{ fontWeight: '700' }}>{prefix}</T> : null}
        <TextInput accessibilityLabel={label} placeholderTextColor="#7c879e" {...p} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          style={[{ flex: 1, minWidth: 0, fontSize: 16, color: c.text, paddingVertical: 12 }, p.multiline && { minHeight: 84, textAlignVertical: 'top' }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]} />
      </View>
      {hint ? <T k="small">{hint}</T> : null}
    </View>
  )
}

export function Select({ label, value, options, onChange, placeholder }: { label: string; value: string; options: string[]; onChange: (v: string) => void; placeholder: string }) {
  const [open, setOpen] = useState(false)
  const inset = useSafeAreaInsets()
  return (
    <View style={{ gap: 6 }}>
      <T k="h3" style={{ fontSize: 14 }}>{label}</T>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value || placeholder}`} onPress={() => setOpen(true)} style={[s.input, { minHeight: 48 }]}>
        <Text style={{ flex: 1, fontSize: 16, color: value ? c.text : '#66718a' }}>{value || placeholder}</Text>
        <ChevronDown size={20} color={c.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable accessibilityLabel="Close list" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(7,18,46,.5)' }]} onPress={() => setOpen(false)} />
          <View style={{ backgroundColor: c.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '75%', paddingBottom: inset.bottom }}>
            <Row style={{ padding: 16, justifyContent: 'space-between' }}><T k="h2">{label.replace(' *', '')}</T>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={() => setOpen(false)}><X color={c.navy} /></Pressable></Row>
            <FlatList data={options} keyExtractor={x => x} renderItem={({ item }) => (
              <Pressable accessibilityRole="button" accessibilityState={{ selected: item === value }} onPress={() => { onChange(item); setOpen(false) }}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingHorizontal: 16, borderTopWidth: 1, borderColor: c.line, backgroundColor: pressed || item === value ? c.blueSoft : c.card })}>
                <T style={{ flex: 1 }}>{item}</T>{item === value ? <Check size={18} color={c.blue} /> : null}
              </Pressable>)} />
          </View>
        </View>
      </Modal>
    </View>
  )
}

export function Segments<V extends string>({ options, value, onChange }: { options: [V, string][]; value: V; onChange: (v: V) => void }) {
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: '#e3e8f2', borderRadius: 24, padding: 4 }}>{options.map(([v, label]) => (
    <Pressable key={v} accessibilityRole="tab" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)} style={{ flex: 1, minHeight: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: v === value ? c.navy : 'transparent' }}>
      <Text style={{ fontWeight: '700', color: v === value ? '#fff' : c.navy }}>{label}</Text></Pressable>))}</View>
}

export const Note = ({ tone = 'info', children }: { tone?: 'info' | 'error' | 'ok' | 'warn'; children: React.ReactNode }) => {
  const [bg, fg] = { info: [c.blueSoft, c.navy], error: [c.redSoft, c.red], ok: [c.greenSoft, '#14532d'], warn: [c.amberSoft, '#713f12'] }[tone]
  return <View accessibilityLiveRegion="polite" accessibilityRole={tone === 'error' ? 'alert' : undefined} style={{ backgroundColor: bg, borderRadius: 12, padding: 12 }}><T k="muted" color={fg}>{children}</T></View>
}
export const Chip = ({ label, bg = c.blueSoft, fg = c.navy }: { label: string; bg?: string; fg?: string }) =>
  <View style={{ backgroundColor: bg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}><Text style={{ color: fg, fontSize: 12, fontWeight: '700' }}>{label}</Text></View>

export function Stepper({ value, onChange, min = 0, max = 100, step = 1, name }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; name: string }) {
  const b = (Icon: LucideIcon, d: number, label: string) => {
    const off = d < 0 ? value <= min : value >= max
    return <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${name}`} disabled={off} onPress={() => onChange(Math.min(max, Math.max(min, value + d)))} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.blueSoft, opacity: off ? 0.4 : 1 }}><Icon size={18} color={c.navy} /></Pressable>
  }
  return <Row style={{ gap: 8 }}>{b(Minus, -step, 'Less')}<T k="h3" style={{ minWidth: 32, textAlign: 'center' }}>{value}</T>{b(Plus, step, 'More')}</Row>
}

export function LinkRow({ icon: Icon, title, sub, onPress, last }: { icon: LucideIcon; title: string; sub?: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 8, opacity: pressed ? 0.6 : 1, borderBottomWidth: last ? 0 : 1, borderColor: c.line })}>
      <Icon size={21} color={c.blue} /><View style={{ flex: 1 }}><T k="h3">{title}</T>{sub ? <T k="small">{sub}</T> : null}</View><ChevronRight size={18} color={c.muted} />
    </Pressable>
  )
}
export const Loading = () => <View style={{ padding: 40 }}><ActivityIndicator size="large" color={c.blue} accessibilityLabel="Loading" /></View>
export const Empty = ({ title, text, action, onPress }: { title: string; text: string; action?: string; onPress?: () => void }) =>
  <Card style={{ alignItems: 'center', paddingVertical: 32 }}><T k="h2" style={{ textAlign: 'center' }}>{title}</T><T k="muted" style={{ textAlign: 'center' }}>{text}</T>{action && onPress ? <Btn title={action} onPress={onPress} /> : null}</Card>

const s = StyleSheet.create({ input: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.card, borderWidth: 1.5, borderColor: '#c5cddc', borderRadius: 12, paddingHorizontal: 14 } })
