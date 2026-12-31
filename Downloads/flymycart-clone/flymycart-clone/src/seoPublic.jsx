import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MessageCircle, PackageSearch, Plane } from 'lucide-react'
import { Badge, Fade } from './components.jsx'
import { waLink } from './data.js'
import { api } from './lib/api.js'

export const SEO_CATEGORIES = ['Services', 'Guides', 'Blog', 'Destinations', 'Landing Pages', 'Legal & Info']

// Bold and links inside one line of text. No raw HTML reaches the page here.
function inline(text, keyBase) {
  const parts = []
  const re = /(\*\*[^*]+\*\*)|(\[[^\]]+\]\((?:https?:\/\/|\/)[^)\s]+\))/g
  let last = 0
  let m
  let i = 0
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    if (m[1]) {
      parts.push(<strong key={`${keyBase}-${i++}`}>{m[1].slice(2, -2)}</strong>)
    } else {
      const link = m[2].match(/\[([^\]]+)\]\(([^)]+)\)/)
      const external = link[2].startsWith('http')
      parts.push(external
        ? <a key={`${keyBase}-${i++}`} href={link[2]} target="_blank" rel="noreferrer" className="text-brand font-bold underline">{link[1]}</a>
        : <Link key={`${keyBase}-${i++}`} to={link[2]} className="text-brand font-bold underline">{link[1]}</Link>)
    }
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

// Markdown-lite: ## and ### headings, - lists, paragraphs, **bold**, [text](url).
export function renderContent(content, contentType) {
  let text = content || ''
  if (contentType === 'html') {
    // Strip tags and show the words only. Scripts and handlers never run.
    text = text
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<h[12][^>]*>/gi, '\n## ').replace(/<h[34][^>]*>/gi, '\n### ')
      .replace(/<li[^>]*>/gi, '\n- ')
      .replace(/<\/(p|div|h[1-6]|li|ul|ol|tr)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  }
  const blocks = []
  let list = null
  const flush = () => { if (list) { blocks.push({ type: 'list', items: list }); list = null } }
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) { flush(); continue }
    if (line.startsWith('### ')) { flush(); blocks.push({ type: 'h3', text: line.slice(4) }) }
    else if (line.startsWith('## ') || line.startsWith('# ')) { flush(); blocks.push({ type: 'h2', text: line.replace(/^#{1,2} /, '') }) }
    else if (line.startsWith('- ') || line.startsWith('* ')) { (list ||= []).push(line.slice(2)) }
    else { flush(); blocks.push({ type: 'p', text: line }) }
  }
  flush()
  return blocks.map((b, i) => {
    if (b.type === 'h2') return <h2 key={i} className="text-2xl font-black text-navy mt-8 mb-3">{inline(b.text, i)}</h2>
    if (b.type === 'h3') return <h3 key={i} className="text-xl font-extrabold text-navy mt-6 mb-2">{inline(b.text, i)}</h3>
    if (b.type === 'list') return (
      <ul key={i} className="list-disc pl-6 space-y-1.5 text-slate-600 my-3">
        {b.items.map((item, j) => <li key={j}>{inline(item, `${i}-${j}`)}</li>)}
      </ul>)
    return <p key={i} className="text-slate-600 leading-relaxed my-3">{inline(b.text, i)}</p>
  })
}



// Clean pasted HTML for display: drop scripts, styles, frames and event
// handlers. Layout, classes and inline styles stay, so the design shows.
export function sanitizeHtml(html) {
  const text = String(html || '')
  if (typeof DOMParser === 'undefined') {
    return text.replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/\son\w+="[^"]*"/gi, '').replace(/\son\w+='[^']*'/gi, '')
  }
  const doc = new DOMParser().parseFromString(text, 'text/html')
  doc.querySelectorAll('script, style, iframe, object, embed, base, meta, title, link[rel="stylesheet"]').forEach(el => el.remove())
  doc.querySelectorAll('*').forEach(el => {
    ;[...el.attributes].forEach(a => {
      const name = a.name.toLowerCase()
      if (name.startsWith('on')) el.removeAttribute(a.name)
      if ((name === 'href' || name === 'src' || name === 'xlink:href') &&
          /^\s*(javascript|data:text\/html)/i.test(a.value)) el.removeAttribute(a.name)
    })
  })
  return doc.body ? doc.body.innerHTML : ''
}

// HTML string for the admin preview iframe. HTML type keeps its markup.
export function renderContentHtml(content, contentType) {
  let text = content || ''
  if (contentType === 'html') return sanitizeHtml(text)
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const inl = s => esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, '<a href="$2">$1</a>')
  const out = []
  let list = null
  const flush = () => { if (list) { out.push('<ul>' + list.map(i => `<li>${inl(i)}</li>`).join('') + '</ul>'); list = null } }
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) { flush(); continue }
    if (line.startsWith('### ')) { flush(); out.push(`<h3>${inl(line.slice(4))}</h3>`) }
    else if (line.startsWith('## ') || line.startsWith('# ')) { flush(); out.push(`<h2>${inl(line.replace(/^#{1,2} /, ''))}</h2>`) }
    else if (line.startsWith('- ') || line.startsWith('* ')) { (list ||= []).push(line.slice(2)) }
    else { flush(); out.push(`<p>${inl(line)}</p>`) }
  }
  flush()
  return out.join('\n')
}

