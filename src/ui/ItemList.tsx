import { checkTier } from '../checks'
import { useState } from 'react'
import type { RigidItem, SoftItem, Source } from '../packing/types'
import { formatVolume, fromMm } from '../units'
import type { UnitSystem } from '../units'
import { ItemForm } from './ItemForm'

type Item = RigidItem | SoftItem
type Props = {
  rigid: RigidItem[]
  soft: SoftItem[]
  units: UnitSystem
  colourOf(itemId: string): string
  inkOf(itemId: string): string
  /** The letter this line shares with its boxes in the 3D view. */
  letterOf(itemId: string): string
  /** Leave out to show the list with nothing to edit. */
  onChange?(next: { rigid: RigidItem[]; soft: SoftItem[] }): void
}

const CHECK_WORDS = { firm: 'may be refused', ask: 'ask your shipper' }
const SOURCE_WORDS: Record<Source, string> = { order: 'from your order', guess: 'guess', yours: 'yours' }
// On a list someone else shared, "your" would mean the wrong person.
const SHARED_WORDS: Record<Source, string> = { order: 'from an order', guess: 'guess', yours: 'measured' }
const isSoft = (item: Item): item is SoftItem => 'volume' in item

function sizeOf(item: Item, units: UnitSystem): string {
  if (isSoft(item)) return `Fills the gaps, about ${formatVolume(item.volume, units)} each`
  const unit = units === 'imperial' ? 'in' : 'cm'
  return `${[item.w, item.d, item.h].map((n) => fromMm(n, units)).join(' × ')} ${unit}${item.keepUpright ? ', kept upright' : ''}`
}

/** The packing list. Each line says where its size came from; guesses look different from facts. */
export function ItemList({ rigid, soft, units, colourOf, inkOf, letterOf, onChange }: Props) {
  const [editing, setEditing] = useState<string | null>(null)
  const items: Item[] = [...rigid, ...soft]

  // The form goes when an edit ends, so the keyboard returns to the button that opened it.
  function finish(id: string) {
    setEditing(null)
    document.getElementById(`edit-${id}`)?.focus()
  }

  function replace(next: Item) {
    const rest = items.filter((item) => item.id !== next.id)
    const merged = items.map((item) => (item.id === next.id ? next : item))
    const all = merged.some((item) => item.id === next.id) ? merged : [...rest, next]
    onChange?.({ rigid: all.filter((i): i is RigidItem => !isSoft(i)), soft: all.filter(isSoft) })
    finish(next.id)
  }

  function remove(id: string) {
    onChange?.({ rigid: rigid.filter((i) => i.id !== id), soft: soft.filter((i) => i.id !== id) })
  }

  if (items.length === 0) return <p className="empty">Nothing on the list yet. Add a screenshot, say what you're sending, or type an item in.</p>

  return (
    <ul className="manifest">
      {items.map((item) => (
        <li key={item.id} className="line">
          {isSoft(item) ? (
            <span className="badge badge-soft" aria-hidden="true" />
          ) : (
            <span className="badge" style={{ background: colourOf(item.id), color: inkOf(item.id) }}>
              <span className="visually-hidden">Box </span>{letterOf(item.id)}
            </span>
          )}
          <div className="line-main">
            <p className="line-name"><span className="line-qty">{item.qty} × </span><span>{item.name}</span></p>
            {checkTier(item) && <p className="line-check">{CHECK_WORDS[checkTier(item)!]}</p>}
            <p className="line-size">
              {sizeOf(item, units)}
              {item.weight > 0 && `, ${units === 'imperial' ? `${Math.round((item.weight / 453.59237) * 10) / 10} lb` : `${Math.round(item.weight / 100) / 10} kg`} each`}
            </p>
          </div>
          <div className="line-actions">
            <span className={`tag tag-${item.source}`}>{(onChange ? SOURCE_WORDS : SHARED_WORDS)[item.source]}</span>
            {onChange && (
              <>
              <button type="button" id={`edit-${item.id}`} className="button button-quiet" onClick={() => setEditing(editing === item.id ? null : item.id)} aria-expanded={editing === item.id}>
                Edit<span className="visually-hidden"> {item.name}</span>
              </button>
              <button type="button" id={`remove-${item.id}`} className="button button-quiet button-danger" onClick={() => remove(item.id)}>
                Remove<span className="visually-hidden"> {item.name}</span>
              </button>
              </>
            )}
          </div>
          {editing === item.id && <ItemForm units={units} initial={item} onSubmit={replace} onCancel={() => finish(item.id)} />}
        </li>
      ))}
    </ul>
  )
}
