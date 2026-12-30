import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  plugins: [react(), VitePWA({
    registerType: 'autoUpdate',
    manifest: { name: 'Fly My Cart International Courier', short_name: 'FlyMyCart', description: 'International & Domestic Courier — Ship to 240+ Countries', theme_color: '#fdf100', background_color: '#07122e', display: 'standalone', start_url: '/', icons: [{ src: '/images/logo.webp', sizes: '512x512', type: 'image/webp', purpose: 'any' }] },
    workbox: { globPatterns: ['**/*.{js,css,html,webp,png,svg}'], navigateFallbackDenylist: [/^\/sitemap\.xml$/, /^\/robots\.txt$/] }
  })]
})
