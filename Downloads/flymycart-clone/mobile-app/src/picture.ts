import { brand } from './brand'

/** Pictures from the admin panel can be an uploaded file (data:image/...), a web link, or a website path. */
export function picture(p?: string): string {
  if (!p) return ''
  if (/^(https:\/\/|data:image\/)/i.test(p)) return p
  return p.startsWith('/') && brand.imageBaseUrl ? brand.imageBaseUrl.replace(/\/$/, '') + p : ''
}
