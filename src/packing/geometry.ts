import type { Placement, Vessel } from './types'

const EPS = 1e-6

/** True when two placed boxes share space. Touching faces do not count. */
export function boxesOverlap(a: Placement, b: Placement): boolean {
  return (
    a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS &&
    a.y < b.y + b.d - EPS && b.y < a.y + a.d - EPS &&
    a.z < b.z + b.h - EPS && b.z < a.z + a.h - EPS
  )
}

/** True when the whole placed box is inside the vessel's walls and under its rim. */
export function insideVessel(p: Placement, v: Vessel): boolean {
  if (p.z < -EPS) return false
  if (v.shape === 'barrel') {
    if (p.z + p.h > v.innerHeight + EPS) return false
    const r2 = (v.innerDiameter / 2) ** 2 + EPS
    const xs = [p.x, p.x + p.w]
    const ys = [p.y, p.y + p.d]
    return xs.every((x) => ys.every((y) => x * x + y * y <= r2))
  }
  return (
    p.x >= -EPS && p.y >= -EPS &&
    p.x + p.w <= v.w + EPS && p.y + p.d <= v.d + EPS && p.z + p.h <= v.h + EPS
  )
}

/** Share of a box's base that rests on the floor or on tops at exactly its height. */
export function supportShare(p: Placement, placed: Placement[]): number {
  if (p.z <= EPS) return 1
  let area = 0
  for (const q of placed) {
    if (q === p || Math.abs(q.z + q.h - p.z) > EPS) continue
    const ox = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x)
    const oy = Math.min(p.y + p.d, q.y + q.d) - Math.max(p.y, q.y)
    if (ox > 0 && oy > 0) area += ox * oy
  }
  return area / (p.w * p.d)
}