function setMeta(selector, attr, value) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement(selector.startsWith('link') ? 'link' : 'meta')
    const name = selector.match(/\[(\w+)="([^"]+)"\]/)
    if (name) el.setAttribute(name[1], name[2])
    document.head.appendChild(el)
  }
  el.setAttribute(attr, value)
}

export function SeoIndexPage() {
  const [pages, setPages] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  useEffect(() => {
    const q = new URLSearchParams()
    if (search) q.set('search', search)
    if (category) q.set('category', category)
    api(`/api/seo-pages${q.toString() ? `?${q}` : ''}`)
      .then(list => setPages(Array.isArray(list) ? list : []))
      .catch(() => setPages([]))
  }, [search, category])
  return (
    <section className="py-14 bg-slate-50 min-h-[60vh]"><div className="max-w-7xl mx-auto px-4">
      <div className="text-center"><Badge>Guides and services</Badge>
        <h1 className="text-4xl font-black text-navy mt-3">Courier services and guides</h1>
        <p className="text-slate-500 mt-2">Pages on routes, services and shipping rules. Search by city, country or topic.</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto mt-8">
        <input className="input grow" placeholder="Search pages" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="input sm:w-56" value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {SEO_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {pages === null ? <p className="text-center text-slate-500 mt-10 font-semibold">Loading pages…</p>
        : !pages.length ? <p className="text-center text-slate-500 mt-10 font-semibold">No pages found. Try another search.</p>
        : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
            {pages.map(p => (
              <Fade key={p.id}><Link to={`/seo/${p.slug}`} className="card overflow-hidden block h-full hover:-translate-y-1 hover:shadow-xl transition">
                {p.featured_image_url && !p.featured_image_url.startsWith('data:')
                  ? <img src={p.featured_image_url} alt={p.image_alt || p.title} loading="lazy" className="w-full h-36 object-cover" />
                  : p.featured_image_url
                    ? <img src={p.featured_image_url} alt={p.image_alt || p.title} loading="lazy" className="w-full h-36 object-cover" />
                    : null}
                <div className="p-5">
                  <span className="text-xs font-extrabold text-brand uppercase tracking-wide">{p.category}</span>
                  <h2 className="font-black text-lg text-navy mt-1">{p.title}</h2>
                  {p.meta_description && <p className="text-slate-500 text-sm mt-1">{p.meta_description}</p>}
                </div>
              </Link></Fade>
            ))}
          </div>
        )}
    </div></section>
  )
}

