import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Loader2, Search, X } from 'lucide-react'

const API_URL = (import.meta.env.VITE_API_URL || 'https://flymycart-api.vercel.app').replace(/\/$/, '')
const KEY = 'fmc_admin_token'
export const getToken = () => localStorage.getItem(KEY)
export const setToken = t => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY))

export async function adminApi(path, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch { throw new Error('Cannot reach the server. Check your internet and try again.') }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const e = new Error(typeof data.detail === 'string' ? data.detail
      : Array.isArray(data.detail) ? data.detail.map(d => `${String((d.loc || []).at(-1)).replaceAll('_', ' ')}: ${d.msg}`).join('\n')
      : `Request failed (${res.status})`)
    e.status = res.status
    if (res.status === 401 && getToken() && path !== '/api/admin/login') { setToken(null); window.dispatchEvent(new Event('fmc-admin-signout')) }
    throw e
  }
  return data
}

/* refresh = number that goes up when the header refresh button is pressed; query = text from the header search */
export const PanelContext = createContext({ refresh: 0, query: '', toast: () => {} })
export const usePanel = () => useContext(PanelContext)

export function useLoad(path, live = false) {
  const { refresh } = usePanel()
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  const load = useCallback(() => adminApi(path).then(d => { setData(d); setErr('') }).catch(e => setErr(e.message)), [path])
  useEffect(() => { load() }, [load, refresh])
  useEffect(() => {
    if (!live) return
    const t = setInterval(() => { if (!document.hidden) adminApi(path).then(setData).catch(() => {}) }, 20000)
    return () => clearInterval(t)
  }, [path, live])
  return { data, err, reload: load }
}

/** Runs a change, shows the result, and stops double clicks. */
export function useAct(after) {
  const { toast } = usePanel()
  const [busy, setBusy] = useState(false)
  const act = async (fn, done) => {
    if (busy) return false
    setBusy(true)
    try { await fn(); if (done) toast(done); window.dispatchEvent(new Event('site-changed')); await after?.(); return true } catch (e) { toast(e.message, true); return false } finally { setBusy(false) }
  }
  return [act, busy]
}

export const rupees = n => '₹' + Number(n || 0).toLocaleString('en-IN')
export const title = s => (s || '').replaceAll('_', ' ').replace(/^./, x => x.toUpperCase())
export const dateOf = s => (s ? new Date(s).toLocaleDateString('en-IN') : '')
export const timeOf = s => (s ? new Date(s).toLocaleTimeString('en-IN') : '')
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
export const matches = (q, ...fields) => fields.join(' ').toLowerCase().includes(q.trim().toLowerCase())

