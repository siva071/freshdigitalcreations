// What the home screen shows. Starts with the website's built-in content; remote.ts swaps in what the admin panel saved.
import { useSyncExternalStore } from 'react'
import { brand } from './brand'
import start from './start.json'

export type Point = { title: string; text?: string; icon: string; color: string }
export type ServiceCard = Point & { tags: string; link: string }
export type Carrier = { name: string; desc: string; transit: string; pickup: string; tracking: string; coverage: string; badge: string; color: string }
export type Section = { key: string; on: boolean; badge: string; title: string; accent: string; text: string; image: string; c_bg?: string; c_head?: string; c_text?: string }
export type Slide = { id: number; title: string; style: string; image: string; color: string; link: string }
export type Site = typeof start.site & { phone: string; whatsapp: string; email: string }
type Lists = {
  service: ServiceCard[]; trust: Point[]; feature: Point[]; step: Point[]; carrier_info: Carrier[]
  stat: { value: string; label: string; note: string }[]; slide: Slide[]; banner: { id: number; title: string; image: string; link: string }[]
  country_rate: { id: number; country: string; weight: number; price: number; old_price: number }[]
  review: { id: number; name: string; rating: number; text: string }[]; testimonial: { id: number; name: string; position: string; company: string; text: string; photo: string }[]
  video: { id: number; title: string; description: string; url: string; image: string }[]; contact: { label: string; value: string }[]
}
export const SECTIONS = start.home as Section[]
export const live = {
  site: { ...start.site, phone: brand.phone, whatsapp: brand.whatsapp, email: brand.email } as Site, home: SECTIONS, faq: start.faq as [string, string][], pages: {} as Record<string, { title: string; text: string; colors?: Record<string, string> }>,
  slider: { show: true, auto: true, dots: true, heading: '', seconds: 3 },
  ...({ ...start.lists, stat: [], slide: [], banner: [], country_rate: [], review: [], testimonial: [], video: [], contact: [] } as Lists),
}

let version = 0
const listeners = new Set<() => void>()
export const changed = () => { version++; listeners.forEach(fn => fn()) }
/** Redraws the screen when the admin panel's content changes */
export const useSite = () => useSyncExternalStore(fn => { listeners.add(fn); return () => listeners.delete(fn) }, () => version, () => version)
