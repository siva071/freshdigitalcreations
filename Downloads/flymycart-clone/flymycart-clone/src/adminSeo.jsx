import React, { useCallback, useEffect, useRef, useState } from 'react'
import { SEO_CATEGORIES, renderContentHtml } from './seoPublic.jsx'

const inputCls = 'border border-slate-300 rounded-lg px-3 py-2 w-full text-sm bg-white text-slate-900'
const btnCls = 'bg-brand text-white font-bold rounded-lg px-4 py-2 text-sm disabled:opacity-50'
const ghostCls = 'border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-semibold bg-white'
const labelCls = 'block text-sm font-bold text-navy mb-1'
const fmtDate = s => (s ? new Date(s).toLocaleString('en-IN') : '')

const emptyPage = {
  title: '', slug: '', category: 'Services', content_type: 'markdown', content: '',
  seo_title: '', meta_description: '', meta_keywords: '', canonical_url: '',
  robots: 'index, follow', priority: 0.8, change_frequency: 'weekly',
  featured_image_url: '', image_alt: '', og_title: '', og_description: '', og_image: '',
  twitter_title: '', twitter_description: '', twitter_image: '',
  ai_summary: '', json_ld: '', custom_css: '', custom_js: '', status: 'draft', show_in_social: false,
}

function downloadJson(name, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}


