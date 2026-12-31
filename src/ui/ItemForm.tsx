import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { MAX_QTY } from '../packing/types'
import type { RigidItem, SoftItem } from '../packing/types'
import { newId } from '../read/lines'
import { fromMm, toGrams, toMm } from '../units'
import type { UnitSystem } from '../units'

type Item = RigidItem | SoftItem
type Props = { units: UnitSystem; initial?: Item; onSubmit(item: Item): void; onCancel?(): void }

const isSoft = (item: Item): item is SoftItem => 'volume' in item
const shown = (n: number) => (n ? String(n) : '')

/** The three sides shown for an item; a soft bundle is shown as a cube of its volume. */
function sidesOf(item: Item | undefined, units: UnitSystem): [string, string, string] {
  if (!item) return ['', '', '']
  if (isSoft(item)) {
    const side = shown(fromMm(Math.cbrt(item.volume), units))
    return [side, side, side]
  }
  return [shown(fromMm(item.w, units)), shown(fromMm(item.d, units)), shown(fromMm(item.h, units))]
}

export function ItemForm({ units, initial, onSubmit, onCancel }: Props) {
  const id = useId()
  const lengthUnit = units === 'imperial' ? 'in' : 'cm'
  const weightUnit = units === 'imperial' ? 'lb' : 'kg'
  const startSides = sidesOf(initial, units)
  const startWeight = initial?.weight ? String(Math.round((units === 'imperial' ? initial.weight / 453.59237 : initial.weight / 1000) * 10) / 10) : ''

  const [name, setName] = useState(initial?.name ?? '')
  const [sides, setSides] = useState(startSides)
  const [weight, setWeight] = useState(startWeight)
  const [qty, setQty] = useState(String(initial?.qty ?? 1))
  const [soft, setSoft] = useState(initial ? isSoft(initial) : false)
  const [upright, setUpright] = useState(initial && !isSoft(initial) ? !!initial.keepUpright : false)
  const [error, setError] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) return setError('Give it a name')

    const numbers = sides.map((s) => Number(s.trim() || NaN))
    if (!numbers.every((n) => Number.isFinite(n) && n > 0)) return setError('Enter a size above zero')

    const count = Number(qty.trim() || NaN)
    if (!Number.isInteger(count) || count < 1) return setError('Enter how many')
    if (count > MAX_QTY) return setError(`${MAX_QTY} is the most per line`)

    const weightNumber = weight.trim() === '' ? 0 : Number(weight)
    if (!Number.isFinite(weightNumber) || weightNumber < 0) return setError('Enter a weight, or leave it blank')

    // An untouched field keeps its exact stored value, so saving never drifts a size.
    const sizeEdited = sides.some((s, i) => s !== startSides[i]) || (initial ? isSoft(initial) !== soft : true)
    const mm = numbers.map((n) => toMm(n, lengthUnit))
    const grams = weight === startWeight && initial ? initial.weight : toGrams(weightNumber, weightUnit)
    const base = {
      id: initial?.id ?? newId(),
      name: cleanName,
      weight: grams,
      qty: count,
      source: initial && !sizeEdited ? initial.source : ('yours' as const),
      // What the reader said about the item stays with it through an edit.
      ...(initial?.check ? { check: initial.check } : {}),
    }

    setError('')
    if (soft) {
      const volume = initial && isSoft(initial) && !sizeEdited ? initial.volume : mm[0] * mm[1] * mm[2]
      onSubmit({ ...base, volume, ...(initial && isSoft(initial) && initial.bag ? { bag: true } : {}) })
    } else {
      const [w, d, h] = initial && !isSoft(initial) && !sizeEdited ? [initial.w, initial.d, initial.h] : mm
      onSubmit({ ...base, w, d, h, ...(upright ? { keepUpright: true } : {}) })
    }
    if (!initial) {
      setName('')
      setSides(['', '', ''])
      setWeight('')
      setQty('1')
    }
  }

  const side = (label: string, index: number) => (
    <label className="field" htmlFor={`${id}-s${index}`}>
      <span>{label}</span>
      <input
        id={`${id}-s${index}`}
        inputMode="decimal"
        value={sides[index]}
        onChange={(e) => setSides(sides.map((s, i) => (i === index ? e.target.value : s)) as [string, string, string])}
      />
    </label>
  )

  return (
    <form className="item-form" onSubmit={submit} noValidate>
      <label className="field field-wide" htmlFor={`${id}-name`}>
        <span>What is it?</span>
        <input id={`${id}-name`} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
      </label>
      <fieldset className="sides">
        <legend>Size in {lengthUnit === 'in' ? 'inches' : 'centimetres'}</legend>
        {side('Long', 0)}
        {side('Wide', 1)}
        {side('Tall', 2)}
      </fieldset>
      <label className="field" htmlFor={`${id}-weight`}>
        <span>Weight in {weightUnit} (optional)</span>
        <input id={`${id}-weight`} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
      </label>
      <label className="field" htmlFor={`${id}-qty`}>
        <span>How many</span>
        <input id={`${id}-qty`} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} />
      </label>
      <label className="check">
        <input type="checkbox" checked={soft} onChange={(e) => setSoft(e.target.checked)} />
        <span>Soft, like clothes or towels (fills the gaps)</span>
      </label>
      {!soft && (
        <label className="check">
          <input type="checkbox" checked={upright} onChange={(e) => setUpright(e.target.checked)} />
          <span>Keep upright, like a bottle</span>
        </label>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="button button-solid">{initial ? 'Save' : 'Add item'}</button>
        {onCancel && <button type="button" className="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
