# FlyMyCart Clone — flymycart.com rebuild

Rebuilt from 6 SingleFile saves uploaded 30 Dec 2026 (Home, Shipping Rate, Offers,
Social/Blog, Shopza; one duplicate). Same tech stack as detected by Wappalyzer.

## Run it
```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build -> dist/  (verified passing)
npm run preview
```

## Tech stack (Wappalyzer → where it is used)
| Detected | Used here |
|---|---|
| React | React 19, `src/main.jsx`, `src/pages.jsx`, `src/components.jsx` |
| React Router 7.6.3 | `react-router-dom` pinned exactly `7.6.3` |
| Vite | Vite 6 build/dev (`vite.config.js`) |
| Tailwind CSS | Tailwind 3, brand colors navy `#07122e`, blue `#1257d6`, yellow `#fdf100` |
| Framer Motion | Page/section animations (`motion`, `Fade`) |
| Lucide | `lucide-react` icons everywhere |
| Goober | CSS-in-JS `Badge` component (`src/components.jsx`) |
| PWA | `vite-plugin-pwa` — manifest + service worker (autoUpdate) |
| Capacitor | `@capacitor/core` + `@capacitor/cli`, `capacitor.config.json` |
| Open Graph | OG/Twitter meta in `index.html` |
| Priority Hints | `fetchpriority="high"` hero preload + `preconnect` in `index.html` |
| Google Analytics GA4 | Loads only if `VITE_GA4_ID` set (`.env`) |
| Google Tag Manager | Loads only if `VITE_GTM_ID` set |
| Microsoft Clarity | Loads only if `VITE_CLARITY_ID` set |
| WhatsApp Business Chat | Floating WhatsApp button + booking links (`VITE_WHATSAPP_NUMBER`) |
| Google Maps | Keyless Maps embed per branch in footer |
| UPS / FedEx / DHL | Carrier table + rate comparison (also Aramex, Blue Dart, Delhivery) |

## Capacitor (mobile app)
```bash
npm run build
npx cap add android    # and/or: npx cap add ios
npx cap sync
npx cap open android
```

## Env vars (copy `.env.example` to `.env`)
`VITE_GA4_ID`, `VITE_GTM_ID`, `VITE_CLARITY_ID` (use YOUR OWN ids — the original
site's IDs are intentionally not included), `VITE_WHATSAPP_NUMBER`.

## Pages
`/` Home · `/shipping_rate` · `/domestic-quote` · `/shopza` · `/offers` ·
`/social` (Blog/Videos) · `/track` · `/signin` · `/signup` · `/vendor` ·
`/profile` · `/terms` · `/privacy`

## What is exact from the saves vs placeholder (honest list)
**From the saves:** layout/sections, copy, colors, nav/footer, phone
+91 99457 86417, support@flymycart.com, all 7 Bengaluru branch addresses,
carrier table, stats, reviews, FAQs, Christmas offer XMAS15 (15% off,
1–31 Dec 2026), Shopza categories/brands/products with prices (Kaju Katli ₹127,
Motichoor Laddu ₹4,500, Mysore Pak ₹150, Ghee Laddu ₹78), festival collections,
video titles, and images extracted from the saves (`public/images/`, resized).

**Placeholder / not included:**
- The ~4,000 SEO route pages in the real sitemap are NOT rebuilt (only main pages).
- No backend: login/signup/vendor/profile are UI stubs with validation.
- Shipping rates are a client-side ESTIMATE table, clearly labelled — connect
  real DHL/FedEx/UPS/Aramex rate APIs for live prices. Booking goes via WhatsApp.
- Tracking shows a demo status timeline — connect carrier tracking APIs.
- Terms/Privacy text is placeholder (not present in the saves) — replace with
  official legal text before going live.
- Shopza cart checkout goes via WhatsApp; no payment gateway.
- Analytics IDs are empty until you fill `.env`.
