/* Chat window for the AI support agent (backend/app/agent.py).
   NOT shown on the website yet. To show it, in main.jsx:
     import { ChatFloat } from './chat.jsx'
   and put <ChatFloat/> next to <WhatsAppFloat/>. */
import { useEffect, useRef, useState } from 'react'
import { Bot, X } from 'lucide-react'
import { api } from './lib/api.js'
import { BRAND } from './data.js'

const TITLES = { book_shipment: 'Confirm this booking', send_enquiry: 'Send this to our team' }

// Links in an answer can be clicked
const Linked = ({ text }) => text.split(/(https?:\/\/[^\s<>"')]*[^\s<>"').,;:!?])/).map((t, i) => i % 2 ? <a key={i} href={t} className="break-all font-semibold underline">{t}</a> : t)

export function ChatFloat() {
  const [ready, setReady] = useState(false), [open, setOpen] = useState(false)
  const [log, setLog] = useState([{ text: `Hello! I am the AI assistant of ${BRAND}. I can track a shipment, give a price, book a courier, answer questions or pass on a complaint.` }])
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [pending, setPending] = useState(null)
  const chatId = useRef(null), end = useRef(null)
  useEffect(() => { api('/api/chat').then(r => setReady(r.ready)).catch(() => {}) }, [])
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [log, pending, busy, open])
  if (!ready) return null

  const add = m => setLog(l => [...l, m])
  const send = async body => {
    setBusy(true); setPending(null)
    try {
      const r = await api('/api/chat', { method: 'POST', auth: true, body: { ...body, chat_id: chatId.current } })
      chatId.current = r.chat_id
      r.pending ? setPending(r.pending) : add({ text: r.text })
    } catch (e) {
      add({ text: e.status ? e.message : 'Could not connect. Please try again.', bad: true })
      if ('approved' in body) { chatId.current = null; add({ text: 'Please check My account before you book again.' }) }
    }
    setBusy(false)
  }
  const submit = e => {
    e.preventDefault()
    const message = text.trim()
    if (!message || busy || pending) return
    setText(''); add({ text: message, me: true }); send({ message })
  }
  const answer = approved => { add({ text: approved ? 'Confirm' : 'Cancel', me: true }); send({ approved }) }

  return <>
    {open && <section aria-label="Chat" className="fixed inset-x-3 bottom-36 z-50 flex h-[min(520px,calc(100dvh-170px))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:left-auto sm:w-96 lg:bottom-32">
      <header className="flex items-center justify-between bg-navy px-4 py-3 text-white"><b>{BRAND} assistant</b>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close chat"><X size={20}/></button></header>
      <div aria-live="polite" className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-3 text-sm">
        {log.map((m, i) => <p key={i} className={`w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-xl px-3 py-2 ${m.me ? 'ml-auto bg-brand text-white' : 'border border-slate-200 bg-white'} ${m.bad ? '!text-red-700' : ''}`}>{m.me ? m.text : <Linked text={m.text}/>}</p>)}
        {pending && <div className="rounded-xl border border-slate-200 bg-white p-3">
          {pending.map((p, i) => <div key={i}><b className="text-navy">{TITLES[p.name] || p.name}</b>
            <dl className="my-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">{Object.entries(p.details).map(([k, v]) => <div key={k} className="contents"><dt>{k.replaceAll('_', ' ')}</dt><dd className="break-words font-semibold text-navy">{String(v)}</dd></div>)}</dl></div>)}
          <div className="flex gap-2"><button type="button" onClick={() => answer(true)} className="btn bg-brand !px-4 !py-2 text-white">Confirm</button>
            <button type="button" onClick={() => answer(false)} className="btn border border-slate-300 !px-4 !py-2">Cancel</button></div></div>}
        {busy && <p>Checking...</p>}
        <div ref={end}/>
      </div>
      <form onSubmit={submit} className="flex gap-2 border-t border-slate-200 p-3">
        <input className="input !px-3 !py-2" value={text} onChange={e => setText(e.target.value)} maxLength={1000} aria-label="Message" placeholder="Your message"/>
        <button disabled={busy || !!pending || !text.trim()} className="btn bg-brand !px-4 !py-2 text-white disabled:opacity-50">Send</button></form>
    </section>}
    <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? 'Close chat' : 'Open chat'}
      className="fixed bottom-20 left-4 z-50 rounded-full bg-brand p-3 text-white shadow-lg lg:bottom-4"><Bot size={22}/></button>
  </>
}
