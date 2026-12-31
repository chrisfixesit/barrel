import { Suspense, lazy, useState } from 'react'
import { useLoad } from '../state/useLoad'
import { newId, toLines } from '../read/lines'
import { withPreset } from '../catalogue/add'
import type { LoadDoc } from '../packing/types'
import { Answer } from './Answer'
import { ItemForm } from './ItemForm'
import { ItemList } from './ItemList'
import { colourFor, inkFor } from './colours'
import { QuickAdd } from './QuickAdd'
import { ReadButtons } from './ReadButtons'
import { ShareBar } from './ShareBar'
import { VesselPicker } from './VesselPicker'
import { totalsText } from './words'

const PackView = lazy(() => import('./PackView'))

export function Home() {
  const { doc, result, suggestion, busy, setDoc, addSuggested } = useLoad()
  const [selected, setSelected] = useState(0)
  const [typing, setTyping] = useState(false)
  const index = Math.min(selected, doc.vessels.length - 1)
  const vessel = doc.vessels[index]
  const colourOf = (itemId: string) => colourFor(doc.rigid.findIndex((item) => item.id === itemId))
  const inkOf = (itemId: string) => inkFor(doc.rigid.findIndex((item) => item.id === itemId))
  const update = (patch: Partial<LoadDoc>) => setDoc({ ...doc, ...patch })

  return (
    <>
      <main className="layout">
        <section className="stage" aria-label="Packed result">
          <div className="units" role="group" aria-label="Units">
            <button type="button" aria-pressed={doc.units === 'imperial'} onClick={() => update({ units: 'imperial' })}>in, lb</button>
            <button type="button" aria-pressed={doc.units === 'metric'} onClick={() => update({ units: 'metric' })}>cm, kg</button>
          </div>
          {doc.vessels.length > 1 && (
            <div className="tabs" role="tablist" aria-label="Barrels and boxes in this list">
              {doc.vessels.map((v, i) => (
                <button key={v.id} type="button" role="tab" aria-selected={i === index} onClick={() => setSelected(i)}>
                  {i + 1}. {v.name}
                </button>
              ))}
            </div>
          )}
          <VesselPicker
            vessel={vessel}
            units={doc.units}
            onChange={(next) => update({ vessels: doc.vessels.map((v, i) => (i === index ? next : v)) })}
            onRemove={doc.vessels.length > 1 ? () => { update({ vessels: doc.vessels.filter((_, i) => i !== index) }); setSelected(0) } : undefined}
          />
          {result && result.perVessel[index] ? (
            <>
              <Suspense fallback={<div className="view view-loading">Drawing the barrel…</div>}>
                <PackView vessel={vessel} placed={result.perVessel[index].placed} colourOf={colourOf} />
              </Suspense>
              <Answer doc={doc} result={result} suggestion={suggestion} selected={index} onAddSuggested={addSuggested} />
            </>
          ) : (
            <div className="view view-loading">Packing…</div>
          )}
          {busy && result && <p className="hint" role="status">Repacking…</p>}
        </section>

        <section className="list" aria-label="What you are sending">
          <h2>What you're sending</h2>
          <ReadButtons
            onItems={(items) => {
              const lines = toLines(items)
              update({ rigid: [...doc.rigid, ...lines.rigid], soft: [...doc.soft, ...lines.soft] })
            }}
          />
          <QuickAdd onPick={(preset) => update(withPreset(doc.rigid, doc.soft, preset, newId()))} />
          <div className="by-hand">
            <button type="button" className="button button-link" aria-expanded={typing} onClick={() => setTyping(!typing)}>
              {typing ? 'Close' : 'Add one item with its exact size'}
            </button>
            {!typing && <p className="hint">For something you've measured yourself.</p>}
          </div>
          {typing && (
            <ItemForm
              units={doc.units}
              onSubmit={(item) => ('volume' in item ? update({ soft: [...doc.soft, item] }) : update({ rigid: [...doc.rigid, item] }))}
            />
          )}
          <p className="print-only">Packing list for {doc.vessels.map((v) => v.name).join(', ')}. {totalsText(doc.rigid, doc.soft, doc.units)}.</p>
          <ItemList rigid={doc.rigid} soft={doc.soft} units={doc.units} colourOf={colourOf} inkOf={inkOf} onChange={update} />
          {doc.rigid.length + doc.soft.length > 0 && <ShareBar doc={doc} />}
          {doc.rigid.length + doc.soft.length > 0 && (
            <button type="button" className="button button-quiet" onClick={() => update({ rigid: [], soft: [] })}>
              Clear the list and start my own
            </button>
          )}
          <p className="hint">Your list is kept on this phone, so you can come back and add to it. No account needed.</p>
        </section>
      </main>

    </>
  )
}
