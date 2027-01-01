/* Icons the admin can choose from for cards and steps */
import { Banknote, Box, ClipboardList, Clock, CreditCard, FileText, Gift, Globe, Headset, Heart, Home, IndianRupee, MapPin, Percent, Phone, Plane, Search, ShieldCheck, ShoppingBag, ShoppingCart, Star, Tag, ThumbsUp, Truck, Users, Weight, Zap } from 'lucide-react'
export const ICONS = { globe: Globe, plane: Plane, truck: Truck, box: Box, bag: ShoppingBag, cart: ShoppingCart, home: Home, map: MapPin, zap: Zap, clock: Clock, shield: ShieldCheck, rupee: IndianRupee, percent: Percent, money: Banknote, card: CreditCard, tag: Tag, gift: Gift, file: FileText, clipboard: ClipboardList, weight: Weight, search: Search, headset: Headset, phone: Phone, users: Users, star: Star, heart: Heart, thumb: ThumbsUp }
export const Icon = ({ name, ...p }) => { const I = ICONS[name] || Box; return <I {...p}/> }
/** Light background made from a colour */
export const tint = (color, amount = 10) => ({ background: `color-mix(in srgb, ${color} ${amount}%, rgb(var(--card)))` })
