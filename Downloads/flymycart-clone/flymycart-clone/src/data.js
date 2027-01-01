// Built-in content. The admin panel replaces most of it: applySite() below swaps in the saved values.
// These are `let` on purpose. Every file that imports them sees the new value on its next render.
import { api } from './lib/api.js'
import { BLOG_POSTS } from './blogData.js'
import { countryCode } from './flags.jsx'

const DEFAULT_NAME = 'Globe Courier'
export let BRAND = DEFAULT_NAME
export let SHOP = 'ShopGlobe'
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

// Lists the admin can replace. Each one is used until the same list is saved in the admin panel.
const BUILT_IN = {
  service: [
    { title: 'International Courier', text: 'Send parcels and documents abroad, with every carrier price on one page.', tags: 'FedEx, DHL, UPS, Aramex', link: '/shipping_rate', icon: 'globe', color: '#1257d6' },
    { title: 'ShopGlobe', text: 'Buy from Indian brands and stores. We pack the order and ship it to you.', tags: 'Amazon, Flipkart, eBay, and more', link: '/shopza', icon: 'bag', color: '#ea6a12' },
    { title: 'Domestic Courier', text: 'Send a parcel anywhere in India. Enter both pincodes to see the price.', tags: 'Blue Dart, Delhivery', link: '/domestic-quote', icon: 'truck', color: '#15934f' },
  ],
  trust: [
    { title: 'Express options', text: '2 to 5 days on many routes', icon: 'zap', color: '#f59e0b' }, { title: 'Packed with care', text: 'Weighed in front of you', icon: 'shield', color: '#1e3a8a' },
    { title: 'Clear prices', text: 'Each carrier, by weight', icon: 'rupee', color: '#ea6a12' }, { title: 'Real people', text: 'Help by phone and WhatsApp', icon: 'headset', color: '#059669' },
  ],
  feature: [
    { title: 'Seller price', text: 'You pay what the seller charges', icon: 'rupee', color: '#15934f' }, { title: 'No product commission', text: 'We add nothing to the product price', icon: 'percent', color: '#15934f' },
    { title: 'Rates by weight', text: 'See each carrier for your parcel', icon: 'truck', color: '#15934f' }, { title: 'Invoice and AWB', text: 'We prepare the shipping papers', icon: 'file', color: '#15934f' },
  ],
  shop_category: [
    { name: 'Sweets & Snacks', color: '#fff1d6', image: '/images/shop/besan-laddu.webp' },
    { name: 'Pickles & Papad', color: '#ffe9dc', image: '/images/shop/mango-pickle.webp' },
    { name: 'Spices & Masala', color: '#ffe3d3', image: '/images/shop/red-chilli-powder.webp' },
    { name: 'Rice, Atta & Dal', color: '#f6efd9', image: '/images/shop/basmati-rice.webp' },
    { name: 'Tea, Coffee & Health', color: '#e5f3e1', image: '/images/shop/assam-tea.webp' },
    { name: 'Ethnic Wear', color: '#fce7f0', image: '/images/shop/silk-blend-saree.webp' },
    { name: 'Pooja Needs', color: '#fff0cc', image: '/images/shop/brass-diya.webp' },
    { name: 'Kitchen & Steel', color: '#e6edf5', image: '/images/shop/stainless-steel-kadhai.webp' },
    { name: 'Beauty & Care', color: '#e4f4ef', image: '/images/shop/coconut-hair-oil.webp' },
    { name: 'Gifts, Decor & Toys', color: '#ece8fb', image: '/images/shop/festive-gift-hamper.webp' },
  ],
  shop_banner: [
    { main: true, title: '', text: '', button: 'Shop snacks and sweets', link: '/shopza/c/sweets-snacks', image: '/images/diwali.webp', color: '#3b0d4f' },
    { title: 'Sarees, kurtas and bangles', text: 'Festive clothes from India, packed with care.', button: 'Shop ethnic wear', link: '/shopza/c/ethnic-wear', image: '/images/ethnic.webp', color: '#7a1236' },
    { title: 'Fill your kitchen from India', text: 'Rice, dal, masala, tea and steel cookware.', button: 'Shop masala', link: '/shopza/c/spices-masala', image: '/images/spices.webp', color: '#0b3b2e' },
  ],
  step: [
    { title: 'Pick products or book a courier', icon: 'cart', color: '#1257d6' }, { title: 'Agree the cost', icon: 'clipboard', color: '#d97706' }, { title: 'We buy or collect', icon: 'box', color: '#15934f' },
    { title: 'Packing and papers', icon: 'file', color: '#6d4bd8' }, { title: 'Dispatch and tracking', icon: 'plane', color: '#1257d6' }, { title: 'Delivered to the door', icon: 'home', color: '#15934f' },
  ],
  carrier_info: [
    { name: 'DHL Express', desc: 'For urgent documents and freight with a fixed date', transit: '2 to 4 days', pickup: 'Free in Bengaluru', tracking: 'Scan updates', coverage: '220+ countries', badge: 'Fastest transit', color: '#d40511' },
    { name: 'FedEx Priority', desc: 'Air network with customs clearance in most countries', transit: '3 to 5 days', pickup: 'Free in Bengaluru', tracking: 'Scan updates', coverage: '220+ countries', badge: 'Most countries', color: '#4d148c' },
    { name: 'UPS Worldwide', desc: 'For heavy parcels and student luggage', transit: '3 to 5 days', pickup: 'Free in Bengaluru', tracking: 'Scan updates', coverage: '200+ countries', badge: 'Good for luggage', color: '#7a4a12' },
    { name: 'Aramex Priority', desc: 'Rates for the UAE and other Gulf countries', transit: '2 to 4 days', pickup: 'Free in Bengaluru', tracking: 'Signature on delivery', coverage: 'UAE, Gulf and more', badge: 'Gulf routes', color: '#c2271d' },
    { name: 'Blue Dart and Delhivery', desc: 'Delivery across India by pincode', transit: '1 to 3 days', pickup: 'Free in Bengaluru', tracking: 'SMS updates', coverage: 'All India', badge: 'Inside India', color: '#1257d6' },
  ],
  menu: [
    ...[['Home', '/'], ['Shipping rate', '/shipping_rate'], ['ShopGlobe', '/shopza'], ['Offers', '/offers'], ['Videos', '/social'], ['Blog', '/blog']].map(([label, link]) => ({ label, link, place: 'top' })),
    ...[['Get a quote', '/shipping_rate'], ['Track a shipment', '/track'], ['My account', '/profile'], ['Courier guides', '/blog'], ['Courier Bangalore to USA', '/courier-from-bangalore-to-usa'], ['Courier Bangalore to UAE', '/courier-from-bangalore-to-uae'], ['Terms and conditions', '/terms'], ['Privacy policy', '/privacy']].map(([label, link]) => ({ label, link, place: 'links' })),
    ...[['International courier', '/shipping_rate'], ['Domestic courier', '/domestic-quote'], ['ShopGlobe shopping', '/shopza'], ['Offers', '/offers'], ['Package tracking', '/track']].map(([label, link]) => ({ label, link, place: 'services' })),
  ],
}
// Home page sections, in order: [key, name in the admin panel, starting texts]
export const HOME_SECTIONS = [
  ['services', 'Service cards', {}], ['trust', 'Icon row', {}], ['quote', 'Quote form', {}],
  ['rates', 'Country rate cards', { badge: 'Country rates', title: 'Exclusive', accent: 'country rates', text: 'Pick a card to see every carrier for that country and weight.' }],
  ['banners', 'Banners', { title: 'Offers', accent: 'for you' }],
  ['account', 'Shop and ship steps', { title: 'Shopping and shipping in', accent: 'one account', text: 'Your bookings, ShopGlobe orders, invoices and AWB numbers stay together in one place.' }],
  ['numbers', 'Numbers', {}],
  ['carriers', 'Carrier table', { badge: 'Carriers', title: 'Compare the big courier networks', accent: 'on one page', text: 'Each carrier sets its own transit time and price.' }],
  ['reviews', 'Reviews', { badge: 'Reviews', title: 'What customers', accent: 'say' }],
  ['testimonials', 'Testimonials', { badge: 'Testimonials', title: 'Businesses and families', accent: 'we ship for' }],
  ['partners', 'Carrier names and location', { title: 'We ship with', text: 'Branches in Bengaluru, parcels sent across India and abroad.' }],
  ['about', 'About', {}],
  ['shopza', 'ShopGlobe', { badge: 'ShopGlobe', title: 'Indian sweets, clothes', accent: 'and pooja items', text: 'Shop Indian sweets, ethnic wear and brass pooja items. We pack your order in India and ship it to your address.', image: '/images/shop-ship.webp' }],
  ['faq', 'Questions', { badge: 'Questions', title: 'Questions people ask', accent: 'before they ship', text: 'Food, weight, pickup, medicines, tracking and charges.' }],
  ['cta', 'Last call to action', { badge: 'Book a pickup', title: 'Ready to send', accent: 'your parcel?', text: 'Enter the destination and weight to see carrier prices. We re-weigh the parcel in front of you at pickup.' }],
]
const EMPTY = { on: true, badge: '', title: '', accent: '', text: '', image: '', c_bg: '', c_head: '', c_text: '' }
const homeFrom = saved => {
  const start = HOME_SECTIONS.map(([key, , texts]) => ({ key, ...EMPTY, ...texts }))
  if (!saved) return start
  const have = new Set(saved.map(s => s.key))
  return [...saved.filter(s => start.some(x => x.key === s.key)).map(s => ({ ...EMPTY, ...s })), ...start.filter(s => !have.has(s.key))]
}
export let HOME = homeFrom(null)
// Title and text at the top of each page. For terms and privacy the text is the whole page.
export const PAGE_LIST = [
  ['rate', 'Shipping rate page', 'Shipping rate calculator', 'Enter the destination, category and weight to see each carrier price.'], ['shopza', 'ShopGlobe page', 'Indian products, shipped to you', 'Buy Indian sweets, ethnic wear and brass pooja items here. We pack your order in India and ship it to your address.'],
  ['offers', 'Offers page', 'Courier offers', 'Copy a code and use it when you book. Each card shows the discount and the last date.'], ['videos', 'Videos page', 'Videos', 'Short videos about packing, gifting and sending parcels from India.'],
  ['track', 'Track page', 'Track your shipment', 'Enter the AWB number from your booking. We show each scan we have for it.'], ['terms', 'Terms page', 'Terms and conditions', ''], ['privacy', 'Privacy page', 'Privacy policy', ''],
  ['blog', 'Blog and guide pages'], ['account', 'Sign in and account pages'], ['vendor', 'Vendor page'], // colours only
]
let PAGES = {}
export const page = key => { const [, , title, text] = PAGE_LIST.find(p => p[0] === key); return { title, text, colors: {}, ...PAGES[key] } }

