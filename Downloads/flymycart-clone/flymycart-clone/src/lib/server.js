// The address of the backend.
// On the live website every request goes to the website's own address, and vercel.json passes /api on to the backend.
// The browser then needs no extra permission request (CORS) before each call. Local work and the phone app call the backend directly.
const DIRECT = (import.meta.env.VITE_API_URL || 'https://flymycart-api.vercel.app').replace(/\/$/, '')
export const API_URL = location.protocol === 'https:' && location.hostname !== 'localhost' ? '' : DIRECT
/** Pictures uploaded in the admin panel come from the backend */
export const pic = src => (src?.startsWith('/api/') ? API_URL + src : src)
