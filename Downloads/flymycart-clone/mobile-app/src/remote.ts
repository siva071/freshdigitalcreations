// Name, contact details, branches and countries from the admin panel, the same ones the website shows.
import { api, DEMO } from './api'
import { brand } from './brand'
import { COUNTRIES } from './data'

type Site = { name: string; phone: string; whatsapp: string; email: string; instagram: string; strip: string; strip_on: boolean; shop_address: string }
type Content = { site?: Site; branch?: { name: string; address: string }[] | null; countries?: string[]; countries_off?: string[] }
const SHORT: Record<string, string> = { usa: 'united states', us: 'united states', uk: 'united kingdom', uae: 'united arab emirates' }
const key = (c: string) => SHORT[c.trim().toLowerCase()] ?? c.trim().toLowerCase()

export async function loadSite() {
  if (DEMO) return
  const c = await api<Content>('/api/site-content').catch(() => null)
  if (!c?.site) return
  const s = c.site
  Object.assign(brand, { name: s.name, phone: s.phone, whatsapp: s.whatsapp, email: s.email, instagram: s.instagram, notice: s.strip_on ? s.strip : '', shopAddress: `${s.name}, ${s.shop_address}` })
  if (c.branch) brand.branches = c.branch.map(b => [b.name, b.address])
  const own = c.countries ?? [], known = new Set([...own, ...(c.countries_off ?? [])].map(key))
  COUNTRIES.splice(0, COUNTRIES.length, ...own, ...COUNTRIES.filter(x => !known.has(key(x))))
}