export let FAQS = [
  ['Can I send homemade snacks, sweets, and pickles internationally?','Yes. We ship homemade food, sweets, snacks, spices and pickles abroad. We vacuum pack the food and prepare the export declaration. Tell us the destination first, because some countries restrict meat, dairy and seeds.'],
  ['How does volumetric weight work?','Carriers bill the higher of actual weight and dimensional weight. Dimensional weight is length times width times height in cm, divided by 5000. The minimum billed weight is 0.5 kg. A smaller box lowers the dimensional weight.'],
  ['Is doorstep pickup free, and where is it available?','Pickup is free in Bengaluru, where we have branches. Outside Bengaluru, send us your pincode on WhatsApp and we confirm the pickup slot and price. We re-weigh the parcel at pickup.'],
  ['Can I ship prescription medicines abroad for family or students?','Yes, for many destinations. Keep the prescription and the purchase invoice ready. We check the medicine name against destination rules before pickup.'],
  ['How do I track my shipment once it has departed?','Enter your AWB number on the track page. You can also message us on WhatsApp on the number at the top of this site.'],
  ['Are there charges beyond the quote?','The quote shows the carrier price for your chargeable weight. ShopGlobe adds no product commission. Customs duty at the destination is extra when the destination charges it.'],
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
  name: DEFAULT_NAME, logo: '', shop_name: 'ShopGlobe', color_dark: '#07122e', color_main: '#1257d6', color_accent: '#ffbf1f', color_bg: '#ffffff', color_soft: '#f8fafc', color_card: '#ffffff', color_line: '#e2e8f0', color_text: '#475569', color_header: '#ffffff', color_top_text: '#ffffff', color_hero_text: '#ffffff', color_foot_text: '#e2e8f0', color_btn_text: '#ffffff', color_wa: '#16a34a', color_strip: '#fbbf24', color_strip_text: '#07122e', color_head: '', color_top: '', color_header_text: '', color_hero: '', color_foot: '', color_accent_text: '', legal_name: '', instagram: '', facebook: '', strip: 'Demo site - features and rates are not live', strip_on: true,
  topline: 'International and domestic courier\nBranches in Bengaluru', hero_badge: 'International and domestic courier', hero_title: 'Courier at a', hero_accent: 'low rate',
  hero_text: 'We send documents and parcels from India to addresses abroad.', hero_points: 'Doorstep pickup in Bengaluru\nRate quote online\nFour carriers to compare', hero_button: 'Get a shipping rate', hero_image: '/images/fedex-plane.webp',
  about_title: 'A Bengaluru courier team for parcels going abroad', about_text: 'You can drop a parcel at a branch. Our team can also collect it from your door in Bengaluru.\n\nWe book your shipment with DHL, FedEx, UPS or Aramex. The rate page shows the price from each carrier for your weight. You pick the carrier. We pack the parcel, prepare the invoice and the airway bill, and share the tracking number with you.',
  about_image: '/images/team.webp', shop_address: 'Basement, 28, RHB Pearl, 5th D Main Rd, HRBR Layout 2nd Block, Kalyan Nagar, Bengaluru, Karnataka 560043', footer_text: 'We book courier shipments from Bengaluru on DHL, FedEx, UPS and Aramex.',
}
export let CONTENT = { banner: [], slide: [], country_rate: [], video: [], review: [], testimonial: [], contact: [], stat: [], ...BUILT_IN, slider: { show: true, auto: true, dots: true, heading: '', seconds: 3 } }

