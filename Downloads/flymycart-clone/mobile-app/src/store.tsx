import AsyncStorage from '@react-native-async-storage/async-storage'
import * as SecureStore from 'expo-secure-store'
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Platform } from 'react-native'
import { api, ApiError, DEMO, setApiToken, setOnExpired, type Product, type User } from './api'

const KEY = 'courier_token'
// The sign-in token is kept in the phone's encrypted storage, never in plain storage.
const vault = {
  get: async () => { try { return Platform.OS === 'web' ? null : await SecureStore.getItemAsync(KEY) } catch { return null } },
  set: async (t: string | null) => {
    if (Platform.OS === 'web') return
    try { t ? await SecureStore.setItemAsync(KEY, t) : await SecureStore.deleteItemAsync(KEY) } catch { /* stays signed in for this session only */ }
  },
}

export type CartLine = { product: Product; qty: number }
type Store = {
  ready: boolean; user: User | null; signedIn: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (b: { name: string; email: string; phone: string; password: string }) => Promise<void>
  signOut: () => void
  saveProfile: (b: { name: string; phone: string }) => Promise<void>
  cart: CartLine[]; cartCount: number; cartTotal: number
  lastCountry: string; setLastCountry: (c: string) => void
  setQty: (p: Product, qty: number) => void; clearCart: () => void; syncCart: (fresh: Product[]) => void
}
const Ctx = createContext<Store>(null as unknown as Store)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [cart, setCart] = useState<CartLine[]>([])
  const [lastCountry, setLastCountry] = useState('India')
  const loaded = useRef(false)

  const signOut = () => { setApiToken(null); setSignedIn(false); setUser(null); void vault.set(null); AsyncStorage.removeItem('pickup').catch(() => {}) }

  useEffect(() => {
    setOnExpired(signOut)
    void (async () => {
      try { const raw = DEMO ? null : await AsyncStorage.getItem('cart'); if (raw) setCart(JSON.parse(raw)) } catch { /* start with an empty cart */ }
      try { const to = DEMO ? null : await AsyncStorage.getItem('country'); if (to) setLastCountry(to) } catch { /* India */ }
      loaded.current = true
      const t = await vault.get()
      if (t) { setApiToken(t); setSignedIn(true) }
      setReady(true)
      if (t) { try { setUser(await api<User>('/api/auth/me')) } catch (e) { if (e instanceof ApiError && e.status === 401) signOut() } }
    })()
  }, [])
  useEffect(() => { if (loaded.current && !DEMO) AsyncStorage.setItem('cart', JSON.stringify(cart)).catch(() => {}) }, [cart])

  useEffect(() => { if (loaded.current && !DEMO) AsyncStorage.setItem('country', lastCountry).catch(() => {}) }, [lastCountry])

  const enter = async (path: string, body: object) => {
    const r = await api<{ access_token: string; user: User }>(path, 'POST', body)
    setApiToken(r.access_token); setUser(r.user); setSignedIn(true); await vault.set(r.access_token)
  }

  const value = useMemo<Store>(() => ({
    ready, user, signedIn, signOut, lastCountry, setLastCountry,
    signIn: (email, password) => enter('/api/auth/login', { email, password }),
    signUp: b => enter('/api/auth/signup', b),
    saveProfile: async b => setUser(await api<User>('/api/auth/me', 'PUT', b)),
    cart, cartCount: cart.reduce((s, l) => s + l.qty, 0), cartTotal: cart.reduce((s, l) => s + l.qty * l.product.price, 0),
    setQty: (product, qty) => setCart(old => {
      if (qty <= 0) return old.filter(l => l.product.id !== product.id)
      const n = Math.min(qty, 100)
      return old.some(l => l.product.id === product.id) ? old.map(l => (l.product.id === product.id ? { product, qty: n } : l)) : [...old, { product, qty: n }]
    }),
    clearCart: () => setCart([]),
    // Refresh saved prices and drop products that are no longer sold
    syncCart: fresh => setCart(old => old.flatMap(l => { const p = fresh.find(x => x.id === l.product.id); return p ? [{ product: p, qty: l.qty }] : [] })),
  }), [ready, user, signedIn, cart, lastCountry])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
