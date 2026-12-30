// Regenerates public/sitemap.xml: core pages + blog + every city-to-country SEO route.
// Run: node scripts/generate-sitemap.mjs
import { writeFileSync } from 'node:fs'
import { SEO_CITIES, SEO_COUNTRIES, routePath } from '../src/seoData.js'
import { BLOG_POSTS } from '../src/blogData.js'

const BASE = 'https://flymycart-clone.vercel.app'
const core = ['/', '/shipping_rate', '/domestic-quote', '/shopza', '/offers', '/social', '/track', '/vendor', '/terms', '/privacy', '/blog']
const urls = [...core]
for (const p of BLOG_POSTS) urls.push(`/blog/${p.slug}`)
for (const city of SEO_CITIES) for (const country of SEO_COUNTRIES) urls.push(routePath(city.slug, country.slug))

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(u => `  <url><loc>${BASE}${u}</loc></url>`).join('\n') + `\n</urlset>\n`
writeFileSync(new URL('../public/sitemap.xml', import.meta.url), xml)
console.log(`sitemap.xml written: ${urls.length} URLs (${SEO_CITIES.length} cities x ${SEO_COUNTRIES.length} countries = ${SEO_CITIES.length * SEO_COUNTRIES.length} routes, ${BLOG_POSTS.length} blog posts, ${core.length} core)`)
