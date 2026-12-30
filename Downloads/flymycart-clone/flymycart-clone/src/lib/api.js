// Tiny API client for the FastAPI backend (backend/ folder).
// Set VITE_API_URL in .env to your deployed backend URL in production.
const API_URL = (import.meta.env.VITE_API_URL || 'https://flymycart-api.vercel.app').replace(/\/$/, '')
const TOKEN_KEY = 'fmc_token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = t => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))
export const isLoggedIn = () => Boolean(getToken())

// Throws Error with .status (HTTP code) or .status = 0 when backend unreachable.
export async function api(path, { method = 'GET', body, auth = false } = {}) {
  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(auth && getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    const e = new Error('Backend not reachable. Is it running? (uvicorn app.main:app --port 8000)')
    e.status = 0
    throw e
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = data.detail
    const e = new Error(
      typeof detail === 'string' ? detail
        : Array.isArray(detail) ? detail.map(d => d.msg).join(', ')
        : `Request failed (${res.status})`)
    e.status = res.status
    throw e
  }
  return data
}