// Articles are written with the default name, so show them under the current one
function renameIn(value, from, to) {
  if (typeof value === 'string') return value.replaceAll(from, to)
  if (Array.isArray(value)) value.forEach((v, i) => { value[i] = renameIn(v, from, to) })
  else if (value && typeof value === 'object') for (const k in value) value[k] = renameIn(value[k], from, to)
  return value
}
const rgb = (hex, lift = 0) => [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - lift) + 255 * lift)).join(' ')
// Admin colour -> the CSS variable it sets. An empty colour means "the same as the dark colour".
const VARS = { dark: 'dark', main: 'main', accent: 'accent', bg: 'bg', soft: 'soft', card: 'card', line: 'line', head: 'head', text: 'body', top: 'top', top_text: 'topt', header: 'header', header_text: 'headert', hero: 'hero', hero_text: 'herot', foot: 'foot', foot_text: 'foott', btn_text: 'btnt', accent_text: 'acct', wa: 'wa', strip: 'strip', strip_text: 'stript' }
export function paint(site, el = document.documentElement) {
  for (const k in VARS) el.style.setProperty(`--${VARS[k]}`, rgb(site[`color_${k}`] || site.color_dark))
  el.style.setProperty('--dark2', rgb(site.color_dark, 0.08))
}
/* How easy one colour is to read on another. 4.5 or more is good. */
const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
const readable = (wanted, bg, dark, pale) => contrast(wanted, bg) >= 4.5 ? wanted : contrast(dark, bg) > contrast(pale, bg) ? dark : pale

