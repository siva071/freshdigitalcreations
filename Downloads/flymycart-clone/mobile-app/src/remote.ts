// Loads what the admin panel saved: the same content the website shows.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { api, DEMO } from './api'
import { brand } from './brand'
import { COUNTRIES } from './data'
import { changed, live, SECTIONS, type Section, type Site } from './site'
import { c, tint } from './theme'

type Content = Partial<Omit<typeof live, 'faq' | 'home' | 'site'>> & {
  site?: Partial<Site>; home?: Section[] | null; faq?: { question: string; answer: string }[] | null
  branch?: { name: string; address: string; phone?: string }[] | null; countries?: string[]; countries_off?: string[]
}
const SHORT: Record<string, string> = { usa: 'united states', us: 'united states', uk: 'united kingdom', uae: 'united arab emirates' }
const key = (x: string) => SHORT[x.trim().toLowerCase()] ?? x.trim().toLowerCase()
const BUILT_IN = [...COUNTRIES]
const LISTS = ['service', 'trust', 'feature', 'step', 'carrier_info', 'stat', 'slide', 'banner', 'country_rate', 'review', 'testimonial', 'video', 'contact'] as const
/** The name used in the quote form, so a card saved as "USA" opens "United States" */
export const listedCountry = (name: string) => COUNTRIES.find(x => key(x) === key(name)) ?? name

function apply(x: Content) {
  if (!x.site) return
  const s = (live.site = { ...live.site, ...x.site })
  Object.assign(brand, { name: s.name, phone: s.phone, whatsapp: s.whatsapp, email: s.email, instagram: s.instagram, notice: s.strip_on ? s.strip : '', shopAddress: `${s.name}, ${s.shop_address}` })
  Object.assign(c, { navy: s.color_dark, blue: s.color_main, yellow: s.color_accent, blueSoft: tint(s.color_main, 0.1), yellowSoft: tint(s.color_accent, 0.17) })
  if (x.branch) brand.branches = x.branch.map(b => [b.name, b.address])
  const own = x.countries ?? [], known = new Set([...own, ...(x.countries_off ?? [])].map(key))
  COUNTRIES.splice(0, COUNTRIES.length, ...own, ...BUILT_IN.filter(n => !known.has(key(n))))
  for (const k of LISTS) if (x[k]) Object.assign(live, { [k]: x[k] })
  if (x.slider) live.slider = x.slider
  if (x.pages) live.pages = x.pages
  if (x.faq) live.faq = x.faq.map(q => [q.question, q.answer])
  if (x.home) {
    const have = new Set(x.home.map(h => h.key))
    live.home = [...x.home.filter(h => SECTIONS.some(k => k.key === h.key)), ...SECTIONS.filter(h => !have.has(h.key))]
  }
  changed()
}

let last = ''
/** The copy from the last visit, so the app opens with the right name and colours even without internet */
export async function loadSaved() {
  if (DEMO) return
  try { const saved = await AsyncStorage.getItem('site_content'); if (saved) { apply(JSON.parse(saved)); last = saved } } catch { /* start with the built-in content */ }
}
export async function loadSite() {
  if (DEMO) return
  const x = await api<Content>('/api/site-content').catch(() => null)
  const text = x?.site ? JSON.stringify(x) : ''
  if (!x || !text || text === last) return
  apply(x)
  last = text
  AsyncStorage.setItem('site_content', text).catch(() => {}) // too big for some phones: it loads again next time
}
