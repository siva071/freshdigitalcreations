// City and state of an Indian pincode, from Admin > Domestic Pincodes.
import { useEffect, useState } from 'react'
import { api } from './api.js'

const known = new Map()
export const isPin = v => /^[1-9]\d{5}$/.test(String(v || '').trim())
/** { city, state }. Both are empty when the team has not added this pincode, or the server does not answer. */
export function findPlace(pin) {
  pin = String(pin || '').trim()
  if (!isPin(pin)) return Promise.resolve({ city: '', state: '' })
  if (!known.has(pin)) known.set(pin, api(`/api/pincode/${pin}`).catch(() => { known.delete(pin); return { city: '', state: '' } }))
  return known.get(pin)
}
export function usePlace(pin) {
  const [place, setPlace] = useState(null)
  useEffect(() => { let live = true; setPlace(null); if (isPin(pin)) findPlace(pin).then(p => live && setPlace(p)); return () => { live = false } }, [pin])
  return place
}
/** What to show under the pickup and the delivery pincode: both or nothing, and the same details for both. */
export function usePair(from, to) {
  const a = usePlace(from), b = usePlace(to)
  if (!a?.state || !b?.state) return ['', '']
  return [a, b].map(p => `${a.city && b.city ? `City: ${p.city}, ` : ''}State: ${p.state}`)
}
