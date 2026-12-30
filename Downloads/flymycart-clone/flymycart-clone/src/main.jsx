import React, { useEffect } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { setup } from 'goober'
import { Capacitor } from '@capacitor/core'
import './index.css'
import { Header, Footer, WhatsAppFloat } from './components.jsx'
import { HomePage, RatePage, ShopzaPage, OffersPage, SocialPage, TrackPage, SignInPage, SignUpPage, VendorPage, ProfilePage, LegalPage, NotFound } from './pages.jsx'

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
  '/shipping_rate': ['Shipping Rate Calculator | FlyMyCart', 'Calculate international courier shipping rates and review package details.'],
  '/domestic-quote': ['Domestic Courier Quote | FlyMyCart', 'Get domestic courier quote options for deliveries across India.'],
  '/shopza': ['Shopza | Shop and Ship from India', 'Explore Shopza products and shopping options delivered from India.'],
  '/offers': ['Courier Offers | FlyMyCart', 'View available courier and shopping offers.'],
  '/social': ['Blog and Updates | FlyMyCart', 'Read FlyMyCart shipping guides, updates and customer stories.'],
  '/track': ['Track Your Shipment | FlyMyCart', 'Track your FlyMyCart shipment by AWB number.'],
  '/signin': ['Sign In | FlyMyCart', 'Sign in to your FlyMyCart customer account.'],
  '/signup': ['Sign Up | FlyMyCart', 'Create a FlyMyCart customer account.'],
  '/vendor': ['Vendor Registration | FlyMyCart', 'Apply to become a FlyMyCart vendor.'],
  '/profile': ['My Account | FlyMyCart', 'Manage your bookings, orders and courier account details.'],
  '/terms': ['Terms and Conditions | FlyMyCart', 'Read the FlyMyCart terms and conditions.'],
  '/privacy': ['Privacy Policy | FlyMyCart', 'Read the FlyMyCart privacy policy.'],
}

function PageSeo() {
  const { pathname } = useLocation()
  useEffect(() => {
    const [title, description] = SEO[pathname] || ['FlyMyCart', 'International and domestic courier services and shipment tracking.']
    document.title = title
    const descriptionMeta = document.querySelector('meta[name="description"]')
    if (descriptionMeta) descriptionMeta.setAttribute('content', description)
    const canonical = document.querySelector('link[rel="canonical"]')
    if (canonical) canonical.setAttribute('href', `https://flymycart-clone.vercel.app${pathname}`)
  }, [pathname])
  return null
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><BrowserRouter><PageSeo/><ScrollTop/><Header/>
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
      <Route path="*" element={<NotFound/>}/>
    </Routes>
  <Footer/><WhatsAppFloat/></BrowserRouter></React.StrictMode>
)
