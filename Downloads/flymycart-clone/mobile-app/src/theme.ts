/** `navy`, `blue` and `yellow` are the website's dark, main and accent colours. remote.ts replaces them with the admin panel's choice. */
export const c = {
  navy: '#07122e', blue: '#1257d6', yellow: '#ffbf1f', green: '#15803d', red: '#b91c1c',
  bg: '#f8fafc', card: '#ffffff', line: '#e2e8f0', text: '#334155', muted: '#55617a', onNavy: '#cbd5e1',
  blueSoft: '#e7eefb', redSoft: '#fdeaea', greenSoft: '#e4f5ea', yellowSoft: '#fff5d9',
}
/** The website's fonts. One file per weight, because Android does not pick weights from a custom family. */
export const f = {
  body: 'Inter_400Regular', medium: 'Inter_500Medium', bold: 'Inter_700Bold',
  head: 'Lexend_700Bold', black: 'Lexend_800ExtraBold',
}
/** Light background made from a colour: amount is how much of the colour stays, 0 to 1 */
export const tint = (hex: string, amount = 0.1) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * amount + 255 * (1 - amount)).toString(16).padStart(2, '0')).join('')
