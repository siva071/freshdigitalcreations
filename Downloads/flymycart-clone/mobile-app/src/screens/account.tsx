import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import * as Clipboard from 'expo-clipboard'
import { BookOpen, CircleHelp, CirclePlay, Copy, FileText, LogOut, MapPinned, MessageCircle, Package, Shield, ShoppingBag, Store, Tag, UserRound } from 'lucide-react-native'
import React, { useState } from 'react'
import { Image, Linking, Pressable, View } from 'react-native'
import { api, DEMO, type Guide as GuidePage, type Offer } from '../api'
import { brand } from '../brand'
import { day, validEmail, validPhone } from '../data'
import { POSTS, postPhoto } from '../blog'
import { useAction, useLoad } from '../hooks'
import { useNav, type Stack } from '../nav'
import { live, useSite } from '../site'
import { useStore } from '../store'
import { c, f as font } from '../theme'
import { photo, picture } from '../picture'
import { Btn, Card, Chip, Empty, Field, LinkRow, Loading, Note, Pic, Row, Screen, T } from '../ui'
import { Faqs, PostCard } from './home'

export function Account() {
  useSite()
  const nav = useNav()
  const { signedIn, user, signOut } = useStore()
  return (
    <Screen bottom>
      {signedIn ? <Card style={{ backgroundColor: c.navy, flexDirection: 'row', alignItems: 'center', padding: 20, gap: 16 }}><View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}><T style={{ fontFamily: font.black, fontSize: 24, lineHeight: 32 }} color={c.onYellow}>{(user?.name ?? '?').charAt(0).toUpperCase()}</T></View>
        <View style={{ flex: 1 }}><T k="h2" color="#fff">{user ? `Hello, ${user.name}` : 'Signed in'}</T>{user ? <T k="muted" color={c.onNavy}>{user.email}</T> : null}</View></Card>
        : <Card style={{ padding: 0, overflow: 'hidden' }}><Image source={photo.team} accessibilityLabel="Parcels going around the world" style={{ width: '100%', height: 170 }} /><View style={{ padding: 16, paddingTop: 4, gap: 12 }}><T k="h2">Book faster with an account</T><T k="muted">See your parcels and orders in one place. Your website account works here too.</T>
          <Btn title="Create an account" onPress={() => nav.navigate('SignUp')} /><Btn tone="plain" title="Sign in" onPress={() => nav.navigate('SignIn')} /></View></Card>}
      {signedIn ? <Card style={{ gap: 0, paddingVertical: 4 }}>
        <LinkRow icon={Package} title="My bookings" onPress={() => nav.navigate('Bookings')} /><LinkRow icon={ShoppingBag} title="My orders" onPress={() => nav.navigate('Orders')} />
        <LinkRow last icon={UserRound} title="My details" onPress={() => nav.navigate('Profile')} /></Card> : null}
      <Card style={{ gap: 0, paddingVertical: 4 }}>
        <LinkRow icon={Tag} title="Offers" onPress={() => nav.navigate('Offers')} /><LinkRow icon={BookOpen} title="Blog" onPress={() => nav.navigate('Blog')} />
        {live.video.length ? <LinkRow icon={CirclePlay} title="Videos" onPress={() => nav.navigate('Videos')} /> : null}
        {brand.branches.length ? <LinkRow icon={MapPinned} title="Branches" onPress={() => nav.navigate('Branches')} /> : null}
        <LinkRow icon={Store} title="Sell with us" onPress={() => nav.navigate('Sell')} /><LinkRow icon={CircleHelp} title="Help" onPress={() => nav.navigate('Help')} />
        <LinkRow icon={MessageCircle} title="Contact us" onPress={() => nav.navigate('Ask')} />
        <LinkRow icon={FileText} title="Terms" onPress={() => nav.navigate('Legal', { page: 'terms' })} /><LinkRow last icon={Shield} title="Privacy" onPress={() => nav.navigate('Legal', { page: 'privacy' })} /></Card>
      {signedIn ? <Btn tone="danger" icon={LogOut} title="Sign out" onPress={signOut} /> : null}
    </Screen>
  )
}

const PreviewNote = () => (DEMO ? <Note tone="warn">This is a preview. Use made-up details, not a real password.</Note> : null)