// Live preview in a sandboxed iframe. Custom CSS and JS run inside the
// frame only, so a broken script cannot crash the admin panel.
function SeoPreview({ form }) {
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const slug = form.slug || 'your-page'
  const metaTitle = form.seo_title || (form.title ? `${form.title} | FlyMyCart` : 'Page title | FlyMyCart')
  const metaDesc = form.meta_description || form.ai_summary || 'Meta description shows here. Fill it in the SEO settings tab.'
  const body = renderContentHtml(form.content, form.content_type)
  const srcDoc = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font-family:system-ui,sans-serif;margin:0;padding:20px;color:#334155;background:#fff}
    h1{color:#07122e;font-size:30px;margin:6px 0} h2{color:#07122e;font-size:22px;margin:24px 0 8px}
    h3{color:#07122e;font-size:18px;margin:18px 0 6px} p{line-height:1.6;margin:10px 0}
    ul{padding-left:22px;line-height:1.6} a{color:#2563eb;font-weight:700}
    .cat{color:#2563eb;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
    .summary{font-size:17px} img.hero{width:100%;max-height:320px;object-fit:cover;border-radius:18px;margin:14px 0}
    .cta{display:inline-block;background:#2563eb;color:#fff;font-weight:800;border-radius:12px;padding:10px 16px;margin:16px 8px 0 0;text-decoration:none}
  </style><style>${form.custom_css || ''}</style></head>
  <body><main id="seo-page" class="seo-page">
    <span class="cat">${esc(form.category)}</span>
    <h1>${esc(form.title || 'Page title')}</h1>
    ${form.ai_summary ? `<p class="summary">${esc(form.ai_summary)}</p>` : ''}
    ${form.featured_image_url ? `<img class="hero" src="${esc(form.featured_image_url)}" alt="${esc(form.image_alt || form.title)}">` : ''}
    ${body || '<p>Write content on the left. The preview updates as you type.</p>'}
    <a class="cta" href="#">Get a shipping rate</a><a class="cta" href="#">Ask on WhatsApp</a>
  </main><script>${form.custom_js || ''}<\/script></body></html>`
  return (
    <div>
      <label className={labelCls}>Preview</label>
      <div className="border border-slate-200 rounded-xl p-3 mb-3 bg-white">
        <div className="text-xs text-slate-500">flymycart-clone.vercel.app/seo/{slug}</div>
        <div className="text-blue-800 text-lg leading-snug">{metaTitle}</div>
        <div className="text-sm text-slate-600">{metaDesc}</div>
      </div>
      <iframe title="Page preview" sandbox="allow-scripts" srcDoc={srcDoc}
        className="w-full h-[560px] border border-slate-300 rounded-xl bg-white" />
      <p className="text-xs text-slate-500 mt-1">Preview updates as you type. CSS and JS run inside this preview only.</p>
    </div>
  )
}

export function SeoPagesAdmin({ adminApi }) {
  const [stats, setStats] = useState(null)
  const [list, setList] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [form, setForm] = useState(null) // null = list view, object = form view
  const [editId, setEditId] = useState(null)
  const [tab, setTab] = useState('content')
  const [codeTab, setCodeTab] = useState('content')
  const [importText, setImportText] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const contentRef = useRef(null)

  const load = useCallback(() => {
    const q = new URLSearchParams({ page, per_page: 10 })
    if (search) q.set('search', search)
    if (category) q.set('category', category)
    if (status) q.set('status', status)
    adminApi(`/api/admin/seo-pages?${q}`).then(setList).catch(e => setErr(e.message))
    adminApi('/api/admin/seo-pages/stats').then(setStats).catch(() => {})
  }, [adminApi, page, search, category, status])
  useEffect(load, [load])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const act = async fn => { try { await fn(); load() } catch (e) { alert(e.message) } }

  const openCreate = () => { setForm({ ...emptyPage }); setEditId(null); setTab('content'); setMsg('') }
  const openEdit = async p => {
    try {
      const full = await adminApi(`/api/admin/seo-pages/${p.id}`)
      setForm({ ...emptyPage, ...full }); setEditId(p.id); setTab('content'); setMsg('')
    } catch (e) { alert(e.message) }
  }

  const save = async e => {
    e.preventDefault()
    if ((form.json_ld || '').trim()) {
      try { JSON.parse(form.json_ld) } catch { alert('JSON-LD is not valid JSON. Fix it or clear the field.'); setTab('ai'); return }
    }
    try {
      const saved = await adminApi(editId ? `/api/admin/seo-pages/${editId}` : '/api/admin/seo-pages',
        { method: editId ? 'PUT' : 'POST', body: { ...form, priority: Number(form.priority) } })
      setForm({ ...emptyPage, ...saved }); setEditId(saved.id)
      setMsg(`Saved. Page URL: ${saved.url}${saved.status === 'draft' ? ' (draft, not public yet)' : ''}`)
      load()
    } catch (ex) { alert(ex.message) }
  }

  const doImport = async text => {
    try {
      const parsed = JSON.parse(text)
      const pages = Array.isArray(parsed) ? parsed : (parsed.pages || [parsed])
      const r = await adminApi('/api/admin/seo-pages/import', { method: 'POST', body: { pages } })
      setMsg(`Import done. Created ${r.created}, updated ${r.updated}, errors ${r.errors.length}.` +
        (r.errors.length ? ` First error: ${r.errors[0].error}` : ''))
      setShowImport(false); setImportText(''); load()
    } catch (e) { alert(`Import failed. ${e.message}`) }
  }

  const insertMd = (before, after = '') => {
    const el = contentRef.current
    if (!el) return
    const start = el.selectionStart || 0
    const end = el.selectionEnd || 0
    const selected = form.content.slice(start, end) || 'text'
    set('content', form.content.slice(0, start) + before + selected + after + form.content.slice(end))
  }

  const onImageFile = e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { alert('Please choose an image file.'); return }
    if (file.size > 1.5 * 1024 * 1024) { alert('Image is too large. Please choose an image under 1.5 MB.'); return }
    const reader = new FileReader()
    reader.onload = () => set('featured_image_url', reader.result)
    reader.readAsDataURL(file)
  }

  if (form) {
    const tabs = [['content', 'Content editor'], ['seo', 'SEO settings'], ['social', 'Social and media'], ['ai', 'AI and JSON-LD'], ['code', 'Code editor']]
    const field = (label, key, props = {}) => (
      <div><label className={labelCls}>{label}</label>
        <input className={inputCls} value={form[key] || ''} onChange={e => set(key, e.target.value)} {...props} /></div>
    )
    const area = (label, key, rows = 3, props = {}) => (
      <div><label className={labelCls}>{label}</label>
        <textarea className={inputCls} rows={rows} value={form[key] || ''} onChange={e => set(key, e.target.value)} {...props} /></div>
    )
    return (
      <form onSubmit={save} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-extrabold text-navy text-lg">{editId ? 'Edit page' : 'Create page'}</h3>
          {editId && form.slug && (
            <a className="text-brand font-bold text-sm" href={`/seo/${form.slug}`} target="_blank" rel="noreferrer">Preview live page</a>
          )}
        </div>
        {msg && <p className="bg-green-50 text-green-800 font-semibold rounded-xl p-3 text-sm break-all">{msg}</p>}
        <div className="flex flex-wrap gap-2">
          {tabs.map(([k, t]) => (
            <button key={k} type="button" onClick={() => setTab(k)}
              className={`rounded-lg px-3 py-1.5 text-sm font-bold ${tab === k ? 'bg-navy text-white' : 'bg-slate-100 text-navy'}`}>{t}</button>
          ))}
        </div>

        {tab === 'content' && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              {field('Page title *', 'title', { required: true, placeholder: 'Courier from Bangalore to USA' })}
              {field('URL slug', 'slug', { placeholder: 'courier-from-bangalore-to-usa (blank = from title)' })}
              <div><label className={labelCls}>Category</label>
                <select className={inputCls} value={form.category} onChange={e => set('category', e.target.value)}>
                  {SEO_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select></div>
              <div><label className={labelCls}>Content type</label>
                <select className={inputCls} value={form.content_type} onChange={e => set('content_type', e.target.value)}>
                  <option value="markdown">Markdown</option>
                  <option value="html">HTML</option>
                  <option value="text">Text</option>
                </select></div>
            </div>
            <div className="grid lg:grid-cols-2 gap-5 items-start">
            <div>
              <label className={labelCls}>Code</label>
              <div className="flex flex-wrap gap-2 mb-2">
                <button type="button" className={ghostCls} onClick={() => insertMd('\n## ', '\n')}>Heading</button>
                <button type="button" className={ghostCls} onClick={() => insertMd('**', '**')}>Bold</button>
                <button type="button" className={ghostCls} onClick={() => insertMd('\n- ', '\n')}>List item</button>
                <button type="button" className={ghostCls} onClick={() => insertMd('[', '](/shipping_rate)')}>Link</button>
              </div>
              <textarea ref={contentRef} className={`${inputCls} font-mono`} rows={24} value={form.content}
                onChange={e => set('content', e.target.value)}
                placeholder={'Write the page here.\n\n## Heading\nParagraph text.\n\n- List item'} />
              <p className="text-xs text-slate-500 mt-1">Markdown: ## for heading, - for list, **bold**, [text](/shipping_rate) for a link.</p>
            </div>
            <SeoPreview form={form} />
            </div>
          </div>
        )}

        {tab === 'seo' && (
          <div className="grid sm:grid-cols-2 gap-4">
            {field('SEO title', 'seo_title', { placeholder: 'Title shown on Google' })}
            {field('Meta keywords', 'meta_keywords', { placeholder: 'courier, parcel, usa' })}
            <div className="sm:col-span-2">{area('Meta description', 'meta_description', 3, { placeholder: 'Two lines shown under the title on Google.' })}</div>
            {field('Canonical URL', 'canonical_url', { placeholder: 'Blank = this page URL' })}
            <div><label className={labelCls}>Robots</label>
              <select className={inputCls} value={form.robots} onChange={e => set('robots', e.target.value)}>
                <option value="index, follow">index, follow</option>
                <option value="noindex, follow">noindex, follow</option>
                <option value="index, nofollow">index, nofollow</option>
                <option value="noindex, nofollow">noindex, nofollow</option>
              </select></div>
            <div><label className={labelCls}>Priority (0 to 1)</label>
              <input className={inputCls} type="number" step="0.1" min="0" max="1" value={form.priority}
                onChange={e => set('priority', e.target.value)} /></div>
            <div><label className={labelCls}>Change frequency</label>
              <select className={inputCls} value={form.change_frequency} onChange={e => set('change_frequency', e.target.value)}>
                {['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'].map(f => <option key={f} value={f}>{f}</option>)}
              </select></div>
          </div>
        )}

        {tab === 'social' && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-[1fr_auto] gap-4 items-start">
              <div className="space-y-3">
                {field('Featured image URL', 'featured_image_url', { placeholder: 'Paste image link, or upload below', value: form.featured_image_url?.startsWith('data:') ? '' : (form.featured_image_url || '') })}
                <div><label className={labelCls}>Upload featured image (max 1.5 MB)</label>
                  <input className={inputCls} type="file" accept="image/*" onChange={onImageFile} /></div>
                {form.featured_image_url && <button type="button" className={ghostCls} onClick={() => set('featured_image_url', '')}>Remove image</button>}
              </div>
              {form.featured_image_url
                ? <img src={form.featured_image_url} alt="Preview" className="w-56 h-32 object-cover rounded-xl border border-slate-200" />
                : <div className="w-56 h-32 rounded-xl border border-dashed border-slate-300 grid place-items-center text-slate-400 text-sm font-semibold">No image</div>}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {field('Image alt text', 'image_alt')}
              {field('OG title', 'og_title')}
              {area('OG description', 'og_description', 2)}
              {field('OG image URL', 'og_image', { value: form.og_image?.startsWith('data:') ? '' : (form.og_image || '') })}
              {field('Twitter title', 'twitter_title')}
              {area('Twitter description', 'twitter_description', 2)}
              {field('Twitter image URL', 'twitter_image', { value: form.twitter_image?.startsWith('data:') ? '' : (form.twitter_image || '') })}
            </div>
          </div>
        )}

        {tab === 'ai' && (
          <div className="space-y-4">
            {area('AI summary', 'ai_summary', 3, { placeholder: 'One short summary of this page. It shows under the heading.' })}
            {area('JSON-LD structured data', 'json_ld', 10, { placeholder: '{"@context":"https://schema.org","@type":"Service","name":"..."}', className: `${inputCls} font-mono` })}
            <p className="text-xs text-slate-500">Leave blank if you do not need it. The save checks the JSON and rejects bad JSON.</p>
          </div>
        )}

        {tab === 'code' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {[['content', 'Content'], ['css', 'CSS'], ['js', 'JS']].map(([k, label]) => (
                <button key={k} type="button" onClick={() => setCodeTab(k)}
                  className={`rounded-lg px-4 py-1.5 text-sm font-bold ${codeTab === k ? 'bg-brand text-white' : 'bg-slate-100 text-navy'}`}>{label}</button>
              ))}
            </div>
            <div className="grid lg:grid-cols-2 gap-5 items-start">
              <div>
                <label className={labelCls}>Code</label>
                {codeTab === 'content' && (
                  <>
                    <textarea className={`${inputCls} font-mono`} rows={24} value={form.content}
                      onChange={e => set('content', e.target.value)}
                      placeholder="Page content. Markdown, HTML or text, as set in the content editor tab." />
                    <p className="text-xs text-slate-500 mt-1">Same content field as the content editor tab. HTML pages show words only in the content. Put styling in CSS and scripts in JS.</p>
                  </>
                )}
                {codeTab === 'css' && (
                  <>
                    <textarea className={`${inputCls} font-mono`} rows={24} value={form.custom_css || ''}
                      onChange={e => set('custom_css', e.target.value)}
                      placeholder={'/* CSS for this page only */\n.seo-page h1 { color: #b91c1c; }'} />
                    <p className="text-xs text-slate-500 mt-1">This CSS loads only on this page. Use .seo-page to target this page.</p>
                  </>
                )}
                {codeTab === 'js' && (
                  <>
                    <textarea className={`${inputCls} font-mono`} rows={24} value={form.custom_js || ''}
                      onChange={e => set('custom_js', e.target.value)}
                      placeholder={'// JS for this page only\ndocument.querySelector(".seo-page h1").style.color = "#b91c1c";'} />
                    <p className="text-xs text-slate-500 mt-1">This JS runs only on this page. In the preview it runs inside a safe frame.</p>
                  </>
                )}
              </div>
              <SeoPreview form={form} />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4">
          <div><label className={labelCls}>Status</label>
            <select className={inputCls} value={form.status} onChange={e => set('status', e.target.value)}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select></div>
          <label className="flex items-center gap-2 font-semibold text-sm mt-5">
            <input type="checkbox" checked={form.show_in_social} onChange={e => set('show_in_social', e.target.checked)} />
            Show in social feed
          </label>
          <div className="flex gap-2 mt-5 ml-auto">
            <button type="button" className={ghostCls} onClick={() => { setForm(null); setEditId(null) }}>Cancel</button>
            <button className={btnCls}>{editId ? 'Save changes' : 'Create page'}</button>
          </div>
        </div>
      </form>
    )
  }

  return (
    <div className="space-y-5">
      {err && <p className="text-red-600 font-semibold">{err}</p>}
      {msg && <p className="bg-green-50 text-green-800 font-semibold rounded-xl p-3 text-sm">{msg}</p>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[['Total pages', stats?.total ?? '…'], ['Published', stats?.published ?? '…'],
          ['Drafts', stats?.drafts ?? '…'], ['In social feed', stats?.in_social ?? '…']].map(([t, n]) => (
          <div key={t} className="bg-white rounded-2xl border border-slate-200 p-4">
            <div className="text-sm font-bold text-slate-500">{t}</div>
            <div className="text-3xl font-black text-navy mt-1">{n}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3 items-center">
        <input className={`${inputCls} sm:w-72`} placeholder="Search pages by title or slug"
          value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        <select className={`${inputCls} sm:w-48`} value={category} onChange={e => { setCategory(e.target.value); setPage(1) }}>
          <option value="">All categories</option>
          {SEO_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select className={`${inputCls} sm:w-40`} value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}>
          <option value="">All status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <div className="flex gap-2 ml-auto">
          <button className={ghostCls} onClick={() => setShowImport(v => !v)}>Import JSON</button>
          <button className={btnCls} onClick={openCreate}>Create page</button>
        </div>
      </div>
      {showImport && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h3 className="font-extrabold text-navy">Import pages from JSON</h3>
          <p className="text-sm text-slate-500">Paste a JSON list of pages, or choose a JSON file. Pages with the same slug update. New slugs create.</p>
          <input className={inputCls} type="file" accept="application/json,.json" onChange={e => {
            const file = e.target.files?.[0]
            if (file) file.text().then(doImport)
          }} />
          <textarea className={`${inputCls} font-mono`} rows={6} value={importText}
            onChange={e => setImportText(e.target.value)} placeholder='[{"title":"...","slug":"...","content":"...","status":"published"}]' />
          <button className={btnCls} onClick={() => doImport(importText)} disabled={!importText.trim()}>Import pasted JSON</button>
        </div>
      )}
      {!list ? <p>Loading…</p> : !list.items.length ? (
        <p className="bg-white rounded-2xl border p-6">No pages found. Click Create page to add the first one.</p>
      ) : (
        <>
          <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200">
            <table className="min-w-full text-sm">
              <thead><tr className="bg-slate-50 text-left">
                {['Page', 'Category', 'Status', 'Social', 'Updated', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 font-extrabold text-navy whitespace-nowrap">{h}</th>))}
              </tr></thead>
              <tbody>
                {list.items.map(p => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 align-top border-t border-slate-100">
                      <b className="text-navy">{p.title}</b><br />
                      <a className="text-brand font-semibold break-all" href={`/seo/${p.slug}`} target="_blank" rel="noreferrer">/seo/{p.slug}</a>
                    </td>
                    <td className="px-4 py-3 align-top border-t border-slate-100 whitespace-nowrap">{p.category}</td>
                    <td className="px-4 py-3 align-top border-t border-slate-100">
                      <button className={`rounded-full px-3 py-1 text-xs font-extrabold ${p.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'}`}
                        onClick={() => act(() => adminApi(`/api/admin/seo-pages/${p.id}`, { method: 'PATCH', body: { status: p.status === 'published' ? 'draft' : 'published' } }))}>
                        {p.status === 'published' ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="px-4 py-3 align-top border-t border-slate-100">
                      <input type="checkbox" checked={p.show_in_social} aria-label="Show in social feed"
                        onChange={e => act(() => adminApi(`/api/admin/seo-pages/${p.id}`, { method: 'PATCH', body: { show_in_social: e.target.checked } }))} />
                    </td>
                    <td className="px-4 py-3 align-top border-t border-slate-100 whitespace-nowrap">{fmtDate(p.updated_at)}</td>
                    <td className="px-4 py-3 align-top border-t border-slate-100 whitespace-nowrap">
                      <button className="text-brand font-bold mr-3" onClick={() => navigator.clipboard?.writeText(p.url)}>Copy URL</button>
                      <button className="text-brand font-bold mr-3" onClick={() => downloadJson(`${p.slug}.json`, [p])}>Export JSON</button>
                      <button className="text-brand font-bold mr-3" onClick={() => openEdit(p)}>Edit</button>
                      <button className="text-red-600 font-bold"
                        onClick={() => confirm(`Delete page "${p.title}"?`) && act(() => adminApi(`/api/admin/seo-pages/${p.id}`, { method: 'DELETE' }))}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-3 text-sm font-semibold">
            <span>{list.total ? `${(list.page - 1) * list.per_page + 1} to ${Math.min(list.total, list.page * list.per_page)} of ${list.total} pages` : '0 pages'}</span>
            <button className={ghostCls} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Prev</button>
            <span>Page {list.page} of {list.pages}</span>
            <button className={ghostCls} disabled={page >= list.pages} onClick={() => setPage(p => p + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  )
}
