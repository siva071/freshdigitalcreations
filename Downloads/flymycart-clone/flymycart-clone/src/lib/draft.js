// What the customer chose on the quote page and typed on the booking page. Kept in this browser tab only.
export const DRAFT = 'booking_draft', FORM = 'booking_form'
export const load = k => { try { return JSON.parse(sessionStorage.getItem(k)) } catch { return null } }
export const keep = (k, v) => { try { if (v) sessionStorage.setItem(k, JSON.stringify(v)); else sessionStorage.removeItem(k) } catch { /* storage blocked */ } }
export const startBooking = draft => { keep(DRAFT, draft); keep(FORM, null) }
