import React, { useEffect, useState } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { setup } from 'goober'
import { Capacitor } from '@capacitor/core'
import './index.css'
import { part, Safe } from './lib/renew.jsx'
import { Header, Footer, WhatsAppFloat, MobileActionBar } from './components.jsx'
import { ChatFloat } from './chat.jsx'
import { HomePage } from './home.jsx'
import { RatePage, OffersPage, SocialPage, TrackPage, SignInPage, SignUpPage, VendorPage, ProfilePage, LegalPage, NotFound } from './pages.jsx'
import { CourierRoutePage, BlogIndexPage, BlogPostPage } from './seoPages.jsx'
const Shop = part(() => import('./shop.jsx'))
const Booking = part(() => import('./booking.jsx'))
const AdminPage = part(() => import('./admin/index.jsx'))
const ShopStarting = () => <div role="status" aria-label="Loading" className="min-h-screen bg-slate-50"><div className="border-b border-slate-200 bg-white p-4"><div className="skeleton mx-auto h-12 max-w-7xl rounded-xl"/></div><div className="mx-auto max-w-7xl space-y-6 p-4"><div className="skeleton h-64 rounded-2xl"/><div className="grid grid-cols-2 gap-3 md:grid-cols-6">{[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton h-64 rounded-xl"/>)}</div></div></div>
// The frame of the admin panel, shown while its code downloads
const AdminStarting = () => <div role="status" aria-label="Loading" className="min-h-screen bg-slate-50"><div className="flex items-center gap-4 border-b border-slate-200 bg-white px-4 py-4 lg:px-9"><div className="skeleton h-12 w-12 rounded-xl"/><div className="skeleton h-6 w-40 rounded-lg"/></div><div className="flex gap-3 overflow-hidden border-b border-slate-200 bg-white px-9 py-4">{[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="skeleton h-8 w-32 shrink-0 rounded-lg"/>)}</div></div>
import { SeoIndexPage, SeoPageView } from './seoPublic.jsx'
import { cityBySlug, countryBySlug } from './seoData.js'
import { BLOG_POSTS } from './blogData.js'
import { BRAND, SHOP, loadSite, page, tone } from './data.js'

setup(React.createElement)
console.info('App running on', Capacitor.getPlatform()) // Capacitor native bridge ready

// Env-driven analytics: GA4 / GTM / Microsoft Clarity load ONLY if IDs are set in .env
function loadAnalytics() {
  const { VITE_GA4_ID: ga4, VITE_GTM_ID: gtm, VITE_CLARITY_ID: clarity } = import.meta.env
  const add = (src, attrs = {}) => { const s = document.createElement('script'); s.async = true; s.src = src; Object.assign(s, attrs); document.head.appendChild(s) }
  if (ga4) { add(`https://www.googletagmanager.com/gtag/js?id=${ga4}`)
    window.dataLayer = window.dataLayer || []; window.gtag = (...a) => window.dataLayer.push(a)
    window.gtag('js', new Date()); window.gtag('config', ga4) }
  if (gtm) { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
    add(`https://www.googletagmanager.com/gtm.js?id=${gtm}`) }
  if (clarity) { window.clarity = window.clarity || ((...a) => (window.clarity.q = window.clarity.q || []).push(a))
    add(`https://www.clarity.ms/tag/${clarity}`) }
}
loadAnalytics()

const pageTitles = () => ({
  '/': [`${BRAND} | International and Domestic Courier`, `Book courier services, compare quote options and track shipments with ${BRAND}.`],
  '/shipping_rate': [`Shipping rate calculator | ${BRAND}`, 'Calculate international courier shipping rates and review package details.'],
  '/domestic-quote': [`Domestic courier quote | ${BRAND}`, 'Get domestic courier quote options for deliveries across India.'],
  '/shopza': [`${SHOP} | Shop in India, shipped to you`, `Explore ${SHOP} products and shopping options delivered from India.`],
  '/offers': [`Courier offers | ${BRAND}`, 'View available courier and shopping offers.'],
  '/social': [`Videos | ${BRAND}`, `Read ${BRAND} shipping guides, updates and customer stories.`],
  '/track': [`Track your shipment | ${BRAND}`, `Track your ${BRAND} shipment by AWB number.`],
  '/signin': [`Sign in | ${BRAND}`, `Sign in to your ${BRAND} customer account.`],
  '/signup': [`Create an account | ${BRAND}`, `Create a ${BRAND} customer account.`],
  '/vendor': [`Sell through ${SHOP} | ${BRAND}`, `Apply to become a ${BRAND} vendor.`],
  '/profile': [`My account | ${BRAND}`, 'Manage your bookings, orders and courier account details.'],
  '/terms': [`Terms and conditions | ${BRAND}`, `Read the ${BRAND} terms and conditions.`],
  '/privacy': [`Privacy policy | ${BRAND}`, `Read the ${BRAND} privacy policy.`],
  '/seo': [`Courier services and guides | ${BRAND}`, 'Pages on courier routes, services and shipping rules from India.'],
  '/blog': [`Courier guides | ${BRAND}`, 'Guides on sending parcels, medicines, food and student luggage abroad from India. The guides cover customs documents, volumetric weight and tracking.'],
})

function PageSeo() {
  const { pathname } = useLocation()
  useEffect(() => {
    const admin = /^\/admin(\/|$)/.test(pathname)
    let normal = false
    try { normal = localStorage.getItem('admin_size') === 'normal' } catch { /* storage blocked */ }
    document.body.classList.toggle('site', !admin)
    document.documentElement.classList.toggle('admin-small', admin && !normal)
  }, [pathname])
  useEffect(() => {
    if (/^\/seo\/.+/.test(pathname)) return // SEO page sets its own meta tags
    let seo = pageTitles()[pathname]
    const routeMatch = pathname.match(/^\/courier-from-([a-z-]+)-to-([a-z-]+)$/)
    if (!seo && routeMatch && cityBySlug[routeMatch[1]] && countryBySlug[routeMatch[2]]) {
      const city = cityBySlug[routeMatch[1]], country = countryBySlug[routeMatch[2]]
      seo = [`Courier from ${city.name} to ${country.name} | Rates and transit time | ${BRAND}`,
             `Send a courier parcel from ${city.name}, ${city.state} to ${country.name}. Pickup is at your door. Transit is usually ${country.transit} working days. Get a quote.`]
    }
    const blogMatch = pathname.match(/^\/blog\/([a-z0-9-]+)$/)
    if (!seo && blogMatch) {
      const post = BLOG_POSTS.find(p => p.slug === blogMatch[1])
      if (post) seo = [`${post.title} | ${BRAND}`, post.description]
    }
    const [title, description] = seo || [`${BRAND}`, 'International and domestic courier services and shipment tracking.']
    document.title = title
    const descriptionMeta = document.querySelector('meta[name="description"]')
    if (descriptionMeta) descriptionMeta.setAttribute('content', description)
    const canonical = document.querySelector('link[rel="canonical"]')
    if (canonical) canonical.setAttribute('href', `https://flymycart-clone.vercel.app${pathname}`)
  }, [pathname, BRAND])
  return null
}

// The admin panel is its own full-page screen, without the shop header and footer
// The store has its own header and bottom bar (shop={false} hides a part there)
function SiteOnly({ children, shop = true }) {
  const { pathname } = useLocation()
  return /^\/admin(\/|$)/.test(pathname) || (!shop && /^\/shopza(\/|$)/.test(pathname)) ? null : children
}

// Each page can have its own colours, set in Admin > Website > Page texts and colours
const pageOf = path => ['/domestic-quote', '/booking'].includes(path) ? 'rate' : ({ shipping_rate: 'rate', shopza: 'shopza', offers: 'offers', social: 'videos', track: 'track', terms: 'terms', privacy: 'privacy', signin: 'account', signup: 'account', profile: 'account', vendor: 'vendor', blog: 'blog', seo: 'blog' })[path.split('/')[1]] || (path.startsWith('/courier-from-') ? 'blog' : '')
function PageColours({ children }) {
  const key = pageOf(useLocation().pathname), c = key ? page(key).colors || {} : {}
  return <div className={c.bg ? 'own-bg' : ''} style={tone(c)}>{children}</div>
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

// Content from the admin panel. Checked again whenever the visitor comes back to this tab.
function App() {
  const [, redraw] = useState(0)
  const { pathname } = useLocation()
  useEffect(() => {
    const load = () => { if (!document.hidden) loadSite().then(changed => changed && redraw(n => n + 1)) }
    load()
    document.addEventListener('visibilitychange', load)
    window.addEventListener('site-changed', load) // sent by the admin panel after a save
    return () => { document.removeEventListener('visibilitychange', load); window.removeEventListener('site-changed', load) }
  }, [])
  return <><PageSeo/><ScrollTop/><SiteOnly shop={false}><Header/></SiteOnly>
    <PageColours><Safe at={pathname}><Routes>
      <Route path="/" element={<HomePage/>}/>
      <Route path="/shipping_rate" element={<RatePage/>}/>
      <Route path="/domestic-quote" element={<RatePage domestic/>}/>
      <Route path="/shopza/*" element={<React.Suspense fallback={<ShopStarting/>}><Shop/></React.Suspense>}/>
      <Route path="/booking" element={<React.Suspense fallback={<div role="status" aria-label="Loading" className="mx-auto max-w-6xl p-8"><div className="skeleton h-96 rounded-2xl"/></div>}><Booking/></React.Suspense>}/>
      <Route path="/offers" element={<OffersPage/>}/>
      <Route path="/social" element={<SocialPage/>}/>
      <Route path="/track" element={<TrackPage/>}/>
      <Route path="/signin" element={<SignInPage/>}/>
      <Route path="/signup" element={<SignUpPage/>}/>
      <Route path="/vendor" element={<VendorPage/>}/>
      <Route path="/profile" element={<ProfilePage/>}/>
      <Route path="/terms" element={<LegalPage kind="terms"/>}/>
      <Route path="/privacy" element={<LegalPage kind="privacy"/>}/>
      <Route path="/:page" element={pathname.startsWith('/courier-from-') ? <CourierRoutePage/> : <NotFound/>}/>
      <Route path="/blog" element={<BlogIndexPage/>}/>
      <Route path="/blog/:slug" element={<BlogPostPage/>}/>
      <Route path="/seo" element={<SeoIndexPage/>}/>
      <Route path="/seo/:slug" element={<SeoPageView/>}/>
      <Route path="/admin/:section?" element={<React.Suspense fallback={<AdminStarting/>}><AdminPage/></React.Suspense>}/>
      <Route path="*" element={<NotFound/>}/>
    </Routes></Safe></PageColours>
  <SiteOnly><Footer/></SiteOnly><SiteOnly shop={false}><WhatsAppFloat/><ChatFloat/><MobileActionBar/></SiteOnly></>
}

ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><BrowserRouter><App/></BrowserRouter></React.StrictMode>)
