/* Chat window for the AI support agent (backend/app/agent.py). Hidden while the backend has no Gemini key. */
import { Component, useEffect, useRef, useState } from 'react'
import { Bot, X } from 'lucide-react'
import { api } from './lib/api.js'
import { BRAND } from './data.js'

const TITLES = { book_shipment: 'Book this shipment?', cancel_booking: 'Cancel this booking?', change_booking: 'Save these changes?', send_complaint: 'Send this to our team?' }

// Links in an answer can be clicked
const Linked = ({ text }) => text.split(/(https?:\/\/[^\s<>"')]*[^\s<>"').,;:!?])/).map((t, i) => i % 2 ? <a key={i} href={t} className="break-all font-semibold underline">{t}</a> : t)

// If the chat breaks, only the chat disappears, not the page
class Guard extends Component {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() { return this.state.broken ? null : this.props.children }
}
export const ChatFloat = () => <Guard><Chat/></Guard>

function Chat() {
  const [ready, setReady] = useState(false), [open, setOpen] = useState(false)
  const [log, setLog] = useState([{ text: `Hello! I am the AI assistant of ${BRAND}. I can track a shipment, give a price, answer questions, and help you book, change or cancel a shipment.` }])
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
      if (r.pending) setPending(r.pending)
      else add({ text: r.text })
    } catch (x) {
      add({ text: x.status ? x.message : 'Could not connect. Please try again.', bad: true })
      // The answer may be lost although the work was done, so a new chat starts
      if (body.approved) { chatId.current = null; add({ text: 'Please check My account before you try again.' }) }
      else if (body.approved === false) chatId.current = null
    }
    setBusy(false)
  }
  const submit = e => {
    e.preventDefault()
    const message = text.trim()
    if (!message || busy || pending) return
    setText(''); add({ text: message, me: true }); send({ message })
  }
  const answer = approved => { add({ text: approved ? 'Confirm' : 'No', me: true }); send({ approved }) }

  return <>
    {open && <section aria-label="Chat" className="fixed inset-x-3 bottom-36 z-50 flex h-[min(520px,calc(100dvh-160px))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:left-4 sm:right-auto sm:w-96 lg:bottom-20">
      <header className="flex items-center justify-between bg-navy px-4 py-3 text-white"><b>{BRAND} assistant</b>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close chat"><X size={20}/></button></header>
      <div aria-live="polite" className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-3 text-sm">
        {log.map((m, i) => <p key={i} className={`w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-xl px-3 py-2 ${m.me ? 'ml-auto bg-brand text-white' : 'border border-slate-200 bg-white'} ${m.bad ? '!text-red-700' : ''}`}>{m.me ? m.text : <Linked text={m.text}/>}</p>)}
        {pending && <div className="rounded-xl border border-slate-200 bg-white p-3">
          {pending.map((p, i) => <div key={i}><b className="text-navy">{TITLES[p.name] || 'Please confirm'}</b>
            <dl className="my-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">{Object.entries(p.details).map(([k, v]) => <div key={k} className="contents"><dt>{k.replaceAll('_', ' ')}</dt><dd className="break-words font-semibold text-navy">{String(v)}</dd></div>)}</dl></div>)}
          <div className="flex gap-2"><button type="button" onClick={() => answer(true)} className="btn bg-brand !px-4 !py-2 text-white">Confirm</button>
            <button type="button" onClick={() => answer(false)} className="btn border border-slate-300 !px-4 !py-2">No</button></div></div>}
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
