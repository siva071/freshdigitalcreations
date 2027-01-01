import type { ImageSourcePropType } from 'react-native'
import { brand } from './brand'

export const photo = {
  hero: require('../assets/img/hero-courier.webp'), ethnic: require('../assets/img/ethnic.webp'), decor: require('../assets/img/decor.webp'),
  pooja: require('../assets/img/pooja.webp'), kitchen: require('../assets/img/kitchen.webp'), pickles: require('../assets/img/pickles.webp'),
  snacks: require('../assets/img/snacks.webp'), diwali: require('../assets/img/diwali.webp'), holi: require('../assets/img/holi.webp'),
  golu: require('../assets/img/golu.webp'), christmas: require('../assets/img/christmas.webp'), newyear: require('../assets/img/newyear.webp'),
  taste: require('../assets/img/taste-india.webp'), shop: require('../assets/img/shop-ship.webp'), plane: require('../assets/img/fedex-plane.webp'),
  courier: require('../assets/img/courier-portrait.webp'), warehouse: require('../assets/img/warehouse.webp'), team: require('../assets/img/team.webp'),
} satisfies Record<string, ImageSourcePropType>

// Pictures that ship with the app, so the first products show at once
const bundled: Record<string, ImageSourcePropType> = {
  '/images/kaju-katli.webp': require('../assets/img/kaju-katli.webp'), '/images/sweets-box.webp': require('../assets/img/sweets-box.webp'),
  '/images/festive.webp': require('../assets/img/festive.webp'), '/images/ghee-laddu.webp': require('../assets/img/ghee-laddu.webp'),
}

/** Pictures from the admin panel can be an uploaded file (data:image/...), a web link, or a website path. */
export function picture(p?: string): ImageSourcePropType | null {
  if (!p || /\.svg(\?|$)/i.test(p)) return null // phones cannot draw SVG pictures
  if (bundled[p]) return bundled[p]
  if (/^(https:\/\/|data:image\/)/i.test(p)) return { uri: p }
  return p.startsWith('/') && brand.imageBaseUrl ? { uri: brand.imageBaseUrl.replace(/\/$/, '') + p } : null
}
