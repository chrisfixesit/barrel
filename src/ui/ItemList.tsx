import { checkTier } from '../checks'
import { useState } from 'react'
import { MAX_QTY } from '../packing/types'
import type { RigidItem, SoftItem, Source } from '../packing/types'
import { formatVolume, fromMm } from '../units'
import type { UnitSystem } from '../units'
import { ItemForm } from './ItemForm'
import { matches } from './search'
import type { Where } from './words'

type Item = RigidItem | SoftItem
type Props = {
  rigid: RigidItem[]
  soft: SoftItem[]
  units: UnitSystem
  colourOf(itemId: string): string
  inkOf(itemId: string): string
  /** The letter this line shares with its boxes in the 3D view. */
  letterOf(itemId: string): string
  /** Where each line ended up once packed. Leave out while there is no answer yet. */
  whereOf?(itemId: string): Where | undefined
  /** Show only the lines whose name holds these words. */
  query?: string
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
export function ItemList({ rigid, soft, units, colourOf, inkOf, letterOf, whereOf, query = '', onChange }: Props) {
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

  /** One more or one fewer of a line. Counting the last one down takes the line off the list. */
  function count(item: Item, by: 1 | -1) {
    if (item.qty + by < 1) return remove(item.id)
    // At the most a line holds, plus stays focusable and does nothing.
    if (item.qty + by > MAX_QTY) return
    const next = { ...item, qty: Math.min(MAX_QTY, item.qty + by) }
    onChange?.({ rigid: rigid.map((i) => (i.id === item.id ? (next as RigidItem) : i)), soft: soft.map((i) => (i.id === item.id ? (next as SoftItem) : i)) })
  }

  function remove(id: string) {
    onChange?.({ rigid: rigid.filter((i) => i.id !== id), soft: soft.filter((i) => i.id !== id) })
  }

  if (items.length === 0) return <p className="empty">Nothing on the list yet. Add a screenshot, say what you're sending, or type an item in.</p>

  return (
    <ul className="manifest">
      {items.filter((item) => matches(item.name, query)).map((item) => (
        <li key={item.id} className="line">
          {isSoft(item) ? (
            <span className="badge badge-soft" aria-hidden="true" />
          ) : (
            <span className="badge" style={{ background: colourOf(item.id), color: inkOf(item.id) }}>
              <span className="visually-hidden">Box </span>{letterOf(item.id)}
            </span>
          )}
          <div className="line-main">
            <p className="line-name"><span className={onChange ? 'line-qty print-only-inline' : 'line-qty'}>{item.qty} × </span><span>{item.name}</span></p>
            {whereOf?.(item.id) && <p className={whereOf(item.id)!.out ? 'line-where line-where-out' : 'line-where'}>{whereOf(item.id)!.text}</p>}
            {checkTier(item) && <p className="line-check">{CHECK_WORDS[checkTier(item)!]}</p>}
            <p className="line-size">
              {sizeOf(item, units)}
              {item.weight > 0 && `, ${units === 'imperial' ? `${Math.round((item.weight / 453.59237) * 10) / 10} lb` : `${Math.round(item.weight / 100) / 10} kg`} each`}
            </p>
            {onChange && <span className={`tag tag-${item.source}`}>{SOURCE_WORDS[item.source]}</span>}
          </div>
          <div className="line-actions">
            {!onChange && <span className={`tag tag-${item.source}`}>{SHARED_WORDS[item.source]}</span>}
            {onChange && (
              <>
              <div className="stepper" role="group" aria-label={`How many ${item.name}`}>
                <button type="button" onClick={() => count(item, -1)} aria-label={item.qty === 1 ? `Remove ${item.name}, the last one` : `One fewer ${item.name}`}>−</button>
                <span aria-live="polite"><span className="visually-hidden">{item.name}: </span>{item.qty}</span>
                <button type="button" onClick={() => count(item, 1)} aria-disabled={item.qty >= MAX_QTY} aria-label={`One more ${item.name}`}>+</button>
              </div>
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
