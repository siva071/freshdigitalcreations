import React, { useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { setup } from 'goober'
import { Capacitor } from '@capacitor/core'
import './index.css'
import { Header, Footer, WhatsAppFloat, MobileActionBar } from './components.jsx'
import { HomePage, RatePage, ShopzaPage, OffersPage, SocialPage, TrackPage, SignInPage, SignUpPage, VendorPage, ProfilePage, LegalPage, NotFound } from './pages.jsx'
import { CourierRoutePage, BlogIndexPage, BlogPostPage } from './seoPages.jsx'
const AdminPage = React.lazy(() => import('./admin/index.jsx'))
import { SeoIndexPage, SeoPageView } from './seoPublic.jsx'
import { cityBySlug, countryBySlug } from './seoData.js'
import { BLOG_POSTS } from './blogData.js'

setup(React.createElement)
console.info('FlyMyCart running on', Capacitor.getPlatform()) // Capacitor native bridge ready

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

const SEO = {
  '/': ['FlyMyCart | International and Domestic Courier', 'Book courier services, compare quote options and track shipments with FlyMyCart.'],
  '/shipping_rate': ['Shipping rate calculator | FlyMyCart', 'Calculate international courier shipping rates and review package details.'],
  '/domestic-quote': ['Domestic courier quote | FlyMyCart', 'Get domestic courier quote options for deliveries across India.'],
  '/shopza': ['Shopza | Shop in India, shipped to you', 'Explore Shopza products and shopping options delivered from India.'],
  '/offers': ['Courier offers | FlyMyCart', 'View available courier and shopping offers.'],
  '/social': ['Videos | FlyMyCart', 'Read FlyMyCart shipping guides, updates and customer stories.'],
  '/track': ['Track your shipment | FlyMyCart', 'Track your FlyMyCart shipment by AWB number.'],
  '/signin': ['Sign in | FlyMyCart', 'Sign in to your FlyMyCart customer account.'],
  '/signup': ['Create an account | FlyMyCart', 'Create a FlyMyCart customer account.'],
  '/vendor': ['Sell through Shopza | FlyMyCart', 'Apply to become a FlyMyCart vendor.'],
  '/profile': ['My account | FlyMyCart', 'Manage your bookings, orders and courier account details.'],
  '/terms': ['Terms and conditions | FlyMyCart', 'Read the FlyMyCart terms and conditions.'],
  '/privacy': ['Privacy policy | FlyMyCart', 'Read the FlyMyCart privacy policy.'],
  '/seo': ['Courier services and guides | FlyMyCart', 'Pages on courier routes, services and shipping rules from India.'],
  '/blog': ['Courier guides | FlyMyCart', 'Guides on sending parcels, medicines, food and student luggage abroad from India. The guides cover customs documents, volumetric weight and tracking.'],
}

function PageSeo() {
  const { pathname } = useLocation()
  useEffect(() => {
    if (/^\/seo\/.+/.test(pathname)) return // SEO page sets its own meta tags
    let seo = SEO[pathname]
    const routeMatch = pathname.match(/^\/courier-from-([a-z-]+)-to-([a-z-]+)$/)
    if (!seo && routeMatch && cityBySlug[routeMatch[1]] && countryBySlug[routeMatch[2]]) {
      const city = cityBySlug[routeMatch[1]], country = countryBySlug[routeMatch[2]]
      seo = [`Courier from ${city.name} to ${country.name} | Rates and transit time | FlyMyCart`,
             `Send a courier parcel from ${city.name}, ${city.state} to ${country.name}. Pickup is at your door. Transit is usually ${country.transit} working days. Get a quote.`]
    }
    const blogMatch = pathname.match(/^\/blog\/([a-z0-9-]+)$/)
    if (!seo && blogMatch) {
      const post = BLOG_POSTS.find(p => p.slug === blogMatch[1])
      if (post) seo = [`${post.title} | FlyMyCart`, post.description]
    }
    const [title, description] = seo || ['FlyMyCart', 'International and domestic courier services and shipment tracking.']
    document.title = title
    const descriptionMeta = document.querySelector('meta[name="description"]')
    if (descriptionMeta) descriptionMeta.setAttribute('content', description)
    const canonical = document.querySelector('link[rel="canonical"]')
    if (canonical) canonical.setAttribute('href', `https://flymycart-clone.vercel.app${pathname}`)
  }, [pathname])
  return null
}

// The admin panel is its own full-page screen, without the shop header and footer
function SiteOnly({ children }) {
  return /^\/admin(\/|$)/.test(useLocation().pathname) ? null : children
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><BrowserRouter><PageSeo/><ScrollTop/><SiteOnly><Header/></SiteOnly>
    <Routes>
      <Route path="/" element={<HomePage/>}/>
      <Route path="/shipping_rate" element={<RatePage/>}/>
      <Route path="/domestic-quote" element={<RatePage domestic/>}/>
      <Route path="/shopza" element={<ShopzaPage/>}/>
      <Route path="/offers" element={<OffersPage/>}/>
      <Route path="/social" element={<SocialPage/>}/>
      <Route path="/track" element={<TrackPage/>}/>
      <Route path="/signin" element={<SignInPage/>}/>
      <Route path="/signup" element={<SignUpPage/>}/>
      <Route path="/vendor" element={<VendorPage/>}/>
      <Route path="/profile" element={<ProfilePage/>}/>
      <Route path="/terms" element={<LegalPage kind="terms"/>}/>
      <Route path="/privacy" element={<LegalPage kind="privacy"/>}/>
      <Route path="/courier-from-:city-to-:country" element={<CourierRoutePage/>}/>
      <Route path="/blog" element={<BlogIndexPage/>}/>
      <Route path="/blog/:slug" element={<BlogPostPage/>}/>
      <Route path="/seo" element={<SeoIndexPage/>}/>
      <Route path="/seo/:slug" element={<SeoPageView/>}/>
      <Route path="/admin/:section?" element={<React.Suspense fallback={<p className="p-8">Loading…</p>}><AdminPage/></React.Suspense>}/>
      <Route path="*" element={<NotFound/>}/>
    </Routes>
  <SiteOnly><Footer/><WhatsAppFloat/><MobileActionBar/></SiteOnly></BrowserRouter></React.StrictMode>
)