export function SignIn() {
  const nav = useNav()
  const { signIn } = useStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { busy, error, setError, run } = useAction()
  const go = () => {
    if (!validEmail(email)) return setError('Enter a valid email address.')
    if (!password) return setError('Enter your password.')
    void run(async () => { await signIn(email.trim(), password); nav.goBack() })
  }
  return <Screen><Card style={{ gap: 16 }}><T k="h1">Welcome back</T><T k="muted">Use the same email and password as the website.</T><PreviewNote />
    <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />
    <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" onSubmitEditing={go} />
    {error ? <Note tone="error">{error}</Note> : null}
    <Btn title="Sign in" busy={busy} onPress={go} /><Btn tone="plain" title="I am new here" onPress={() => nav.replace('SignUp')} /></Card></Screen>
}

export function SignUp() {
  const nav = useNav()
  const { signUp } = useStore()
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' })
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v })
  const { busy, error, setError, run } = useAction()
  const go = () => {
    if (!f.name.trim()) return setError('Enter your name.')
    if (!validEmail(f.email)) return setError('Enter a valid email address.')
    if (!validPhone(f.phone)) return setError('Enter a 10-digit Indian mobile number.')
    if (f.password.length < 6) return setError('Use at least 6 characters for the password.')
    void run(async () => { await signUp({ ...f, name: f.name.trim(), email: f.email.trim() }); nav.goBack() })
  }
  return <Screen><Card style={{ gap: 16 }}><T k="h1">Let's get you set up</T><PreviewNote />
    <Field label="Full name" value={f.name} onChangeText={set('name')} autoCapitalize="words" autoComplete="name" maxLength={120} />
    <Field label="Email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} />
    <Field label="Mobile number" prefix="+91" value={f.phone} onChangeText={v => set('phone')(v.replace(/\D/g, ''))} keyboardType="phone-pad" maxLength={10} />
    <Field label="Password" value={f.password} onChangeText={set('password')} secureTextEntry autoCapitalize="none" autoComplete="new-password" hint="At least 6 characters" maxLength={128} />
    {error ? <Note tone="error">{error}</Note> : null}
    <Btn title="Create account" busy={busy} onPress={go} /><Btn tone="plain" title="I already have an account" onPress={() => nav.replace('SignIn')} /></Card></Screen>
}

export function Profile() {
  const { user, saveProfile } = useStore()
  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState((user?.phone ?? '').replace(/\D/g, '').slice(-10))
  const [saved, setSaved] = useState(false)
  const { busy, error, setError, run } = useAction()
  const go = () => {
    setSaved(false)
    if (!name.trim()) return setError('Enter your name.')
    if (!validPhone(phone)) return setError('Enter a 10-digit Indian mobile number.')
    void run(async () => { await saveProfile({ name: name.trim(), phone }); setSaved(true) })
  }
  return <Screen><Card style={{ gap: 16 }}><Field label="Full name" value={name} onChangeText={setName} maxLength={120} />
    <Field label="Mobile number" prefix="+91" value={phone} onChangeText={v => setPhone(v.replace(/\D/g, ''))} keyboardType="phone-pad" maxLength={10} />
    {error ? <Note tone="error">{error}</Note> : saved ? <Note tone="ok">Saved.</Note> : null}<Btn title="Save" busy={busy} onPress={go} /></Card></Screen>
}

