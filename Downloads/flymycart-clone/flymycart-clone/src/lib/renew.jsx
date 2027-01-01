import React from 'react'

/* After an update of the website, a tab that was open before still asks for files of the old version.
   Those files are gone, so the page renews itself once. The cart and the sign-in are saved in the browser and stay. */
const KEY = 'renewed_at'
function renew() {
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY)) < 20_000) return false // it did not help the first time
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch { return false }
  const clean = Promise.all([
    navigator.serviceWorker?.getRegistrations().then(all => Promise.all(all.map(r => r.unregister()))),
    window.caches?.keys().then(all => Promise.all(all.map(k => caches.delete(k)))),
  ]).catch(() => {})
  Promise.race([clean, new Promise(done => setTimeout(done, 1500))]).then(() => location.reload())
  return true
}
/** React.lazy for a part of the site. Keeps its loading screen while the page renews itself. */
export const part = load => React.lazy(() => load().catch(e => { if (renew()) return new Promise(() => {}); throw e }))

/** Shown in place of an empty page when a part cannot load or crashes */
export class Safe extends React.Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidUpdate(old) { if (this.state.failed && old.at !== this.props.at) this.setState({ failed: false }) }
  render() {
    if (!this.state.failed) return this.props.children
    return <div role="alert" className="mx-auto grid min-h-[60vh] max-w-md place-content-center p-6 text-center"><h1 className="text-2xl font-bold text-slate-900">This page did not open</h1><p className="mt-2 text-slate-600">Check your internet, then load the page again. Your cart is safe.</p><button type="button" className="mx-auto mt-5 rounded-xl bg-blue-700 px-6 py-3 font-bold text-white" onClick={() => { try { sessionStorage.removeItem(KEY) } catch { /* storage blocked */ } if (!renew()) location.reload() }}>Load again</button></div>
  }
}