/** Inline CSS variables for one page or one home section with its own colours */
export function tone({ bg, card, head, text, main, accent } = {}) {
  if (bg) { // keep words readable when only the background was chosen
    head = head || readable(SITE.color_head || SITE.color_dark, bg, '#07122e', '#ffffff')
    text = text || readable(SITE.color_text, bg, '#334155', '#e2e8f0')
  }
  return {
  ...(bg && { '--bg': rgb(bg), '--soft': rgb(bg), background: bg }), ...(card && { '--card': rgb(card) }), ...(head && { '--head': rgb(head) }), ...(text && { '--body': rgb(text), color: text }), ...(main && { '--main': rgb(main) }), ...(accent && { '--accent': rgb(accent) }),
  }
}
function applySite(c) {
  if (!c?.site) return
  const shop = c.site.shop_name || SHOP
  if (shop !== SHOP) { renameIn([BLOG_POSTS, BUILT_IN, HOME_SECTIONS, PAGE_LIST, FAQS], SHOP, shop); SHOP = shop }
  // Lists saved while the shop had another name
  const old = new RegExp(`${shop.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}|Shopza|ShopGlobe`, 'g')
  c = { ...JSON.parse(JSON.stringify({ ...c, site: null }).replace(old, () => JSON.stringify(shop).slice(1, -1))), site: c.site }
  SITE = { ...SITE, ...c.site }
  if (SITE.name !== BRAND) { renameIn(BLOG_POSTS, BRAND, SITE.name); BRAND = SITE.name }
  PHONE = SITE.phone; WA = SITE.whatsapp; EMAIL = SITE.email
  const same = x => countryCode(x) || x.toLowerCase(), own = c.countries || [], known = new Set([...own, ...(c.countries_off || [])].map(same)) // USA = United States
  COUNTRIES = [...own, ...BUILT_IN_COUNTRIES.filter(x => !known.has(same(x)))]
  if (c.branch) BRANCHES = c.branch
  if (c.faq) FAQS = c.faq.map(f => [f.question, f.answer])
  HOME = homeFrom(c.home); PAGES = c.pages || {}
  paint(SITE)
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