export function SeoPageView() {
  const { slug } = useParams()
  const [page, setPage] = useState(null)
  const [state, setState] = useState('loading')
  useEffect(() => {
    setState('loading')
    api(`/api/seo-pages/${encodeURIComponent(slug)}`)
      .then(p => { setPage(p); setState('ok') })
      .catch(() => setState('missing'))
  }, [slug])
  useEffect(() => {
    if (!page) return
    const title = page.seo_title || `${page.title} | FlyMyCart`
    const desc = page.meta_description || page.ai_summary || ''
    document.title = title
    setMeta('meta[name="description"]', 'content', desc)
    if (page.meta_keywords) setMeta('meta[name="keywords"]', 'content', page.meta_keywords)
    setMeta('meta[name="robots"]', 'content', page.robots || 'index, follow')
    setMeta('link[rel="canonical"]', 'href', page.canonical_url || `https://flymycart-clone.vercel.app/seo/${page.slug}`)
    setMeta('meta[property="og:title"]', 'content', page.og_title || title)
    setMeta('meta[property="og:description"]', 'content', page.og_description || desc)
    if (page.og_image || page.featured_image_url) setMeta('meta[property="og:image"]', 'content', page.og_image || page.featured_image_url)
    setMeta('meta[name="twitter:card"]', 'content', 'summary_large_image')
    setMeta('meta[name="twitter:title"]', 'content', page.twitter_title || page.og_title || title)
    setMeta('meta[name="twitter:description"]', 'content', page.twitter_description || page.og_description || desc)
    if (page.twitter_image || page.og_image) setMeta('meta[name="twitter:image"]', 'content', page.twitter_image || page.og_image)
    document.head.querySelectorAll('script[data-seo-jsonld]').forEach(el => el.remove())
    if ((page.json_ld || '').trim()) {
      try {
        const parsed = JSON.parse(page.json_ld)
        const s = document.createElement('script')
        s.type = 'application/ld+json'
        s.dataset.seoJsonld = '1'
        s.textContent = JSON.stringify(parsed)
        document.head.appendChild(s)
      } catch { /* invalid JSON-LD never reaches the page */ }
    }
    document.head.querySelectorAll('style[data-seo-custom-css]').forEach(el => el.remove())
    if (page.content_type !== 'html' && (page.custom_css || '').trim()) {
      const st = document.createElement('style')
      st.dataset.seoCustomCss = '1'
      st.textContent = page.custom_css
      document.head.appendChild(st)
    }
    if (page.content_type !== 'html' && (page.custom_js || '').trim()) {
      const sc = document.createElement('script')
      sc.dataset.seoCustomJs = '1'
      sc.textContent = page.custom_js
      document.body.appendChild(sc)
      sc.remove()
    }
    return () => {
      document.head.querySelectorAll('style[data-seo-custom-css]').forEach(el => el.remove())
    }
  }, [page])
  if (state === 'loading') return <section className="py-20 text-center text-slate-500 font-semibold">Loading page…</section>
  if (state === 'missing' || !page) return (
    <section className="py-20 bg-slate-50 min-h-[60vh]"><div className="max-w-2xl mx-auto px-4 text-center">
      <h1 className="text-4xl font-black text-navy">Page not found</h1>
      <p className="text-slate-500 mt-3">This page does not exist or is not published yet.</p>
      <Link to="/seo" className="btn bg-brand text-white mt-6 inline-flex">See all pages</Link>
    </div></section>
  )
  return (
    <section id="seo-page" className="seo-page py-12 bg-white min-h-[60vh]"><div className="max-w-4xl mx-auto px-4">
      <nav className="text-sm font-semibold text-slate-500">
        <Link to="/" className="hover:text-brand">Home</Link> / <Link to="/seo" className="hover:text-brand">Pages</Link> / <span className="text-navy">{page.title}</span>
      </nav>
      <span className="text-xs font-extrabold text-brand uppercase tracking-wide block mt-6">{page.category}</span>
      <h1 className="text-4xl font-black text-navy mt-2">{page.title}</h1>
      {page.ai_summary && <p className="text-lg text-slate-600 mt-3">{page.ai_summary}</p>}
      {page.featured_image_url && (
        <img src={page.featured_image_url} alt={page.image_alt || page.title} className="w-full max-h-96 object-cover rounded-3xl mt-6" />
      )}
      {page.content_type === 'html' ? (
        <iframe title={page.title}
          sandbox={(page.custom_js || '').trim() ? 'allow-scripts' : ''}
          srcDoc={`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font-family:system-ui,sans-serif;margin:0;color:#334155}img{max-width:100%}</style><style>${String(page.custom_css || '').replace(/<\/style/gi, '<\\/style')}</style></head><body><main id="seo-page" class="seo-page">${sanitizeHtml(page.content)}</main><script>${String(page.custom_js || '').replace(/<\/script/gi, '<\\/script')}<\/script></body></html>`}
          className="w-full h-[85vh] border border-slate-200 rounded-3xl mt-6 bg-white" />
      ) : (
        <div className="mt-4">{renderContent(page.content, page.content_type)}</div>
      )}
      <div className="flex flex-wrap gap-3 mt-10">
        <Link to="/shipping_rate" className="btn bg-brand text-white"><Plane size={18} />Get a shipping rate</Link>
        <Link to="/track" className="btn border-2 border-navy text-navy"><PackageSearch size={18} />Track a package</Link>
        <a href={waLink()} target="_blank" rel="noreferrer" className="btn bg-wa text-white"><MessageCircle size={18} />Ask on WhatsApp</a>
      </div>
      {page.related?.length > 0 && (
        <div className="mt-14">
          <h2 className="text-2xl font-black text-navy">Related pages</h2>
          <div className="grid sm:grid-cols-2 gap-4 mt-4">
            {page.related.map(r => (
              <Link key={r.slug} to={`/seo/${r.slug}`} className="card p-5 block hover:-translate-y-1 hover:shadow-xl transition">
                <span className="text-xs font-extrabold text-brand uppercase tracking-wide">{r.category}</span>
                <h3 className="font-extrabold text-navy mt-1">{r.title}</h3>
                {r.meta_description && <p className="text-slate-500 text-sm mt-1">{r.meta_description}</p>}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div></section>
  )
}
