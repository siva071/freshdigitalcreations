// Client for the existing FastAPI backend - the same one the website uses.
import { demoApi } from './demo'

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://flymycart-api.vercel.app').replace(/\/$/, '')
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1'

export type User = { id: number; name: string; email: string; phone: string; is_admin: boolean }
export type Quote = { carrier: string; transit: string; price: number }
export type QuoteResult = { note: string; chargeable_weight_kg: number; dimensional_weight_kg: number; quotes: Quote[] }
export type Shipment = {
  shipment_type: 'international' | 'domestic'; destination_country: string; pickup_pincode: string; delivery_pincode: string
  category: string; weight_kg: number; length_cm: number | null; width_cm: number | null; height_cm: number | null
}
export type TrackEvent = { status: string; description: string; location: string; created_at: string }
export type Booking = {
  id: number; awb: string; shipment_type: string; carrier: string; category: string; destination_country: string
  chargeable_weight_kg: number; estimated_price: number; status: string; created_at: string; events: TrackEvent[]
}
export type Tracking = { awb: string; status: string; carrier: string; destination_country: string; events: TrackEvent[] }
export type Product = { id: number; name: string; brand: string; tag: string; description: string; price: number; mrp: number; image: string; rating: string; category?: string; unit?: string; left?: number | null }
export type Order = { id: number; total: number; status: string; payment_status: string; delivery_country: string; created_at: string; items: { product_id: number; product_name: string; unit_price: number; quantity: number }[] }
export type Offer = { id: number; code: string; title: string; description: string; discount_percent: number; valid_from: string; valid_to: string; image_url?: string }
export type Guide = { id: number; title: string; slug: string; category: string; content_type: string; meta_description: string; featured_image_url: string; url: string; content?: string }

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message) }
}

let token: string | null = null
let onExpired: () => void = () => {}
export const setApiToken = (t: string | null) => { token = t }
export const setOnExpired = (fn: () => void) => { onExpired = fn }

export async function api<T>(path: string, method: 'GET' | 'POST' | 'PUT' = 'GET', body?: unknown): Promise<T> {
  if (DEMO) return demoApi(path, method, body, token) as Promise<T>
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 30000)
  let res: Response
  let data: any
  try {
    res = await fetch(API_URL + path, {
      method, signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    data = await res.json().catch(() => null)
  } catch {
    throw new ApiError('Cannot reach the server. Check your internet and try again.', 0)
  } finally { clearTimeout(timer) }
  if (!res.ok) {
    const d = data?.detail
    const msg = typeof d === 'string' ? d : Array.isArray(d) ? d.map((x: any) => x.msg).join(', ') : 'Something went wrong. Please try again.'
    if (res.status === 401 && token && !path.includes('/auth/login')) { onExpired(); throw new ApiError('Your sign-in has expired. Please sign in again.', 401) }
    throw new ApiError(msg, res.status)
  }
  return data as T
}
