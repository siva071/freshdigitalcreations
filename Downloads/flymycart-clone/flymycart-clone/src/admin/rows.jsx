/* Shared parts for the lists the admin can edit: loading, forms, selection, CSV files and price changes. */
import React, { useEffect, useRef, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { adminApi, ask, Button, Check, downloadCsv, Field, IconButton, input, Modal, Pill, State, Td, useAct, useLoad, usePanel } from './ui.jsx'
import { ImageField } from './money.jsx'
import { Icon, ICONS } from '../icons.jsx'

export function useDelay(value, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t) }, [value, ms])
  return v
}

/** One list from the server, with search, filters, selection and every change the screens need. */
export function useRows(kind, filters = {}, limit = 50) {
  const { query } = usePanel()
  const [q, setQ] = useState(query)
  const [show, setShow] = useState(limit)
  const [picked, setPicked] = useState([])
  const text = useDelay(q)
  const params = new URLSearchParams({ q: text, limit: show, ...Object.fromEntries(Object.entries(filters).filter(f => f[1] !== '')) })
  const { data, err, loading, reload } = useLoad(`/api/admin/rows/${kind}?${params}`)
  const base = useLoad(`/api/admin/rows/${kind}?limit=1`)
  const again = async () => { await Promise.all([reload(), base.reload()]) }
  const [act, busy] = useAct(again)
  const url = `/api/admin/rows/${kind}`
  const clean = ({ id, position, ...r }) => r
  return {
    kind, q, setQ, err, loading: loading || q !== text, reload: again, act, busy, picked, setPicked, items: data?.items || [], ready: Boolean(data && base.data),
    found: data?.total || 0, amount: data?.amount || 0, total: base.data?.total || 0, active: base.data?.active || 0,
    more: () => setShow(show + 200),
    save: (r, done = 'Saved') => act(() => adminApi(r.id ? `${url}/${r.id}` : url, { method: r.id ? 'PUT' : 'POST', body: clean(r) }), done),
    toggle: (r, on = 'Turned on', off = 'Turned off') => act(() => adminApi(`${url}/${r.id}`, { method: 'PUT', body: { ...clean(r), active: !r.active } }), r.active ? off : on),
    move: (r, up) => act(() => adminApi(`${url}/${r.id}/move`, { method: 'POST', body: { up } })),
    remove: async (ids, what) => { const ok = await ask(`Delete ${what}? This cannot be undone.`, () => act(() => adminApi(`${url}/delete`, { method: 'POST', body: ids === 'all' ? { all: true } : { ids } }), 'Deleted')); if (ok) setPicked([]); return ok },
    adjust: (percent, ids) => act(() => adminApi(`${url}/adjust`, { method: 'POST', body: { percent, all: !ids?.length, ids: ids || [] } }), 'Prices changed'),
    load: (rows, done) => act(() => adminApi(`${url}/import`, { method: 'POST', body: { rows } }), done),
  }
}

