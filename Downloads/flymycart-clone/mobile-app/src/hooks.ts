import { useFocusEffect } from '@react-navigation/native'
import { useCallback, useState } from 'react'
import { AppState } from 'react-native'
import { api } from './api'

/** Loads data when the screen or app opens, so admin changes appear. `live` also refreshes every 30 seconds. */
export function useLoad<V>(path: string, enabled = true, live = false) {
  const [data, setData] = useState<V | null>(null)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const load = useCallback(async () => {
    try { setData(await api<V>(path)); setError('') } catch (e) { setError((e as Error).message) }
  }, [path])
  useFocusEffect(useCallback(() => {
    if (!enabled) return
    void load()
    const timer = live ? setInterval(() => { if (AppState.currentState === 'active') void load() }, 30000) : undefined
    const sub = AppState.addEventListener('change', s => { if (s === 'active') void load() })
    return () => { clearInterval(timer); sub.remove() }
  }, [load, enabled, live]))
  return { data, error, refreshing, reload: async () => { setRefreshing(true); await load(); setRefreshing(false) } }
}

/** Runs one action at a time and keeps its error message. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (fn: () => Promise<void>) => {
    if (busy) return
    setBusy(true); setError('')
    try { await fn() } catch (e) { setError((e as Error).message) } finally { setBusy(false) }
  }
  return { busy, error, setError, run }
}
