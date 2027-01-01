/** The website's colours. remote.ts replaces them with the admin panel's choice (Admin > Website > Colours). */
export const c = {
  navy: '#07122e', blue: '#1257d6', yellow: '#ffbf1f', green: '#15803d', red: '#b91c1c',
  page: '#ffffff', bg: '#f8fafc', card: '#ffffff', line: '#e2e8f0', head: '#07122e', text: '#475569', muted: '#475569', onNavy: '#e2e8f0',
  top: '#07122e', topText: '#ffffff', header: '#ffffff', headerText: '#07122e', hero: '#07122e', heroText: '#ffffff', foot: '#07122e', footText: '#e2e8f0',
  onBlue: '#ffffff', onYellow: '#07122e', wa: '#16a34a', strip: '#fbbf24', stripText: '#07122e',
  blueSoft: '#e7eefb', redSoft: '#fdeaea', greenSoft: '#e4f5ea', yellowSoft: '#fff5d9',
}
/** The website's fonts. One file per weight, because Android does not pick weights from a custom family. */
export const f = {
  body: 'Inter_400Regular', medium: 'Inter_500Medium', bold: 'Inter_700Bold',
  head: 'Lexend_700Bold', black: 'Lexend_800ExtraBold',
}
const parts = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
/** A colour mixed into the card colour: amount is how much of the colour stays, 0 to 1 */
export const tint = (hex: string, amount = 0.1, base = c.card) => { const b = parts(base); return '#' + parts(hex).map((v, i) => Math.round(v * amount + b[i] * (1 - amount)).toString(16).padStart(2, '0')).join('') }
const light = (hex: string) => parts(hex).map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }
/** The wanted colour when it is easy to read on the background, otherwise a dark or pale one */
export const readable = (wanted: string, bg: string, dark = '#07122e', pale = '#ffffff') => (contrast(wanted, bg) >= 4.5 ? wanted : contrast(dark, bg) > contrast(pale, bg) ? dark : pale)
/** The same colour, made lighter or darker only as far as needed to be easy to read on the background */
export function shade(hex: string, bg: string) {
  const to = light(bg) > 0.18 ? '#000000' : '#ffffff'
  for (let keep = 1; keep > 0; keep -= 0.1) { const x = tint(hex, keep, to); if (contrast(x, bg) >= 4.5) return x }
  return to
}
