// Regenerates public/sitemap.xml: blog pages only (/blog + every blog post).
// Run: node scripts/generate-sitemap.mjs
import { writeFileSync } from 'node:fs'
import { BLOG_POSTS } from '../src/blogData.js'

const BASE = 'https://flymycart-clone.vercel.app'
const urls = ['/blog', ...BLOG_POSTS.map(p => `/blog/${p.slug}`)]

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map(u => `  <url><loc>${BASE}${u}</loc></url>`).join('\n') + `\n</urlset>\n`
writeFileSync(new URL('../public/sitemap.xml', import.meta.url), xml)
console.log(`sitemap.xml written: ${urls.length} URLs (blog index + ${BLOG_POSTS.length} blog posts)`)
