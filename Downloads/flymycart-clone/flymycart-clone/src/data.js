// Built-in content. The admin panel replaces most of it: applySite() below swaps in the saved values.
// These are `let` on purpose. Every file that imports them sees the new value on its next render.
import { api } from './lib/api.js'
import { BLOG_POSTS } from './blogData.js'
import { countryCode } from './flags.jsx'

const DEFAULT_NAME = 'Globe Courier'
export let BRAND = DEFAULT_NAME
export let PHONE = '+91 99457 86417'
export let WA = '919945786417'
export let EMAIL = 'support@flymycart.com'
export const waLink = (msg = `Hi ${BRAND}, I want a shipping quote.`) => `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`
export const telLink = (n = PHONE) => `tel:${n.replace(/[^+\d]/g, '')}`

const BUILT_IN_COUNTRIES = ['United States','United Kingdom','Canada','United Arab Emirates','Australia','Germany','Singapore','New Zealand','Saudi Arabia','France','Ireland','Malaysia','Netherlands','Italy','Qatar']
export let COUNTRIES = BUILT_IN_COUNTRIES
export const CATEGORIES = ['Food Items / Sweets','Documents / Transcripts','Clothing / Garments','Personal Effects','Medicines / Healthcare','Commercial Samples / Goods']
export const RATE_CATEGORIES = ['Electronics','Documents','Clothing','Books','Food Items','Gifts','Medical Supplies','Other']

export let BRANCHES = [
  { name: 'Kammanahalli - Bengaluru', address: 'Basement, 28, RHB Pearl, 5th D Main Rd, HRBR Layout 2nd Block, HRBR Layout, Kalyan Nagar, Bengaluru, Karnataka 560043' },
  { name: 'Kalyan Nagar - Bengaluru', address: 'No. 405, Sri Ranga 6th A Main, 4th D Cross Rd, HRBR Layout 2nd Block, Kalyan Nagar, Bengaluru, Karnataka 560043' },
  { name: 'Banaswadi - Bengaluru', address: 'Shop 5, Building 16, 9th A Main Rd, HRBR Layout 1st Block, Balaji Layout, HRBR Layout, Banaswadi, Bengaluru, Karnataka 560043' },
  { name: 'Hebbal - Bengaluru', address: '2rd Floor, No - 4/1, 5th A Main Rd, adjacent to Bangalore Baptist Hospital, Vinayakanagar, Hebbal, Bengaluru, Karnataka 560032' },
  { name: 'RT Nagar - Bengaluru', address: '3rd Floor, Skanda Arcade, 19/4, Dinnur Main Rd, Ex Servicemen Colony, Dinnur, RT Nagar, Bengaluru, Karnataka 560032' },
  { name: 'Ganganagar - Bengaluru', address: '4th Floor, No.62/1, 1st Cross, 2nd Main Rd, Ganganagar, Bengaluru, Karnataka 560032' },
  { name: 'Indiranagar - Bengaluru', address: '463, 9th main road, hal 2nd stage, indiranagar, bengaluru, karnataka 560038' },
]

export const CARRIERS = [
  { name:'DHL Express', desc:'For urgent documents and freight with a fixed date', transit:'2 to 4 days', tracking:'Scan updates', coverage:'220+ countries', badge:'Fastest transit', img:'/images/dhl.webp', color:'#d40511' },
  { name:'FedEx Priority', desc:'Air network with customs clearance in most countries', transit:'3 to 5 days', tracking:'Scan updates', coverage:'220+ countries', badge:'Most booked', img:'/images/fedex-plane.webp', color:'#4d148c' },
  { name:'UPS Worldwide', desc:'For heavy parcels and student luggage', transit:'3 to 5 days', tracking:'Scan updates', coverage:'200+ countries', badge:'Good for luggage', img:'/images/warehouse.webp', color:'#7a4a12' },
  { name:'Aramex Priority', desc:'Rates for the UAE and other Gulf countries', transit:'2 to 4 days', tracking:'Signature on delivery', coverage:'UAE, Gulf & Global', badge:'Gulf routes', img:'/images/courier-portrait.webp', color:'#e31837' },
  { name:'Blue Dart & Delhivery', desc:'Delivery across India by pincode', transit:'1 to 3 days', tracking:'SMS updates', coverage:'Pan-India', badge:'Inside India', img:'/images/team.webp', color:'#1257d6' },
]

export let FAQS = [
  ['Can I send homemade snacks, sweets, and pickles internationally?','Yes. We ship homemade food, sweets, snacks, spices and pickles abroad. We vacuum pack the food and prepare the export declaration. Tell us the destination first, because some countries restrict meat, dairy and seeds.'],
  ['How does volumetric weight work?','Carriers bill the higher of actual weight and dimensional weight. Dimensional weight is length times width times height in cm, divided by 5000. The minimum billed weight is 0.5 kg. A smaller box lowers the dimensional weight.'],
  ['Is doorstep pickup free, and where is it available?','Pickup is free in Bengaluru, where we have branches. Outside Bengaluru, send us your pincode on WhatsApp and we confirm the pickup slot and price. We re-weigh the parcel at pickup.'],
  ['Can I ship prescription medicines abroad for family or students?','Yes, for many destinations. Keep the prescription and the purchase invoice ready. We check the medicine name against destination rules before pickup.'],
  ['How do I track my shipment once it has departed?','Enter your AWB number on the track page. You can also message us on WhatsApp on the number at the top of this site.'],
  ['Are there charges beyond the quote?','The quote shows the carrier price for your chargeable weight. Shopza adds no product commission. Customs duty at the destination is extra when the destination charges it.'],
]

