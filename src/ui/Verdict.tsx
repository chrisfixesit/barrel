import type { LoadResult } from '../packing/load'
import type { Vessel } from '../packing/types'
import { formatWeight } from '../units'
import type { UnitSystem } from '../units'
import { answerText } from './words'

type Props = { verdict: LoadResult['verdict']; vessel: Vessel; packed: LoadResult['perVessel'][number]; units: UnitSystem; empty?: boolean }

/**
 * The answer to the masthead's question, straight under it. The bar is
 * longer the fuller the barrel is; the words carry the meaning.
 */
export function Verdict({ verdict, vessel, packed, units, empty = false }: Props) {
  const percent = Math.round(packed.fillRatio * 100)
  return (
    // Only this is read out when the list changes, not every note further down.
    <div className="verdict" aria-live="polite" aria-atomic="true">
      <p className={`answer answer-${verdict}`}>{answerText(verdict, empty)}</p>
      <div className="gauge">
        <div className="gauge-bar" role="img" aria-label={`${vessel.name} is ${percent}% full`}>
          <span className={`fill-${verdict}`} style={{ width: `${Math.min(100, percent)}%` }} />
        </div>
        <p className="gauge-words">
          {empty ? 'Add something and see how much room it takes' : `${percent}% full, about ${formatWeight(packed.weight, units)}`}
          {!empty && vessel.maxWeight ? ` of a ${formatWeight(vessel.maxWeight, units)} limit` : ''}
        </p>
      </div>
    </div>
  )
}
