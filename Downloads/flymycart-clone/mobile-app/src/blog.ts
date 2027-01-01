import type { ImageSourcePropType } from 'react-native'
import posts from './blog.json'
import { photo } from './picture'

export type Post = { slug: string; title: string; description: string; date: string; readMins: number; intro: string; sections: { heading: string; paragraphs: string[] }[]; faqs: string[][] }
export const POSTS = posts as Post[]
const PHOTOS: Record<string, ImageSourcePropType> = {
  'how-to-send-medicines-abroad-from-india': photo.courier, 'volumetric-weight-explained': photo.taste,
  'customs-documents-checklist-international-courier-india': photo.team, 'cheapest-way-to-send-parcel-india-to-usa': photo.plane,
  'how-to-send-homemade-food-sweets-pickles-abroad': photo.pickles, 'student-luggage-shipping-abroad-guide': photo.warehouse,
  'what-cannot-be-sent-by-international-courier': photo.kitchen, 'how-to-track-international-courier-shipment': photo.hero,
}
export const postPhoto = (slug: string) => PHOTOS[slug] ?? photo.hero