export const PRODUCTS = [
  { name:'Kaju Katli', tag:'Signature', desc:'Cashew sweet with a smooth finish.', rating:'5.0 (120)', price:127, mrp:134, off:'5% off', per:'₹1,272 / kg', img:'/images/kaju-katli.webp', sizes:['100 g · ₹127','250 g · ₹318','500 g · ₹636','1 kg · ₹1,272'] },
  { name:'Motichoor Laddu', tag:'Festive pick', desc:'Soft laddu pearls made with ghee and saffron.', rating:'', price:4500, mrp:5000, off:'10% off', per:'500g', img:'/images/sweets-box.webp', sizes:['500g'] },
  { name:'Mysore Pak', tag:'Traditional', desc:'Golden fudge with a butter texture.', rating:'4.5 (50)', price:150, mrp:200, off:'25% off', per:'₹300 / kg', img:'/images/festive.webp', sizes:['500 g · ₹150','1 kg · ₹300'] },
  { name:'Ghee Laddu', tag:'Classic', desc:'Ghee laddu from Kanti Sweets.', rating:'4.5 (120)', price:78, mrp:82, off:'5% off', per:'₹780 / kg', img:'/images/ghee-laddu.webp', sizes:['100 g · ₹78','250 g · ₹195','500 g · ₹390','1 kg · ₹780'] },
]

export const BRANDS = [
  ['Kanti Sweets','Indian sweets','See sweets'],['Anand Sweets','Sweets and savouries','See the range'],
  ['MTR','Masalas and ready mixes','Buy spices and mixes'],['Tata','Tea and daily staples','Tea and staples'],
  ['Bikanervala','Sweets, namkeen and gift packs','Sweets and namkeen'],['Haldiram','Indian snacks and namkeen','Snacks and namkeen'],
  ['FirstCry','Kids clothes, toys and daily care','Kids festive wear'],['Patanjali','Ayurveda products','Ayurveda products'],
  ['Fabindia','Clothes and home decor','Shop Fabindia'],['Everest Spices','Spices and masalas','Shop spices'],
]


/* ---------- content from the admin panel ---------- */
const KEY = 'site_content'
export let SITE = {
  name: DEFAULT_NAME, logo: '', legal_name: '', instagram: '', facebook: '', strip: 'Demo site - features and rates are not live', strip_on: true,
  topline: 'International and domestic courier from Bengaluru', hero_badge: 'International and domestic courier', hero_title: 'Courier at a', hero_accent: 'low rate',
  hero_text: 'We send documents and parcels from India to addresses abroad.', hero_points: 'Doorstep pickup in Bengaluru\nRate quote online\nFour carriers to compare', hero_button: 'Get a shipping rate', hero_image: '/images/fedex-plane.webp',
  about_title: 'A Bengaluru courier team for parcels going abroad', about_text: 'You can drop a parcel at a branch. Our team can also collect it from your door in Bengaluru.\n\nWe book your shipment with DHL, FedEx, UPS or Aramex. The rate page shows the price from each carrier for your weight. You pick the carrier. We pack the parcel, prepare the invoice and the airway bill, and share the tracking number with you.',
  about_image: '/images/team.webp', shop_address: 'Basement, 28, RHB Pearl, 5th D Main Rd, HRBR Layout 2nd Block, Kalyan Nagar, Bengaluru, Karnataka 560043', footer_text: 'We book courier shipments from Bengaluru on DHL, FedEx, UPS and Aramex.',
}
export let CONTENT = { banner: [], slide: [], country_rate: [], video: [], review: [], testimonial: [], contact: [], stat: [], slider: { show: true, auto: true, dots: true, heading: '', seconds: 3 } }

// Articles are written with the default name, so show them under the current one
function renameIn(value, from, to) {
  if (typeof value === 'string') return value.replaceAll(from, to)
  if (Array.isArray(value)) value.forEach((v, i) => { value[i] = renameIn(v, from, to) })
  else if (value && typeof value === 'object') for (const k in value) value[k] = renameIn(value[k], from, to)
  return value
}
function applySite(c) {
  if (!c?.site) return
  SITE = { ...SITE, ...c.site }
  if (SITE.name !== BRAND) { renameIn(BLOG_POSTS, BRAND, SITE.name); BRAND = SITE.name }
  PHONE = SITE.phone; WA = SITE.whatsapp; EMAIL = SITE.email
  const same = x => countryCode(x) || x.toLowerCase(), own = c.countries || [], known = new Set([...own, ...(c.countries_off || [])].map(same)) // USA = United States
  COUNTRIES = [...own, ...BUILT_IN_COUNTRIES.filter(x => !known.has(same(x)))]
  if (c.branch) BRANCHES = c.branch
  if (c.faq) FAQS = c.faq.map(f => [f.question, f.answer])
  CONTENT = Object.fromEntries(Object.keys(CONTENT).map(k => [k, c[k] || CONTENT[k]]))
}
/** The name used in the quote form, so a card saved as "USA" opens "United States" */
export const listedCountry = name => COUNTRIES.find(x => x === name) || COUNTRIES.find(x => countryCode(x) && countryCode(x) === countryCode(name)) || name
let last = ''
try { last = localStorage.getItem(KEY) || ''; if (last) applySite(JSON.parse(last)) } catch { /* private mode, or an old copy */ }

/** Loads the saved content. Resolves to true when something changed since the last load. */
export async function loadSite() {
  const c = await api('/api/site-content').catch(() => null)
  const text = c ? JSON.stringify(c) : ''
  if (!c || text === last) return false
  last = text
  applySite(c)
  try { localStorage.setItem(KEY, text) } catch { /* too big or blocked: it loads again next time */ }
  return true
}
