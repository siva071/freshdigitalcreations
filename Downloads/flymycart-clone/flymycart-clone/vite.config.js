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
    manifest: { name: 'Fly My Cart International Courier', short_name: 'FlyMyCart', description: 'International & Domestic Courier — Ship to 240+ Countries', theme_color: '#fdf100', background_color: '#07122e', display: 'standalone', start_url: '/', icons: [{ src: '/images/logo.webp', sizes: '512x512', type: 'image/webp', purpose: 'any' }] },
    workbox: { globPatterns: ['**/*.{js,css,html,webp,png,svg}'], navigateFallbackDenylist: [/^\/seo\/.+/, /^\/sitemap\.xml$/, /^\/robots\.txt$/] }
  })]
})
