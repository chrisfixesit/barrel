import { useCallback, useEffect, useRef, useState } from 'react'
import { computeLoad } from './compute'
import type { Computed } from './compute'
import { addVessel, loadSaved, saveLoad } from './storage'
import { VESSELS } from '../catalogue/vessels'
import type { LoadDoc } from '../packing/types'

const phoneStorage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
}

/**
 * The current load: kept on the phone between visits and packed in a worker.
 * A newer change cancels a pack that is still running.
 */
export function useLoad(initial?: LoadDoc) {
  const [doc, setDocState] = useState<LoadDoc>(() => initial ?? loadSaved(phoneStorage))
  const [computed, setComputed] = useState<Computed | null>(null)
  const [busy, setBusy] = useState(true)
  const worker = useRef<Worker | null>(null)
  const latest = useRef(0)
  const persist = initial === undefined
  // Opening the page stores nothing: a list is kept once it has been changed, so an
  // untouched example is never frozen on the phone while the app's example moves on.
  const loaded = useRef(doc)
  const changed = useRef(false)

  useEffect(() => {
    if (doc !== loaded.current) changed.current = true
    if (persist && changed.current) saveLoad(phoneStorage, doc)
    const id = ++latest.current
    setBusy(true)
    worker.current?.terminate()
    try {
      const w = new Worker(new URL('../packing/worker.ts', import.meta.url), { type: 'module' })
      worker.current = w
      w.onmessage = (event: MessageEvent<{ id: number; computed: Computed }>) => {
        if (event.data.id !== latest.current) return
        setComputed(event.data.computed)
        setBusy(false)
      }
      w.onerror = () => {
        setComputed(computeLoad(doc, VESSELS))
        setBusy(false)
      }
      w.postMessage({ id, doc, catalogue: VESSELS })
    } catch {
      // No worker support: pack on the main thread instead.
      setComputed(computeLoad(doc, VESSELS))
      setBusy(false)
    }
    return () => worker.current?.terminate()
  }, [doc, persist])

  const setDoc = useCallback((next: LoadDoc) => setDocState(next), [])
  const addSuggested = useCallback(() => {
    const vessel = computed?.suggestion?.vessel
    if (vessel) setDocState((current) => addVessel(current, vessel))
  }, [computed])

  return { doc, result: computed?.result ?? null, suggestion: computed?.suggestion ?? null, busy, setDoc, addSuggested }
}
