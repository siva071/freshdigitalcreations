# Globe Courier Clone — flymycart.com rebuild

Rebuilt from 6 SingleFile saves uploaded 30 Dec 2026 (Home, Shipping Rate, Offers,
Social/Blog, Shopza; one duplicate). Same tech stack as detected by Wappalyzer.

## Run it (frontend + backend)
```bash
# Terminal 1 — FastAPI backend (SQLite, zero setup)
cd backend && python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000   # docs: http://localhost:8000/docs

# Terminal 2 — React frontend
npm install
npm run dev        # http://localhost:5173  (calls VITE_API_URL, default http://localhost:8000)
npm run build      # production build -> dist/  (verified passing)
```
Backend details, API list, Neon + Render deploy steps: see `backend/README.md`.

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

## SEO pages
Admin → SEO pages saves to the backend database. Vercel sends `/seo/<slug>` and
`/sitemap.xml` to the backend (`vercel.json`), which returns finished HTML
(`backend/app/seo_render.py`). A saved change is live at once, no rebuild.
Unknown and draft slugs return a real 404.
Every publish, edit, unpublish, delete and import also notifies Bing and other
IndexNow search engines (`backend/app/indexnow.py`). Google reads the sitemap. For your own domain, set `SITE_URL`
on the backend and update the `Sitemap:` line in `public/robots.txt`.

## Env vars (copy `.env.example` to `.env`)
`VITE_GA4_ID`, `VITE_GTM_ID`, `VITE_CLARITY_ID` (use YOUR OWN ids — the original
site's IDs are intentionally not included), `VITE_WHATSAPP_NUMBER`,
`VITE_API_URL` (FastAPI backend URL; set the deployed backend URL in Vercel).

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

**Backend (FastAPI, `backend/`):** real signup/login (JWT + bcrypt), profile,
addresses, server-side rate **estimates**, bookings with AWB + tracking events,
public tracking (real 404 for unknown AWB), Shopza products/orders
(server-side totals), offers + validate, vendor applications (admin list),
enquiries. Tests: `cd backend && .venv/bin/python -m pytest -q` (9 passing).
Frontend falls back to a labelled local estimate if the backend is offline.
**Backend is NOT deployed yet** — push to GitHub, create Neon DB, deploy on
Render, set `VITE_API_URL` in Vercel (steps in `backend/README.md`).

**Placeholder / not included:**
- The ~4,000 SEO route pages in the real sitemap are NOT rebuilt (only main pages).
- Shipping rates are an ESTIMATE table (now server-side), clearly labelled —
  live DHL/FedEx/UPS/Aramex rate + tracking APIs need carrier accounts/keys.
- Tracking shows our booking events only, not carrier GPS/milestones.
- Shopza payment is pending via WhatsApp/COD; no Razorpay gateway yet.
- No OTP/SMS/email verification, no admin UI, no official WhatsApp API.
- Terms/Privacy text is placeholder (not present in the saves) — replace with
  official legal text before going live.
- Analytics IDs are empty until you fill `.env`.
