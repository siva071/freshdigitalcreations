import type { NavigatorScreenParams } from '@react-navigation/native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Linking } from 'react-native'
import type { Booking, Quote, QuoteResult, Shipment } from './api'
import { brand } from './brand'

export type Tabs = {
  Home: undefined
  Rates: { type?: 'international' | 'domestic'; country?: string; weight?: string; category?: string; at?: number } | undefined
  Shop: undefined; Track: { awb?: string } | undefined; Account: undefined
}
export type Stack = {
  Main: NavigatorScreenParams<Tabs> | undefined
  Results: { shipment: Shipment; phone: string; result: QuoteResult }
  Book: { shipment: Shipment; phone: string; quote: Quote }
  Booked: { booking: Booking }
  Cart: undefined; SignIn: undefined; SignUp: undefined; Bookings: undefined; Orders: undefined; Profile: undefined
  Offers: undefined; Guides: undefined; Guide: { slug: string; title: string }; Help: undefined; Branches: undefined
  Ask: { subject?: string; message?: string } | undefined
  Sell: undefined; Legal: { page: 'terms' | 'privacy' }
}
export type Nav = NativeStackNavigationProp<Stack>
export const useNav = () => useNavigation<Nav>()

/** WhatsApp when a number is set in brand.ts, otherwise the in-app enquiry form. */
export function contact(nav: Nav, subject: string, message: string) {
  const form = () => nav.navigate('Ask', { subject, message })
  if (!brand.whatsapp) return form()
  Linking.openURL(`https://wa.me/${brand.whatsapp}?text=${encodeURIComponent(message)}`).catch(form)
}
