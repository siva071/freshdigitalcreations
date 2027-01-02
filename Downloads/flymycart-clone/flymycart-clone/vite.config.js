import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
const backend = process.env.VITE_API_URL || 'http://localhost:8000'
export default defineConfig({
  // Local dev: finished SEO pages come from the backend, as on Vercel (vercel.json)
  server: { proxy: {
    '^/seo/.+': { target: backend, changeOrigin: true },
    '/sitemap.xml': { target: backend, changeOrigin: true, rewrite: () => '/api/sitemap.xml' },
  } },
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    manifest: { name: 'Globe Courier', short_name: 'Globe Courier', description: 'International and domestic courier from India', theme_color: '#07122e', background_color: '#07122e', display: 'standalone', start_url: '/', icons: [{ src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }] },
    workbox: { globPatterns: ['**/*.{js,css,html,svg}'],
      globIgnores: ['**/rescue.js'],
      // Pictures are kept when they are first shown, not all downloaded on the first visit
      runtimeCaching: [{ urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/(images|offers)\//.test(url.pathname), handler: 'StaleWhileRevalidate', options: { cacheName: 'pictures', expiration: { maxEntries: 150, maxAgeSeconds: 2592000 } } }],
      navigateFallbackDenylist: [/^\/api\//, /^\/seo\/.+/, /^\/sitemap\.xml$/, /^\/robots\.txt$/] }
  })]
})