/* ---------- CSV ---------- */
export function parseCsv(text) {
  const out = [[]]
  let cell = '', quoted = false
  const end = () => { out.at(-1).push(cell.trim().replace(/^'(?=[=+\-@])/, '')); cell = '' }
  for (let i = 0, s = text.replace(/^\ufeff/, ''); i < s.length; i++) {
    const c = s[i]
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++ } else quoted = false }
    else if (c === '"') quoted = true
    else if (c === ',') end()
    else if (c === '\n') { end(); out.push([]) }
    else if (c !== '\r') cell += c
  }
  end()
  return out.filter(r => r.some(Boolean))
}
const plain = h => h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
/** columns: [field, heading]. Reads the headings in any order, and accepts the field name too. */
export function readCsv(text, columns) {
  const [head, ...lines] = parseCsv(text)
  if (!head || !lines.length) throw new Error('This file has no rows. Download the example file to see the format.')
  const keys = head.map(h => columns.find(c => plain(c[1]) === plain(h) || plain(c[0]) === plain(h))?.[0])
  const missing = columns.filter(c => c[2] && !keys.includes(c[0])).map(c => c[1])
  if (missing.length) throw new Error(`These columns are missing: ${missing.join(', ')}.`)
  return lines.map(l => Object.fromEntries(keys.map((k, i) => [k, l[i]]).filter(([k, v]) => k && v).map(([k, v]) => k === 'active' ? [k, !/^(no|off|false|0|inactive|hidden)$/i.test(v)] : [k, v])))
}
export const saveCsv = (name, columns, rows) => downloadCsv(name, columns.map(c => c[1]), rows.map(r => columns.map(c => c[0] === 'active' ? (r.active ? 'Active' : 'Inactive') : r[c[0]])))

export function UploadButton({ list, columns, children, what = 'rows', ...p }) {
  const file = useRef(null)
  const { toast } = usePanel()
  const pick = async e => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    let rows
    try { rows = readCsv(await f.text(), columns) } catch (x) { return toast(x.message, true) }
    ask(`Add ${rows.length} ${what} from ${f.name}?`, () => list.load(rows, `${rows.length} ${what} uploaded`), { yes: 'Upload', tone: 'blue' })
  }
  return <><input ref={file} type="file" accept=".csv,text/csv" aria-label={`${children} file`} className="hidden" onChange={pick} /><Button busy={list.busy} onClick={() => file.current.click()} {...p}>{children}</Button></>
}

/* ---------- table ---------- */
/** columns: [heading, row => content, extra class] */
export function RowTable({ list, columns, empty, name, onEdit, flat, actions, select = true }) {
  if (!list.ready) return <State small flat={flat} err={list.err} reload={list.reload} />
  const ids = list.items.map(r => r.id), all = ids.length > 0 && ids.every(i => list.picked.includes(i))
  const th = 'px-5 py-4 text-sm font-semibold uppercase tracking-wider text-slate-600 lg:px-7'
  return <div aria-busy={list.loading} className={`fade-in overflow-hidden bg-white ${flat ? '' : 'rounded-2xl shadow-md'}`}><div className="overflow-x-auto"><table className="min-w-full text-left">
    <thead className="bg-slate-50"><tr>{select && <th className={`${th} w-14`}><input type="checkbox" aria-label="Select all shown" className="h-4 w-4 accent-blue-600" checked={all} onChange={() => list.setPicked(all ? [] : ids)} /></th>}{columns.map(c => <th key={c[0]} scope="col" className={`${th} ${c[2] || ''}`}>{c[0]}</th>)}{onEdit && <th scope="col" className={th}>Actions</th>}</tr></thead>
    <tbody className={`divide-y divide-slate-200 transition-opacity duration-200 ${list.busy || list.loading ? 'opacity-60' : ''}`}>{list.items.map(r => <tr key={r.id} className="hover:bg-slate-50">
      {select && <Td><input type="checkbox" aria-label={`Select ${name(r)}`} className="h-4 w-4 accent-blue-600" checked={list.picked.includes(r.id)} onChange={() => list.setPicked(list.picked.includes(r.id) ? list.picked.filter(i => i !== r.id) : [...list.picked, r.id])} /></Td>}
      {columns.map(c => <Td key={c[0]} className={c[2] || ''}>{c[1](r)}</Td>)}
      {onEdit && <Td><div className="flex">{actions?.(r)}<IconButton icon={Pencil} label={`Edit ${name(r)}`} onClick={() => onEdit(r)} /><IconButton icon={Trash2} tone="text-red-600" label={`Delete ${name(r)}`} onClick={() => list.remove([r.id], name(r))} /></div></Td>}</tr>)}</tbody></table></div>
    {!list.items.length && <div className="px-6 py-14 text-center text-lg text-slate-600">{list.total ? 'Nothing matches your search.' : empty}</div>}
    {list.found > list.items.length && <div className="border-t border-slate-200 p-4 text-center"><Button tone="plain" onClick={list.more}>Show more ({(list.found - list.items.length).toLocaleString('en-IN')} left)</Button></div>}</div>
}
export const ActivePill = ({ row, list }) => <button type="button" title={row.active ? 'Click to turn off' : 'Click to turn on'} onClick={() => list.toggle(row)} className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"><Pill tone={row.active ? 'green' : 'slate'}>{row.active ? 'Active' : 'Inactive'}</Pill></button>

