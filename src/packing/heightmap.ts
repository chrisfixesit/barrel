import { BAG_DEPTH, BAG_SLOT, BAG_SPAN, GRID_STEP, SUPPORT_SHARE } from './types'
import type { LeftOut, Placement, RigidItem, Vessel } from './types'

const EPS = 1e-6

/**
 * The packing grid: each cell holds the current top height at that spot.
 * A footprint always covers whole cells, so the grid errs toward
 * "does not fit" and never the other way.
 */
type Grid = {
  nx: number
  ny: number
  /** Position of cell (0, 0)'s low corner in vessel coordinates. */
  ox: number
  oy: number
  /** Vessel centre, used to prefer spots near the wall. */
  cx: number
  cy: number
  maxHeight: number
  allowed: Uint8Array
  height: Float64Array
}

type Orientation = { w: number; d: number; h: number }
type Spot = Orientation & { i: number; j: number; z: number }

function createGrid(v: Vessel): Grid {
  if (v.shape === 'barrel') {
    const n = Math.floor(v.innerDiameter / GRID_STEP)
    const origin = -(n * GRID_STEP) / 2
    const r2 = (v.innerDiameter / 2) ** 2
    const allowed = new Uint8Array(n * n)
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        // A cell is usable only if all four of its corners are inside the wall.
        const x = Math.max(Math.abs(origin + i * GRID_STEP), Math.abs(origin + (i + 1) * GRID_STEP))
        const y = Math.max(Math.abs(origin + j * GRID_STEP), Math.abs(origin + (j + 1) * GRID_STEP))
        allowed[j * n + i] = x * x + y * y <= r2 ? 1 : 0
      }
    }
    return { nx: n, ny: n, ox: origin, oy: origin, cx: 0, cy: 0, maxHeight: v.innerHeight, allowed, height: new Float64Array(n * n) }
  }
  const nx = Math.floor(v.w / GRID_STEP)
  const ny = Math.floor(v.d / GRID_STEP)
  return { nx, ny, ox: 0, oy: 0, cx: v.w / 2, cy: v.d / 2, maxHeight: v.h, allowed: new Uint8Array(nx * ny).fill(1), height: new Float64Array(nx * ny) }
}

