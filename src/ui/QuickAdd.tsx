import { useEffect, useState } from 'react'
import { PRESETS } from '../catalogue/items'
import type { Preset } from '../catalogue/items'

/** How many are on that line now, and whether it was already full so nothing was added. */
export type Picked = { qty: number; full: boolean }
type Props = {
  onPick(preset: Preset): Picked
  /** How many of a common item are on the list now, so its button can show the count. */
  countOf?(preset: Preset): number
}

function pickedText(name: string, { qty, full }: Picked): string {
  if (full) return `${name} is already at ${qty}, the most per line. Nothing was added.`
  // The count makes each pick of the same item read differently, so a screen reader says it again.
  return `Added ${name}.${qty > 1 ? ` ${qty} on your list.` : ''}`
}

const SHOWN_MS = 4000

/** Scroll a choice clear of the note, by the room the styles keep for it. Only for the keyboard: a finger is already where it wants to be. */
function keepClear(choice: Element | null) {
  if (choice?.matches('.button-chip:focus-visible')) choice.scrollIntoView?.({ block: 'nearest' })
}

/** Common things with researched sizes, one tap each. Folded away until asked for. */
export function QuickAdd({ onPick, countOf }: Props) {
  const [open, setOpen] = useState(false)
  const [said, setSaid] = useState('')
  // Counts the picks. While it is above nothing the note is on screen; each pick starts its few seconds again.
  const [fresh, setFresh] = useState(0)
  useEffect(() => {
    if (!fresh) return
    // The count just added makes its button wider, which can push the one in focus down under the note.
    keepClear(document.activeElement)
    const done = setTimeout(() => setFresh(0), SHOWN_MS)
    return () => clearTimeout(done)
  }, [fresh])

  return (
    <div className="by-hand">
      <button type="button" className="button button-link" aria-expanded={open} onClick={() => { setOpen(!open); setSaid(''); setFresh(0) }}>
        {open ? 'Close common items' : 'Pick from common items'}
      </button>
      {!open && <p className="hint">Rice, oil, tins, a boxed TV and more, with typical sizes.</p>}
      {open && <p className="hint">Tap one to add it. Sizes are typical: change one in your list if yours differs.</p>}
      {open && (
        <ul className="quick">
          {PRESETS.map((preset) => {
            const have = countOf?.(preset) ?? 0
            return (
              <li key={preset.id}>
                <button type="button" className={have > 0 ? 'button button-chip chip-have' : 'button button-chip'} aria-label={have > 0 ? `Add ${preset.name}, ${have} on your list` : `Add ${preset.name}`} onFocus={(e) => keepClear(e.currentTarget)} onClick={() => { setSaid(pickedText(preset.name, onPick(preset))); setFresh((n) => n + 1) }}>
                  {preset.name}
                  {/* A new element for each count, so the pop plays again on every tap. */}
                  {have > 0 && <span key={have} className="chip-count">×{have}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {/* At the foot of the screen while the choices are in view, so a tap far up the list is answered where it can be seen.
          It leaves after a few seconds so it never sits over a choice; the count on the button stays, and so do the words for a screen reader. */}
      <div className="picked-spot">
        <p className={said && fresh ? 'picked picked-shown' : 'picked'} role="status">{said}</p>
      </div>
    </div>
  )
}