export function Offers() {
  const nav = useNav()
  const { data, error, refreshing, reload } = useLoad<Offer[]>('/api/offers')
  const [copied, setCopied] = useState('')
  const n = new Date()
  const today = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`
  const live = (data ?? []).filter(o => !o.valid_to || o.valid_to >= today)
  return (
    <Screen refreshing={refreshing} onRefresh={reload}>
      {error && !data ? <><Note tone="error">{error}</Note><Btn title="Try again" onPress={reload} /></> : !data ? <Loading /> : !live.length ? <Empty icon={Tag} title="No offers today" text="Please check again later." /> : <Note>Give this code to our team when they call to confirm your price.</Note>}
      {live.map(o => <Card key={o.id}><Pic source={picture(o.image_url)} label={o.title} style={{ width: '100%', height: 160, borderRadius: 10 }} /><Chip label={`${o.discount_percent}% off`} bg={c.yellow} /><T k="h2">{o.title}</T>{o.description ? <T k="muted">{o.description}</T> : null}
        {o.valid_from > today ? <T k="small">Starts {day(o.valid_from)}</T> : null}{o.valid_to ? <T k="small">Ends {day(o.valid_to)}</T> : null}
        <Btn tone="plain" icon={Copy} title={copied === o.code ? `${o.code} copied` : o.code} onPress={() => { Clipboard.setStringAsync(o.code).then(() => setCopied(o.code)).catch(() => {}) }} /></Card>)}
      {live.length ? <Btn title="Get a quote" onPress={() => nav.navigate('Main', { screen: 'Rates' })} /> : null}
    </Screen>
  )
}

const Dot = ({ children }: { children: string }) => <Row style={{ alignItems: 'flex-start' }}><View style={{ width: 6, height: 6, borderRadius: 3, marginTop: 8, backgroundColor: c.blue }} /><T style={{ flex: 1 }}>{children}</T></Row>

export function Blog() {
  const nav = useNav()
  const { data, refreshing, reload } = useLoad<GuidePage[]>('/api/seo-pages')
  // Web-designed (HTML) pages open in the browser, the rest open inside the app
  const open = (g: GuidePage) => (g.content_type === 'html' ? void Linking.openURL(g.url).catch(() => {}) : nav.navigate('Guide', { slug: g.slug }))
  const pages = data ?? []
  const card = (g: GuidePage) => <Pressable key={`g${g.id}`} accessibilityRole="button" accessibilityLabel={g.title} onPress={() => open(g)}><PostCard title={g.title} meta={g.category} source={picture(g.featured_image_url)} /></Pressable>
  return <Screen refreshing={refreshing} onRefresh={reload}><T k="h1">Send it right the first time</T>
    {pages.filter(g => picture(g.featured_image_url)).map(card)}
    {POSTS.map((p, i) => <Pressable key={p.slug} accessibilityRole="button" accessibilityLabel={p.title} onPress={() => nav.navigate('Article', { slug: p.slug })}><PostCard tall={i === 0} title={p.title} meta={`${p.readMins} minute read`} source={postPhoto(p.slug)} /></Pressable>)}
    {pages.some(g => !picture(g.featured_image_url)) ? <T k="h2">More guides</T> : null}{pages.filter(g => !picture(g.featured_image_url)).map(card)}</Screen>
}

export function Article({ route }: NativeStackScreenProps<Stack, 'Article'>) {
  const nav = useNav()
  const p = POSTS.find(x => x.slug === route.params.slug)
  if (!p) return <Screen><Empty icon={BookOpen} title="Article not found" text="It may have been removed." action="All articles" onPress={() => nav.navigate('Blog')} /></Screen>
  return <Screen flush><Image source={postPhoto(p.slug)} accessibilityLabel="" style={{ width: '100%', height: 230 }} />
    <View style={{ backgroundColor: c.card, padding: 20, gap: 14 }}><T k="h1">{p.title}</T><T k="small">{day(p.date)}, {p.readMins} minute read</T><T style={{ fontSize: 18, lineHeight: 27 }}>{p.intro}</T>
      {p.sections.map(s => <View key={s.heading} style={{ gap: 10, paddingTop: 10 }}><T k="h2">{s.heading}</T>{s.paragraphs.map(x => <T key={x.slice(0, 40)}>{x}</T>)}</View>)}</View>
    <View style={{ padding: 16, paddingTop: 24, gap: 16 }}>{p.faqs?.length ? <><T k="h2">Questions about this</T><Faqs items={p.faqs} /></> : null}<Btn title="See prices" onPress={() => nav.navigate('Main', { screen: 'Rates' })} /></View></Screen>
}

const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*\*|__|`/g, '')
export function Guide({ route }: NativeStackScreenProps<Stack, 'Guide'>) {
  const { data, error, refreshing, reload } = useLoad<GuidePage>(`/api/seo-pages/${encodeURIComponent(route.params.slug)}`)
  const img = picture(data?.featured_image_url)
  return <Screen refreshing={refreshing} onRefresh={reload}>
    {error && !data ? <Note tone="error">{error}</Note> : !data ? <Loading /> : <Card>
      <Pic source={img} label={data.title} style={{ width: '100%', height: 180, borderRadius: 10 }} /><T k="h1">{data.title}</T>
      {(data.content ?? '').split('\n').map(l => l.trim()).filter(Boolean).map((l, i) => (data.content_type === 'text' ? <T key={i}>{l}</T>
        : /^#{1,2} /.test(l) ? <T key={i} k="h2">{plain(l.replace(/^#+ /, ''))}</T> : /^### /.test(l) ? <T key={i} k="h3">{plain(l.slice(4))}</T>
          : /^[-*] /.test(l) ? <Dot key={i}>{plain(l.slice(2))}</Dot> : <T key={i}>{plain(l)}</T>))}</Card>}</Screen>
}

export function Help() {
  const nav = useNav()
  return <Screen><Faqs items={live.faq} /><Btn icon={MessageCircle} title="Ask us something else" onPress={() => nav.navigate('Ask')} /></Screen>
}

