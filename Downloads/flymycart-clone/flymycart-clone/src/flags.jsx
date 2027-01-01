/* Country names, codes and flags. The flag pictures come from flagcdn.com. */
import { useState } from 'react'

const regions = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' })
const AZ = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
const SKIP = new Set(['EU', 'EZ', 'UN', 'XA', 'XB', 'ZZ', 'QO', 'AC', 'CP', 'CQ', 'DG', 'EA', 'IC', 'TA', 'BU', 'CS', 'DD', 'FX', 'NT', 'SU', 'TP', 'YD', 'YU', 'ZR', 'AN', 'UK', 'DY', 'HV', 'NH', 'RH', 'VD'])
const CODES = Object.fromEntries(AZ.flatMap(a => AZ.map(b => a + b)).filter(c => !SKIP.has(c)).map(c => [regions.of(c), c]).filter(([n]) => n).map(([n, c]) => [n, c]))
export const COUNTRY_NAMES = Object.keys(CODES).sort()
const ALIAS = { usa: 'US', us: 'US', uk: 'GB', england: 'GB', uae: 'AE', dubai: 'AE', 'south korea': 'KR', turkey: 'TR', myanmar: 'MM', 'hong kong': 'HK', macau: 'MO', 'czech republic': 'CZ' }
const LOWER = Object.fromEntries(Object.entries(CODES).map(([n, c]) => [n.toLowerCase(), c]))
export const countryCode = name => ALIAS[name.trim().toLowerCase()] || LOWER[name.trim().toLowerCase()] || ''
export function Flag({ name, className = 'h-8 w-12' }) {
  const code = countryCode(name)
  const [bad, setBad] = useState(false)
  return code && !bad ? <img src={`https://flagcdn.com/w80/${code.toLowerCase()}.png`} alt="" onError={() => setBad(true)} className={`${className} shrink-0 border border-slate-200 object-cover`} />
    : <span className={`${className} grid shrink-0 place-items-center bg-slate-100 text-sm font-bold text-slate-600`}>{code || name.slice(0, 2).toUpperCase()}</span>
}