export const input = 'w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20'
const TONES = {
  blue: 'bg-blue-600 text-white hover:bg-blue-700', green: 'bg-green-600 text-white hover:bg-green-700', plain: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50',
  outline: 'border border-blue-200 bg-white text-blue-700 hover:bg-blue-50', danger: 'bg-red-600 text-white hover:bg-red-700',
  softGreen: 'bg-green-100 text-green-800 hover:bg-green-200', softRed: 'bg-red-100 text-red-800 hover:bg-red-200', white: 'bg-white text-blue-700 hover:bg-blue-50', whiteGreen: 'bg-white text-green-700 hover:bg-green-50',
}
export const Button = ({ tone = 'blue', icon: Icon, busy, small, className = '', children, ...p }) =>
  <button type="button" disabled={busy} {...p} className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-50 ${small ? 'px-3 py-1.5 text-sm' : 'px-5 py-2.5'} ${TONES[tone]} ${className}`}>
    {busy ? <Loader2 size={18} className="animate-spin" /> : Icon ? <Icon size={small ? 16 : 18} /> : null}{children}</button>
export const IconButton = ({ icon: Icon, label, tone = 'text-blue-600', ...p }) =>
  <button type="button" title={label} aria-label={label} {...p} className={`rounded-md p-2 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${tone}`}><Icon size={20} /></button>

const BANNER = { blue: 'from-blue-600 to-blue-800', green: 'from-green-600 to-green-800', purple: 'from-purple-600 to-purple-800' }
export const Banner = ({ tone = 'blue', title: t, sub, number, label, children }) => (
  <div className={`flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-gradient-to-r ${BANNER[tone]} p-6 text-white shadow-lg sm:px-10 sm:py-10`}>
    <div><h1 className="text-2xl font-bold sm:text-4xl">{t}</h1><p className="mt-2 text-base text-white/90 sm:text-xl">{sub}</p></div>
    <div className="flex items-center gap-5">{number !== undefined && <div className="text-right"><div className="text-2xl font-bold sm:text-3xl">{number}</div><div className="text-white/90">{label}</div></div>}{children}</div>
  </div>
)
export const PageTitle = ({ icon: Icon, title: t, sub, children }) => <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="flex items-center gap-3 text-3xl font-bold text-slate-900">{Icon && <Icon className="text-blue-600" size={30} />}{t}</h1><p className="mt-1 text-lg text-slate-600">{sub}</p></div>{children}</div>
export const Stats = ({ items, cols = 4 }) => (
  <div className={`grid grid-cols-2 gap-4 lg:gap-8 ${cols === 6 ? 'lg:grid-cols-4 2xl:grid-cols-6' : 'lg:grid-cols-4'}`}>{items.map(([label, value, color, Icon, sub]) => (
    <div key={label} className="flex items-center justify-between gap-2 rounded-2xl bg-white p-5 shadow-md sm:p-7"><div className="min-w-0"><div className="text-slate-600 sm:text-lg">{label}</div><div className={`mt-1 break-words text-2xl font-bold sm:text-3xl ${color}`}>{value}</div>{sub && <div className="text-sm text-slate-500">{sub}</div>}</div><Icon size={34} className={`hidden shrink-0 sm:block ${color}`} /></div>))}</div>
)
export const Panel = ({ className = '', ...p }) => <div {...p} className={`rounded-2xl bg-white p-5 shadow-md sm:p-7 ${className}`} />
export const SearchBox = ({ value, onChange, placeholder }) => <div className="relative flex-1"><Search size={22} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input type="search" aria-label={placeholder} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={`${input} py-3.5 pl-12 text-lg`} /></div>
export const Filter = ({ value, onChange, options, label }) => <select aria-label={label} value={value} onChange={e => onChange(e.target.value)} className={`${input} py-3.5 text-lg sm:w-64`}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>

const PILL = { green: 'bg-green-100 text-green-800', blue: 'bg-blue-100 text-blue-800', amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-800', purple: 'bg-purple-100 text-purple-800', slate: 'bg-slate-100 text-slate-700', orange: 'bg-orange-100 text-orange-800' }
export const Pill = ({ tone = 'slate', icon: Icon, children }) => <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium ${PILL[tone]}`}>{Icon && <Icon size={16} />}{children}</span>