export const Videos = () => <Screen>{live.video.length ? live.video.map(v => <Pressable key={v.id} accessibilityRole="link" accessibilityLabel={v.title} onPress={() => { Linking.openURL(v.url).catch(() => {}) }}><PostCard tall title={v.title} meta={v.description || 'Opens the video'} source={picture(v.image)} /></Pressable>) : <Empty icon={CirclePlay} title="No videos yet" text="New videos will show here." />}</Screen>

export const Branches = () => <Screen>{brand.branches.map(([n, a]) => <Card key={n}><T k="h3">{n}</T><T k="muted">{a}</T>
  <Btn tone="plain" icon={MapPinned} title="Open in Maps" onPress={() => { void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}`) }} /></Card>)}</Screen>

export function Ask({ route, navigation }: NativeStackScreenProps<Stack, 'Ask'>) {
  const { user } = useStore()
  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [message, setMessage] = useState(route.params?.message ?? '')
  const [done, setDone] = useState('')
  const { busy, error, setError, run } = useAction()
  const go = () => {
    if (!name.trim()) return setError('Enter your name.')
    if (phone.replace(/\D/g, '').length < 7) return setError('Enter a phone number so we can reply.')
    if (message.trim().length < 5) return setError('Write your message.')
    void run(async () => setDone((await api<{ message: string }>('/api/enquiries', 'POST', { name: name.trim(), phone: phone.trim(), email: user?.email ?? '', subject: route.params?.subject ?? 'App enquiry', message: message.trim() })).message))
  }
  if (done) return <Screen><Empty icon={MessageCircle} title="Message sent" text={done} action="Done" onPress={() => navigation.goBack()} /></Screen>
  return <Screen><Card style={{ gap: 16 }}><Field label="Your name" value={name} onChangeText={setName} maxLength={120} /><Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={20} />
    <Field label="Message" value={message} onChangeText={setMessage} multiline />{error ? <Note tone="error">{error}</Note> : null}<Btn title="Send" busy={busy} onPress={go} /></Card>
    {brand.email ? <T k="muted" style={{ textAlign: 'center' }}>Or email {brand.email}</T> : null}</Screen>
}

export function Sell({ navigation }: NativeStackScreenProps<Stack, 'Sell'>) {
  const [f, setF] = useState({ business_name: '', contact_name: '', email: '', phone: '', city: '', message: '' })
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v })
  const [done, setDone] = useState('')
  const { busy, error, setError, run } = useAction()
  const go = () => {
    if (!f.business_name.trim() || !f.contact_name.trim()) return setError('Enter your business name and contact name.')
    if (!validEmail(f.email)) return setError('Enter a valid email address.')
    void run(async () => setDone((await api<{ message: string }>('/api/vendor/apply', 'POST', f)).message))
  }
  if (done) return <Screen><Empty icon={Store} title="Application sent" text={done} action="Done" onPress={() => navigation.goBack()} /></Screen>
  return <Screen><T k="muted">Apply to sell your products to customers abroad.</T><Card style={{ gap: 16 }}>
    <Field label="Business name" value={f.business_name} onChangeText={set('business_name')} maxLength={160} /><Field label="Contact name" value={f.contact_name} onChangeText={set('contact_name')} maxLength={120} />
    <Field label="Email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" /><Field label="Phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" maxLength={20} />
    <Field label="City" value={f.city} onChangeText={set('city')} maxLength={80} /><Field label="What do you sell?" value={f.message} onChangeText={set('message')} multiline />
    {error ? <Note tone="error">{error}</Note> : null}<Btn title="Apply" busy={busy} onPress={go} /></Card></Screen>
}

export function Legal({ route }: NativeStackScreenProps<Stack, 'Legal'>) {
  const terms = route.params.page === 'terms', own = live.pages[route.params.page]
  if (own?.text) return <Screen><Card><T k="h1">{own.title}</T><T>{own.text}</T></Card></Screen>
  return <Screen><Note tone="warn">Placeholder text. Replace it with your approved {terms ? 'terms' : 'privacy policy'} before publishing the app.</Note>
    <Card>{(terms ? ['Prices in the app are estimates. The final price is confirmed after the parcel is weighed.', 'The sender must declare every item truthfully and must not send banned goods.', 'Customs duty and taxes at the destination are not part of the courier price.']
      : ['We store your name, email, phone number, addresses, bookings and orders so we can provide the service.', 'We share delivery details with the carrier you choose.', 'Your sign-in is kept in your phone\'s secure storage.']).map(x => <T key={x}>{x}</T>)}</Card></Screen>
}
