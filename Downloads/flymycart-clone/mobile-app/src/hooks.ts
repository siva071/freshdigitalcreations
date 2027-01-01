import { useFocusEffect } from '@react-navigation/native'
import { useCallback, useState } from 'react'
import { api } from './api'

/** Loads a list each time the screen opens, with pull to refresh. */
export function useLoad<V>(path: string, enabled = true) {
  const [data, setData] = useState<V | null>(null)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const load = useCallback(async () => {
    try { setData(await api<V>(path)); setError('') } catch (e) { setError((e as Error).message) }
  }, [path])
  useFocusEffect(useCallback(() => { if (enabled) void load() }, [load, enabled]))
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
