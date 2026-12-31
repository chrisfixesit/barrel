import { useState } from 'react'
import { PRESETS } from '../catalogue/items'
import type { Preset } from '../catalogue/items'

/** How many are on that line now, and whether it was already full so nothing was added. */
export type Picked = { qty: number; full: boolean }
type Props = { onPick(preset: Preset): Picked }

function pickedText(name: string, { qty, full }: Picked): string {
  if (full) return `${name} is already at ${qty}, the most per line. Nothing was added.`
  // The count makes each pick of the same item read differently, so a screen reader says it again.
  const count = qty > 1 ? ` That makes ${qty}.` : ''
  return `Added ${name}.${count} Typical size: change it in the list if yours differs.`
}

/** Common things with researched sizes, one tap each. Folded away until asked for. */
export function QuickAdd({ onPick }: Props) {
  const [open, setOpen] = useState(false)
  const [said, setSaid] = useState('')

  return (
    <div className="by-hand">
      <button type="button" className="button button-link" aria-expanded={open} onClick={() => { setOpen(!open); setSaid('') }}>
        {open ? 'Close common items' : 'Pick from common items'}
      </button>
      {!open && <p className="hint">Rice, oil, tins, a boxed TV and more, with typical sizes.</p>}
      {open && (
        <ul className="quick">
          {PRESETS.map((preset) => (
            <li key={preset.id}>
              <button type="button" className="button button-chip" aria-label={`Add ${preset.name}`} onClick={() => { setSaid(pickedText(preset.name, onPick(preset))) }}>
                {preset.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="hint" role="status">{said}</p>
    </div>
  )
}