export function Table({ head, rows, render, empty }) {
  const [shown, setShown] = useState(50)
  if (!rows.length) return <Panel className="py-14 text-center text-lg text-slate-600">{empty}</Panel>
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-md"><div className="overflow-x-auto"><table className="min-w-full text-left">
      <thead className="bg-slate-50"><tr>{head.map(h => <th key={h} scope="col" className="px-5 py-4 text-sm font-semibold uppercase tracking-wider text-slate-600 lg:px-7">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-200">{rows.slice(0, shown).map(render)}</tbody></table></div>
      {rows.length > shown && <div className="border-t border-slate-200 p-4 text-center"><Button tone="plain" onClick={() => setShown(shown + 50)}>Show more ({rows.length - shown} left)</Button></div>}</div>
  )
}
export const Td = ({ className = '', ...p }) => <td {...p} className={`px-5 py-5 align-middle text-slate-700 lg:px-7 ${className}`} />
export const DateCell = ({ value }) => <Td className="whitespace-nowrap"><div className="text-slate-900">{dateOf(value)}</div><div className="text-sm text-slate-500">{timeOf(value)}</div></Td>

export function Modal({ title: t, onClose, children, wide }) {
  const box = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const before = document.activeElement
    const key = e => { if (e.key === 'Escape') close.current() }
    document.addEventListener('keydown', key); document.body.style.overflow = 'hidden'; box.current?.focus()
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; before?.focus?.() }
  }, [])
  return <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/50 p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t} className={`w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} rounded-2xl bg-white shadow-2xl outline-none`}>
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4"><h2 className="text-xl font-bold text-slate-900">{t}</h2><IconButton icon={X} label="Close" tone="text-slate-600" onClick={onClose} /></div><div className="p-6">{children}</div></div></div>
}
/* ---- "Are you sure?" box. ask(text, run) keeps the box open with a spinner until run() finishes. ---- */
export const ask = (text, run, { yes = 'Delete', tone = 'danger' } = {}) => new Promise(done => window.dispatchEvent(new CustomEvent('fmc-ask', { detail: { text, run, yes, tone, done } })))
export function AskHost() {
  const [q, setQ] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const no = useRef(null)
  useEffect(() => { const open = e => { setFailed(false); setBusy(false); setQ(e.detail) }; window.addEventListener('fmc-ask', open); return () => window.removeEventListener('fmc-ask', open) }, [])
  useEffect(() => { if (!q) return; no.current?.focus(); const key = e => { if (e.key === 'Escape' && !busy) { e.stopImmediatePropagation(); end(false) } }; window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true) }, [q, busy])
  const end = ok => { q?.done(ok); setQ(null) }
  const go = async () => { setBusy(true); setFailed(false); const ok = (await q.run()) !== false; setBusy(false); if (ok) end(true); else setFailed(true) }
  return q && <div className="fixed inset-0 z-[55] grid place-items-center bg-slate-900/60 p-4"><div role="alertdialog" aria-modal="true" aria-label={q.text} className="w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl"><p className="text-xl font-semibold text-slate-900">{q.text}</p>
    {busy && <p className="mt-3 text-slate-600">Working. This can take a few seconds.</p>}{failed && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-red-800">This did not work. The reason is shown at the bottom of the screen. You can try again.</p>}
    <div className="mt-6 flex justify-end gap-3"><button ref={no} type="button" disabled={busy} onClick={() => end(false)} className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:opacity-50">Cancel</button><Button tone={q.tone} busy={busy} onClick={go}>{q.yes}</Button></div></div></div>
}
export const Field = ({ label, hint, wide, children, ...p }) => <label className={`block ${wide ? 'sm:col-span-2' : ''}`}><span className="mb-1.5 block font-medium text-slate-900">{label}</span>{children || <input className={input} {...p} />}{hint && <span className="mt-1 block text-sm text-slate-500">{hint}</span>}</label>
export const Check = ({ label, checked, onChange }) => <label className="flex items-center gap-3 font-medium text-slate-900"><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="h-5 w-5 accent-blue-600" />{label}</label>
export const Facts = ({ rows }) => <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">{rows.filter(r => r[1]).map(([k, v]) => <div key={k}><dt className="text-sm text-slate-500">{k}</dt><dd className="whitespace-pre-wrap break-words text-slate-900">{v}</dd></div>)}</dl>
export const State = ({ err, reload }) => err ? <Panel className="text-center"><p className="mb-4 text-red-700">{err}</p><Button onClick={reload}>Try again</Button></Panel> : <div className="grid place-items-center py-20 text-blue-600"><Loader2 size={34} className="animate-spin" aria-label="Loading" /></div>

export function downloadCsv(name, head, rows) {
  // A leading = + - @ would run as a formula in Excel, so mark those cells as text
  const cell = v => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replaceAll('"', '""')}"` }
  const url = URL.createObjectURL(new Blob(['\ufeff' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
