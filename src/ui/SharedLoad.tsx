import { useMemo, useState } from 'react'
import type { ComponentType } from 'react'
import { VESSELS } from '../catalogue/vessels'
import type { LoadDoc, Placement, Vessel } from '../packing/types'
import { fromShareHash } from '../share/link'
import { computeLoad } from '../state/compute'
import { formatWeight } from '../units'
import { colourFor, inkFor, letterFor } from './colours'
import { ItemList } from './ItemList'
import { checkLines } from '../checks'
import { closeFits } from '../packing/closeFit'
import { answerText, closeFitLines, heavyText, leftOutLines, sizeText, totalsText } from './words'

type ViewProps = { vessel: Vessel; placed: Placement[]; colourOf: (itemId: string) => string; letterOf?: (itemId: string) => string; inkOf?: (itemId: string) => string }
type Props = { hash: string; onCopy(doc: LoadDoc): void; View: ComponentType<ViewProps> }

/** A packed barrel or box someone sent you: look, but nothing to edit until you copy it. */
export function SharedLoad({ hash, onCopy, View }: Props) {
  const doc = useMemo(() => fromShareHash(hash), [hash])
  const computed = useMemo(() => (doc ? computeLoad(doc, VESSELS) : null), [doc])
  const [selected, setSelected] = useState(0)

  if (!doc || !computed) {
    return (
      <main className="layout layout-single">
        <section className="stage">
          <h2 className="answer">We couldn't find that barrel</h2>
          <p>The link may have been cut short when it was sent. Ask for it again, or start your own.</p>
          <p><a className="button button-solid" href="/">Pack your own</a></p>
        </section>
      </main>
    )
  }

  const { result } = computed
  const vessel = doc.vessels[selected]
  const packed = result.perVessel[selected]
  const percent = Math.round(packed.fillRatio * 100)
  const left = leftOutLines(doc.rigid, doc.soft, result.leftOut)
  const ask = checkLines(doc.rigid, doc.soft)
  const heavy = heavyText(vessel, packed.weight, doc.units, false)
  const close = closeFitLines(doc.rigid, closeFits(doc.vessels, doc.rigid, result))
  const index = (itemId: string) => doc.rigid.findIndex((item) => item.id === itemId)

  return (
    <main className="layout">
      <section className="stage" aria-label="Packed result">
        <p className="hint">Someone shared what they're packing with you.</p>
        {doc.vessels.length > 1 && (
          <div className="tabs" role="group" aria-label="Barrels and boxes in this list">
            {doc.vessels.map((v, i) => (
              <button key={v.id} type="button" aria-pressed={i === selected} onClick={() => setSelected(i)}>
                {i + 1}. {v.name}
              </button>
            ))}
          </div>
        )}
        <p><strong>{vessel.name}</strong>, {sizeText(vessel, doc.units)} inside</p>
        <View vessel={vessel} placed={packed.placed} colourOf={(id) => colourFor(index(id))} letterOf={(id) => letterFor(index(id))} inkOf={(id) => inkFor(index(id))} />
        <div className="answer-block">
          <p className={`answer answer-${result.verdict}`}>{answerText(result.verdict)}</p>
          <div className="gauge">
            <div className="gauge-bar" role="img" aria-label={`${vessel.name} is ${percent}% full`}>
              <span style={{ width: `${Math.min(100, percent)}%` }} />
            </div>
            <p className="gauge-words">{percent}% full, about {formatWeight(packed.weight, doc.units)}</p>
          </div>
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
        </div>
      </section>

      <section className="list" aria-label="What is being sent">
        <h2>What's being sent</h2>
        <p>{totalsText(doc.rigid, doc.soft, doc.units)}</p>
        <ItemList rigid={doc.rigid} soft={doc.soft} units={doc.units} colourOf={(id) => colourFor(index(id))} inkOf={(id) => inkFor(index(id))} letterOf={(id) => letterFor(index(id))} />
        <button type="button" className="button button-solid button-big" onClick={() => onCopy(doc)}>Make my own copy</button>
        <p className="hint">Your copy is kept on this phone. Changing it doesn't change theirs.</p>
      </section>
    </main>
  )
}
