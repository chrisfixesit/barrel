// Internal units everywhere: millimetres, grams, cubic millimetres.

import type { Check } from '../../server/checks'

/** Where a line's size came from. A guess is never shown as a fact. */
export type Source = 'order' | 'guess' | 'yours'

export type RigidItem = {
  id: string
  name: string
  w: number
  d: number
  h: number
  weight: number
  qty: number
  /** Bottles and the like: never laid on a side. */
  keepUpright?: boolean
  source: Source
  /** What the reader said a shipper may ask about. */
  check?: Check[]
}

/** Clothes, towels, bedding: a volume that fills gaps, not a shape. */
export type SoftItem = {
  id: string
  name: string
  volume: number
  weight: number
  qty: number
  source: Source
  check?: Check[]
  /** A bag of rice, flour or the like: it squashes but does not pour, so it needs a pocket its own size. */
  bag?: boolean
}

export type Barrel = {
  id: string
  name: string
  shape: 'barrel'
  innerDiameter: number
  innerHeight: number
  maxWeight?: number
}

export type Box = {
  id: string
  name: string
  shape: 'box'
  w: number
  d: number
  h: number
  maxWeight?: number
}

export type Vessel = Barrel | Box

/**
 * One placed unit, with its size as placed (after any turning).
 * x, y, z is the lowest corner. A barrel's origin is the centre of its
 * floor; a box's origin is a floor corner.
 */
export type Placement = {
  itemId: string
  unit: number
  x: number
  y: number
  z: number
  w: number
  d: number
  h: number
}

export type LeftOut = { itemId: string; unit: number; reason: 'too-big' | 'no-space' }

export type Verdict = 'fits' | 'tight' | 'over'

export type PackResult = {
  placed: Placement[]
  /** Soft units placed, by item id. */
  softPlaced: Record<string, number>
  leftOut: LeftOut[]
  fillRatio: number
  weight: number
  verdict: Verdict
}

export type LoadDoc = {
  v: 1
  units: 'metric' | 'imperial'
  vessels: Vessel[]
  rigid: RigidItem[]
  soft: SoftItem[]
  /** True until the person picks what they are packing into. Left out once they have. */
  choosing?: true
}

/** Soft items may fill this share of the space rigid items leave empty. */
export const SOFT_FILL_SHARE = 0.7
/**
 * The smallest pocket a bag of dry goods can settle into: a slot this wide and
 * this long, and at least this deep. A 10 lb bag of rice is about 90 mm thick
 * and 200 mm wide, so it stands in a slot between boxes but not in a crack.
 */
export const BAG_SLOT = 100
export const BAG_SPAN = 200
export const BAG_DEPTH = 100
/** At or above this fill the answer is "tight". */
export const TIGHT_AT = 0.9
/** Share of an item's base that must rest on something. */
export const SUPPORT_SHARE = 0.6
/** Cell size of the packing grid. */
export const GRID_STEP = 20
export const MAX_QTY = 200
export const MAX_VESSELS = 4

export function vesselVolume(v: Vessel): number {
  if (v.shape === 'barrel') {
    const r = v.innerDiameter / 2
    return Math.PI * r * r * v.innerHeight
  }
  return v.w * v.d * v.h
}
