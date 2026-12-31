import { useId } from 'react'
import { VESSELS } from '../catalogue/vessels'
import type { Vessel } from '../packing/types'
import { fromMm, toGrams, toMm } from '../units'
import type { UnitSystem } from '../units'
import { sizeText } from './words'

type Props = {
  vessel: Vessel
  units: UnitSystem
  /** False until the person has said what they are packing into: the choice then stands out and asks. */
  chosen?: boolean
  onUnits(next: UnitSystem): void
  onChange(next: Vessel): void
  onRemove?(): void
}

const catalogueId = (v: Vessel) => VESSELS.find((c) => c.name === v.name)?.id ?? (v.shape === 'barrel' ? 'own-barrel' : 'own-box')

/** Choose what you are packing into: a listed size, or your own. Every size can be edited. */
export function VesselPicker({ vessel, units, chosen = true, onUnits, onChange, onRemove }: Props) {
  const id = useId()
  const lengthUnit = units === 'imperial' ? 'in' : 'cm'
  const weightUnit = units === 'imperial' ? 'lb' : 'kg'

  function choose(value: string) {
    if (value === 'own-barrel') return onChange({ id: vessel.id, name: 'My own barrel', shape: 'barrel', innerDiameter: 546, innerHeight: 876 })
    if (value === 'own-box') return onChange({ id: vessel.id, name: 'My own box', shape: 'box', w: 600, d: 400, h: 400 })
    const picked = VESSELS.find((v) => v.id === value)
    if (picked) onChange({ ...picked, id: vessel.id })
  }

  const side = (label: string, value: number, set: (mm: number) => Vessel) => (
    <label className="field" key={label}>
      <span>{label}</span>
      <input
        inputMode="decimal"
        defaultValue={fromMm(value, units)}
        key={`${vessel.id}-${label}-${value}-${units}`}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (Number.isFinite(n) && n > 0 && toMm(n, lengthUnit) <= 5000) onChange(set(toMm(n, lengthUnit)))
        }}
      />
    </label>
  )

  return (
    <div className={chosen ? 'vessel' : 'vessel vessel-choose'}>
      <label className="field field-wide" htmlFor={`${id}-size`}>
        <span>What are you packing into?</span>
        <select id={`${id}-size`} value={chosen ? catalogueId(vessel) : ''} aria-describedby={`${id}-inside`} onChange={(e) => choose(e.target.value)}>
          {!chosen && <option value="" disabled>Choose a barrel or box</option>}
          {VESSELS.map((v) => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
          <option value="own-barrel">My own barrel</option>
          <option value="own-box">My own box</option>
        </select>
      </label>
      <div className="vessel-inside">
        <p className="hint" id={`${id}-inside`}>
          {chosen ? `Inside it is ${sizeText(vessel, units)}.` : `Choose one to start. A 55 gallon barrel is shown until you do.`}
        </p>
        <div className="units" role="group" aria-label="Units">
          <button type="button" aria-pressed={units === 'imperial'} onClick={() => onUnits('imperial')}>in, lb</button>
          <button type="button" aria-pressed={units === 'metric'} onClick={() => onUnits('metric')}>cm, kg</button>
        </div>
      </div>
      <details className="vessel-edit">
        <summary>Change the size or set a weight limit</summary>
        <div className="sides">
          {vessel.shape === 'barrel'
            ? [
                side(`Across (${lengthUnit})`, vessel.innerDiameter, (mm) => ({ ...vessel, innerDiameter: mm })),
                side(`Tall (${lengthUnit})`, vessel.innerHeight, (mm) => ({ ...vessel, innerHeight: mm })),
              ]
            : [
                side(`Long (${lengthUnit})`, vessel.w, (mm) => ({ ...vessel, w: mm })),
                side(`Wide (${lengthUnit})`, vessel.d, (mm) => ({ ...vessel, d: mm })),
                side(`Tall (${lengthUnit})`, vessel.h, (mm) => ({ ...vessel, h: mm })),
              ]}
          <label className="field">
            <span>Weight limit ({weightUnit}), if your shipper has one</span>
            <input
              inputMode="decimal"
              defaultValue={vessel.maxWeight ? Math.round(vessel.maxWeight / (units === 'imperial' ? 453.59237 : 1000)) : ''}
              key={`${vessel.id}-limit-${units}`}
              onChange={(e) => {
                const n = Number(e.target.value)
                const { maxWeight: _dropped, ...rest } = vessel
                onChange(e.target.value.trim() && Number.isFinite(n) && n > 0 ? { ...rest, maxWeight: toGrams(n, weightUnit) } : rest)
              }}
            />
          </label>
        </div>
        {onRemove && <button type="button" className="button button-quiet button-danger" onClick={onRemove}>Remove this one</button>}
      </details>
    </div>
  )
}