/** Every way up the item may go: each side as the height, both turns. */
function orientations(item: RigidItem): Orientation[] {
  const { w, d, h } = item
  const all: Orientation[] = item.keepUpright
    ? [{ w, d, h }, { w: d, d: w, h }]
    : [
        { w, d, h }, { w: d, d: w, h },
        { w, d: h, h: d }, { w: h, d: w, h: d },
        { w: d, d: h, h: w }, { w: h, d, h: w },
      ]
  const seen = new Set<string>()
  return all.filter((o) => {
    const key = `${o.w}x${o.d}x${o.h}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * The best valid spot for one unit, or null. Lowest resting height wins;
 * ties go to the shortest placed height, then farthest from the centre,
 * then smallest x, then smallest y.
 */
function findSpot(grid: Grid, options: Orientation[], stand = false): Spot | null {
  let best: Spot | null = null
  let bestDist = 0
  for (const o of options) {
    if (o.h > grid.maxHeight + EPS) continue
    const cw = Math.ceil(o.w / GRID_STEP - EPS)
    const cd = Math.ceil(o.d / GRID_STEP - EPS)
    for (let j = 0; j + cd <= grid.ny; j++) {
      for (let i = 0; i + cw <= grid.nx; i++) {
        let top = 0
        let atTop = 0
        let ok = true
        for (let dj = 0; dj < cd && ok; dj++) {
          const row = (j + dj) * grid.nx
          for (let di = 0; di < cw; di++) {
            const cell = row + i + di
            if (!grid.allowed[cell]) { ok = false; break }
            const hgt = grid.height[cell]
            if (hgt > top + EPS) { top = hgt; atTop = 1 }
            else if (Math.abs(hgt - top) <= EPS) atTop++
          }
        }
        if (!ok) continue
        if (top + o.h > grid.maxHeight + EPS) continue
        if (top > EPS && atTop / (cw * cd) < SUPPORT_SHARE) continue
        if (best && top > best.z + EPS) continue
        const x = grid.ox + i * GRID_STEP + o.w / 2 - grid.cx
        const y = grid.oy + j * GRID_STEP + o.d / 2 - grid.cy
        const dist = x * x + y * y
        const better =
          !best ||
          top < best.z - EPS ||
          (stand ? o.h > best.h + EPS : o.h < best.h - EPS) ||
          (Math.abs(o.h - best.h) <= EPS && dist > bestDist + EPS)
        if (better) { best = { ...o, i, j, z: top }; bestDist = dist }
      }
    }
  }
  return best
}

/**
 * A spot in the exact middle of a barrel, checked against the wall itself
 * and not the grid: the footprint's corners must lie inside the circle.
 * Lowest resting height wins, then the shortest placed height.
 */
function centreSpot(grid: Grid, diameter: number, options: Orientation[]): (Orientation & { z: number; cells: number[] }) | null {
  let best: (Orientation & { z: number; cells: number[] }) | null = null
  for (const o of options) {
    if (o.h > grid.maxHeight + EPS || Math.hypot(o.w, o.d) > diameter + EPS) continue
    const i0 = Math.max(0, Math.floor((-o.w / 2 - grid.ox) / GRID_STEP + EPS))
    const i1 = Math.min(grid.nx, Math.ceil((o.w / 2 - grid.ox) / GRID_STEP - EPS))
    const j0 = Math.max(0, Math.floor((-o.d / 2 - grid.oy) / GRID_STEP + EPS))
    const j1 = Math.min(grid.ny, Math.ceil((o.d / 2 - grid.oy) / GRID_STEP - EPS))
    const cells: number[] = []
    let top = 0
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { cells.push(j * grid.nx + i); top = Math.max(top, grid.height[j * grid.nx + i]) }
    if (top + o.h > grid.maxHeight + EPS) continue
    const atTop = cells.filter((cell) => Math.abs(grid.height[cell] - top) <= EPS).length
    if (top > EPS && atTop / cells.length < SUPPORT_SHARE) continue
    if (!best || top < best.z - EPS || (Math.abs(top - best.z) <= EPS && o.h < best.h - EPS)) best = { ...o, z: top, cells }
  }
  return best
}

function raise(grid: Grid, s: Spot): void {
  const cw = Math.ceil(s.w / GRID_STEP - EPS)
  const cd = Math.ceil(s.d / GRID_STEP - EPS)
  for (let dj = 0; dj < cd; dj++)
    for (let di = 0; di < cw; di++) grid.height[(s.j + dj) * grid.nx + s.i + di] = s.z + s.h
}

type Packed = { placed: Placement[]; leftOut: LeftOut[] }
type Line = { item: RigidItem; index: number }

const volumeOf = (item: RigidItem) => item.w * item.d * item.h
const longest = (item: RigidItem) => Math.max(item.w, item.d, item.h)

/** Largest first: the order that suits most lists. */
const bySize = (a: Line, b: Line) => volumeOf(b.item) - volumeOf(a.item) || longest(b.item) - longest(a.item) || a.index - b.index
/** Longest first, so tall things claim floor before flat things spread over it. */
const byLength = (a: Line, b: Line) => longest(b.item) - longest(a.item) || volumeOf(b.item) - volumeOf(a.item) || a.index - b.index

/**
 * Ways of packing worth trying. `stand` puts each thing on its smallest face
 * when two spots are equally low, which keeps flat things from covering the floor.
 */
const WAYS: { order: (a: Line, b: Line) => number; stand: boolean }[] = [
  { order: bySize, stand: false },
  { order: byLength, stand: false },
  { order: bySize, stand: true },
  { order: byLength, stand: true },
]

/** Above this many units a second try costs more time than it is worth. */
const MAX_UNITS_TO_RETRY = 600

/**
 * Place rigid items one unit at a time. Packs largest first; if anything is
 * left out for want of room, tries the other ways and keeps whichever leaves
 * the fewest units out, then whichever packs the most. The first way wins ties.
 */
export function placeRigid(vessel: Vessel, rigid: RigidItem[], { tries = WAYS.length } = {}): Packed {
  const units = rigid.reduce((sum, item) => sum + item.qty, 0)
  const packedVolume = (p: Packed) => p.placed.reduce((sum, at) => sum + at.w * at.d * at.h, 0)
  let best = placeOnce(vessel, rigid, WAYS[0])
  if (units > MAX_UNITS_TO_RETRY) return best
  for (const way of WAYS.slice(1, tries)) {
    if (!best.leftOut.some((left) => left.reason === 'no-space')) break
    const next = placeOnce(vessel, rigid, way)
    const fewer = next.leftOut.length < best.leftOut.length
    const fuller = next.leftOut.length === best.leftOut.length && packedVolume(next) > packedVolume(best) + EPS
    if (fewer || fuller) best = next
  }
  return best
}

function placeOnce(vessel: Vessel, rigid: RigidItem[], way: (typeof WAYS)[number]): Packed {
  const grid = createGrid(vessel)
  const empty = createGrid(vessel)
  const placed: Placement[] = []
  const leftOut: LeftOut[] = []

  const lines = rigid.map((item, index) => ({ item, index })).sort(way.order)

  for (const { item } of lines) {
    const options = orientations(item)
    if (!findSpot(empty, options)) {
      // The grid rounds outward, so it can refuse something that fits a barrel
      // only when it sits dead centre. Measure that case exactly.
      let unit = 0
      if (vessel.shape === 'barrel' && centreSpot(empty, vessel.innerDiameter, options)) {
        for (; unit < item.qty; unit++) {
          const spot = centreSpot(grid, vessel.innerDiameter, options)
          if (!spot) break
          for (const cell of spot.cells) grid.height[cell] = spot.z + spot.h
          placed.push({ itemId: item.id, unit, x: -spot.w / 2, y: -spot.d / 2, z: spot.z, w: spot.w, d: spot.d, h: spot.h })
        }
        for (; unit < item.qty; unit++) leftOut.push({ itemId: item.id, unit, reason: 'no-space' })
        continue
      }
      for (; unit < item.qty; unit++) leftOut.push({ itemId: item.id, unit, reason: 'too-big' })
      continue
    }
    for (let unit = 0; unit < item.qty; unit++) {
      const spot = findSpot(grid, options, way.stand)
      if (!spot) {
        // The grid has not changed, so the rest of this line cannot fit either.
        for (let rest = unit; rest < item.qty; rest++) leftOut.push({ itemId: item.id, unit: rest, reason: 'no-space' })
        break
      }
      raise(grid, spot)
      placed.push({
        itemId: item.id,
        unit,
        x: grid.ox + spot.i * GRID_STEP,
        y: grid.oy + spot.j * GRID_STEP,
        z: spot.z,
        w: spot.w,
        d: spot.d,
        h: spot.h,
      })
    }
  }
  return { placed, leftOut }
}

/**
 * The space a bag could settle into once the rigid things are placed: free
 * height over every part of the floor that lies in an open slot at least
 * BAG_SLOT by BAG_SPAN and BAG_DEPTH deep. Crescents against the wall and slots
 * between boxes are not counted, however much they add up to.
 */
export function bagRoom(vessel: Vessel, placed: Placement[]): number {
  const grid = createGrid(vessel)
  for (const p of placed) {
    const i0 = Math.max(0, Math.floor((p.x - grid.ox) / GRID_STEP + EPS))
    const i1 = Math.min(grid.nx, Math.ceil((p.x + p.w - grid.ox) / GRID_STEP - EPS))
    const j0 = Math.max(0, Math.floor((p.y - grid.oy) / GRID_STEP + EPS))
    const j1 = Math.min(grid.ny, Math.ceil((p.y + p.d - grid.oy) / GRID_STEP - EPS))
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) grid.height[j * grid.nx + i] = Math.max(grid.height[j * grid.nx + i], p.z + p.h)
  }

  const free = new Float64Array(grid.nx * grid.ny)
  const slot = BAG_SLOT / GRID_STEP
  const span = BAG_SPAN / GRID_STEP
  // The slot may run either way across the floor.
  for (const [kw, kd] of [[slot, span], [span, slot]]) {
    for (let j = 0; j + kd <= grid.ny; j++) {
      for (let i = 0; i + kw <= grid.nx; i++) {
        let top = 0
        let open = true
        for (let dj = 0; dj < kd && open; dj++)
          for (let di = 0; di < kw; di++) {
            const cell = (j + dj) * grid.nx + i + di
            if (!grid.allowed[cell]) { open = false; break }
            top = Math.max(top, grid.height[cell])
          }
        const depth = grid.maxHeight - top
        if (!open || depth < BAG_DEPTH - EPS) continue
        for (let dj = 0; dj < kd; dj++)
          for (let di = 0; di < kw; di++) {
            const cell = (j + dj) * grid.nx + i + di
            free[cell] = Math.max(free[cell], depth)
          }
      }
    }
  }
  return free.reduce((sum, depth) => sum + depth, 0) * GRID_STEP * GRID_STEP
}
