import type { LoadResult } from '../packing/load'
import type { LoadDoc } from '../packing/types'
import type { Suggestion } from '../state/compute'
import { MAX_VESSELS } from '../packing/types'
import { checkLines } from '../checks'
import { closeFits } from '../packing/closeFit'
import { closeFitLines, heavyText, leftOutLines, suggestionText } from './words'

type Props = { doc: LoadDoc; result: LoadResult; suggestion: Suggestion; selected: number; onAddSuggested(): void }

/** What to know about the answer, in plain words: what is left out, what to measure, what to ask. */
export function Answer({ doc, result, suggestion, selected, onAddSuggested }: Props) {
  const vessel = doc.vessels[selected]
  const packed = result.perVessel[selected]
  const left = leftOutLines(doc.rigid, doc.soft, result.leftOut)
  const ask = checkLines(doc.rigid, doc.soft)
  const heavy = heavyText(vessel, packed.weight, doc.units)
  const close = closeFitLines(doc.rigid, closeFits(doc.vessels, doc.rigid, result))
  const full = doc.vessels.length >= MAX_VESSELS

  if (!(left.length || close.length || heavy || ask.firm.length || ask.ask.length || suggestion)) return null

  return (
    <section className="answer-block">
      {left.length > 0 && (
        <div className="left-out">
          <h2>Left out</h2>
          <ul>{left.map((line) => <li key={line}>{line}</li>)}</ul>
        </div>
      )}

      {close.length > 0 && (
        <div className="close-fit">
          <h2>Measure your barrel</h2>
          <ul>{close.map((line) => <li key={line}>{line}</li>)}</ul>
        </div>
      )}

      {heavy && (
        <div className="close-fit">
          <h2>Getting heavy</h2>
          <p>{heavy}</p>
        </div>
      )}
      {ask.firm.length > 0 && (
        <div className="close-fit">
          <h2>Likely to be refused</h2>
          <ul>{ask.firm.map((line) => <li key={line}>{line}</li>)}</ul>
        </div>
      )}
      {ask.ask.length > 0 && (
        <div className="close-fit">
          <h2>Check with your shipper</h2>
          <ul>{ask.ask.map((line) => <li key={line}>{line}</li>)}</ul>
        </div>
      )}

      {suggestion && (
        <div className="suggestion">
          <p>{suggestionText(suggestion)}</p>
          {full ? (
            <p className="hint">A list holds up to four barrels or boxes.</p>
          ) : (
            <button type="button" className="button button-solid" onClick={onAddSuggested}>Add it</button>
          )}
        </div>
      )}
    </section>
  )
}