/* ---------- form ---------- */
/** fields: {k, label, type: text|number|area|select|image|countries, options, required, hint, wide, ...input props} */
export function RowForm({ title, fields, row, onSave, onClose, busy, note, activeLabel = 'Active', saveLabel = 'Save' }) {
  const { toast } = usePanel()
  const [f, setF] = useState(row)
  const set = (k, v) => setF(old => ({ ...old, [k]: v }))
  const submit = async e => {
    e.preventDefault()
    const body = { ...f }
    for (const x of fields) if (x.type === 'number') body[x.k] = body[x.k] === '' || body[x.k] == null ? (x.empty === undefined ? 0 : x.empty) : Number(body[x.k])
    if (await onSave(body)) onClose()
  }
  return <Modal wide title={title} onClose={onClose}><form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
    {fields.map(({ k, type = 'text', options, label, hint, wide, empty, ...p }) => type === 'icon' ? <div key={k} className="sm:col-span-2"><div className="mb-1.5 font-medium text-slate-900">{label}</div><div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">{Object.keys(ICONS).map(n => <button key={n} type="button" role="radio" aria-checked={f[k] === n} aria-label={n} title={n} onClick={() => set(k, n)} className={`rounded-lg border p-2.5 ${f[k] === n ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}><Icon name={n} size={20} /></button>)}</div></div> : type === 'image' ? <ImageField key={k} logo={p.logo === 'style' ? f.style === 'logo' : p.logo} value={f[k]} onChange={v => set(k, v)} toast={toast} />
      : <Field key={k} label={label} hint={hint} wide={wide || type === 'area'}>{type === 'area' ? <textarea rows={4} className={input} value={f[k] ?? ''} onChange={e => set(k, e.target.value)} {...p} />
        : type === 'select' ? <select className={input} value={f[k]} onChange={e => set(k, e.target.value)} {...p}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        : <><input className={input} type={type} step={type === 'number' ? 'any' : undefined} min={type === 'number' ? 0 : undefined} list={options ? `list-${k}` : undefined} value={f[k] ?? ''} onChange={e => set(k, e.target.value)} {...p} />{options && <datalist id={`list-${k}`}>{options.map(o => <option key={o} value={o} />)}</datalist>}</>}</Field>)}
    {activeLabel && <div className="self-center"><Check label={activeLabel} checked={f.active} onChange={v => set('active', v)} /></div>}
    {note && <div className="rounded-lg bg-blue-50 p-4 text-blue-900 sm:col-span-2">{note(f)}</div>}
    <div className="flex gap-3 sm:col-span-2"><Button type="submit" busy={busy}>{saveLabel}</Button><Button tone="plain" onClick={onClose}>Cancel</Button></div></form></Modal>
}

export function AdjustForm({ list, onClose, what = 'rates' }) {
  const [p, setP] = useState('')
  const n = list.picked.length
  return <Modal title="Adjust Rates (%)" onClose={onClose}><form className="space-y-5" onSubmit={async e => { e.preventDefault(); if (await list.adjust(Number(p), list.picked)) onClose() }}>
    <p>{n ? `This changes the ${n} ${what} you selected.` : `This changes all ${list.total.toLocaleString('en-IN')} ${what}. To change only some, tick them in the table first.`}</p>
    <Field label="Change by (%)" type="number" step="any" min="-90" max="500" required autoFocus value={p} onChange={e => setP(e.target.value)} placeholder="5" hint="Enter 5 to raise prices by 5%, or -3 to lower them by 3%." />
    <div className="flex gap-3"><Button type="submit" busy={list.busy} disabled={!Number(p) || list.busy}>Change prices</Button><Button tone="plain" onClick={onClose}>Cancel</Button></div></form></Modal>
}
