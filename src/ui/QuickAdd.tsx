import { useState } from 'react'
import { PRESETS } from '../catalogue/items'
import type { Preset } from '../catalogue/items'

type Props = { onPick(preset: Preset): void }

/** Common things with researched sizes, one tap each. Folded away until asked for. */
export function QuickAdd({ onPick }: Props) {
  const [open, setOpen] = useState(false)
  const [added, setAdded] = useState<string | null>(null)

  return (
    <div className="by-hand">
      <button type="button" className="button button-link" aria-expanded={open} onClick={() => { setOpen(!open); setAdded(null) }}>
        {open ? 'Close common items' : 'Pick from common items'}
      </button>
      {!open && <p className="hint">Rice, oil, tins, a boxed TV and more, with typical sizes.</p>}
      {open && (
        <ul className="quick">
          {PRESETS.map((preset) => (
            <li key={preset.id}>
              <button type="button" className="button button-chip" aria-label={`Add ${preset.name}`} onClick={() => { onPick(preset); setAdded(preset.name) }}>
                {preset.name}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="hint" role="status">{added ? `Added ${added}. Typical size: change it in the list if yours differs.` : ''}</p>
    </div>
  )
}
