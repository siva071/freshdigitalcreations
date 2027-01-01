import type { NavigatorScreenParams } from '@react-navigation/native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Linking } from 'react-native'
import type { Booking, Quote, QuoteResult, Shipment } from './api'
import { brand } from './brand'


export type Tabs = {
  Home: undefined
  Rates: { type: 'international' | 'domestic'; at: number; country?: string; weight?: number } | undefined
  Shop: undefined; Track: { awb?: string } | undefined; Account: undefined
}
export type Stack = {
  Main: NavigatorScreenParams<Tabs> | undefined
  Results: { shipment: Shipment; result: QuoteResult }
  Book: { shipment: Shipment; quote: Quote }
  Booked: { booking: Booking }
  Cart: undefined; Checkout: undefined; Order: { id: number; placed?: boolean; note?: string }; SignIn: undefined; SignUp: undefined; Bookings: undefined; Orders: undefined; Profile: undefined
  Offers: undefined; Blog: undefined; Article: { slug: string }; Guide: { slug: string }; Help: undefined; Branches: undefined
  Ask: { subject?: string; message?: string } | undefined
  Sell: undefined; Videos: undefined; Legal: { page: 'terms' | 'privacy' }
}
export type Nav = NativeStackNavigationProp<Stack>
export const useNav = () => useNavigation<Nav>()

/** WhatsApp when a number is set in brand.ts, otherwise the in-app enquiry form. */
export function contact(nav: Nav, subject: string, message: string) {
  const form = () => nav.navigate('Ask', { subject, message })
  if (!brand.whatsapp) return form()
  Linking.openURL(`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(message)}`).catch(form)
}

/** Opens a link typed in the admin panel. Website pages open the matching app screen. */
export function useOpen() {
  const nav = useNav()
  return (link: string) => {
    if (!link) return
    const [path, query = ''] = link.split(/[?#]/)
    const tab = (screen: 'Rates' | 'Shop' | 'Track' | 'Account' | 'Home') => nav.navigate('Main', { screen } as NavigatorScreenParams<Tabs>)
    if (path === '/shipping_rate') return nav.navigate('Main', { screen: 'Rates', params: { type: 'international', at: Date.now(), country: decodeURIComponent(/(?:^|&)country=([^&]*)/.exec(query)?.[1]?.replace(/\+/g, ' ') ?? '') } })
    if (path === '/domestic-quote') return nav.navigate('Main', { screen: 'Rates', params: { type: 'domestic', at: Date.now() } })
    if (path === '/') return tab('Home')
    if (path === '/shopza/orders') return nav.navigate('Orders')
    if (path === '/shopza' || path.startsWith('/shopza/')) return tab('Shop')
    if (path === '/track') return tab('Track')
    if (path === '/profile') return tab('Account')
    if (path === '/offers') return nav.navigate('Offers')
    if (path === '/blog') return nav.navigate('Blog')
    if (path === '/social') return nav.navigate('Videos')
    if (path === '/vendor') return nav.navigate('Sell')
    if (path === '/terms' || path === '/privacy') return nav.navigate('Legal', { page: path === '/terms' ? 'terms' : 'privacy' })
    Linking.openURL(link.startsWith('/') ? brand.imageBaseUrl + link : link).catch(() => {})
  }
}
