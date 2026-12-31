import { MAX_QTY, MAX_VESSELS } from '../packing/types'
import { CHECKS } from '../../server/checks'
import type { LoadDoc } from '../packing/types'

const MAX_CHARS = 65536
const MAX_LINES = 100
const MAX_SIDE = 5000

const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 120
const size = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= MAX_SIDE
const amount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0
const count = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= MAX_QTY
const source = (v: unknown) => v === 'order' || v === 'guess' || v === 'yours'
const checks = (v: unknown) => v === undefined || (Array.isArray(v) && v.length <= CHECKS.length && v.every((c) => (CHECKS as readonly unknown[]).includes(c)))
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function vesselOk(v: unknown): boolean {
  if (!record(v) || !text(v.id) || !text(v.name)) return false
  if (v.maxWeight !== undefined && !(amount(v.maxWeight) && v.maxWeight > 0)) return false
  if (v.shape === 'barrel') return size(v.innerDiameter) && size(v.innerHeight)
  if (v.shape === 'box') return size(v.w) && size(v.d) && size(v.h)
  return false
}

function rigidOk(v: unknown): boolean {
  return (
    record(v) && text(v.id) && text(v.name) && size(v.w) && size(v.d) && size(v.h) &&
    amount(v.weight) && count(v.qty) && source(v.source) &&
    (v.keepUpright === undefined || typeof v.keepUpright === 'boolean') && checks(v.check)
  )
}

function softOk(v: unknown): boolean {
  return (
    record(v) && text(v.id) && text(v.name) &&
    typeof v.volume === 'number' && Number.isFinite(v.volume) && v.volume > 0 &&
    amount(v.weight) && count(v.qty) && source(v.source) && checks(v.check) &&
    (v.bag === undefined || typeof v.bag === 'boolean')
  )
}

export function encodeLoad(doc: LoadDoc): string {
  return JSON.stringify(doc)
}

/**
 * Read a saved or shared load. Anything that is not a well-formed version 1
 * load comes back as null, so bad data never reaches the packer.
 */
export function decodeLoad(json: string): LoadDoc | null {
  if (typeof json !== 'string' || json.length > MAX_CHARS) return null
  let doc: unknown
  try {
    doc = JSON.parse(json)
  } catch {
    return null
  }
  if (!record(doc) || doc.v !== 1) return null
  if (doc.units !== 'metric' && doc.units !== 'imperial') return null
  const { vessels, rigid, soft } = doc
  if (!Array.isArray(vessels) || vessels.length < 1 || vessels.length > MAX_VESSELS || !vessels.every(vesselOk)) return null
  if (!Array.isArray(rigid) || rigid.length > MAX_LINES || !rigid.every(rigidOk)) return null
  if (!Array.isArray(soft) || soft.length > MAX_LINES || !soft.every(softOk)) return null
  if (doc.choosing !== undefined && doc.choosing !== true) return null
  return doc as unknown as LoadDoc
}
