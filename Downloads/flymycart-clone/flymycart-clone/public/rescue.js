// The server sends this in place of a script that no longer exists (see vercel.json).
// Only a page saved by the browser before an update asks for one. Clear the saved copy and open the new version.
const KEY = 'rescued_at'
let last = Date.now()
try { last = Number(sessionStorage.getItem(KEY)) || 0 } catch { /* storage blocked: do not risk reloading again and again */ }
if (Date.now() - last < 20000) throw new Error('This part of the website is missing. Load the page again.')
try { sessionStorage.setItem(KEY, String(Date.now())) } catch { /* checked above */ }
const clean = Promise.all([
  navigator.serviceWorker?.getRegistrations().then(all => Promise.all(all.map(r => r.unregister()))),
  window.caches?.keys().then(all => Promise.all(all.map(k => caches.delete(k)))),
]).catch(() => {})
await Promise.race([clean, new Promise(done => setTimeout(done, 1500))])
location.reload()
await new Promise(() => {}) // the page is closing: show nothing else
export default null
