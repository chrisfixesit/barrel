/// <reference lib="webworker" />
import { computeLoad } from '../state/compute'
import type { LoadDoc, Vessel } from './types'

// Packing runs here, off the main thread, so the page stays responsive.
self.onmessage = (event: MessageEvent<{ id: number; doc: LoadDoc; catalogue: Vessel[] }>) => {
  const { id, doc, catalogue } = event.data
  self.postMessage({ id, computed: computeLoad(doc, catalogue) })
}
