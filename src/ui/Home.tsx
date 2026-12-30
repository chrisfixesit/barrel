import { Suspense, lazy, useState } from 'react'
import { useLoad } from '../state/useLoad'
import { toLines } from '../read/lines'
import type { LoadDoc } from '../packing/types'
import { Answer } from './Answer'
import { ItemForm } from './ItemForm'
import { ItemList } from './ItemList'
import { colourFor, inkFor } from './colours'
import { ReadButtons } from './ReadButtons'
import { VesselPicker } from './VesselPicker'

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
    <div className="page">
      <header className="masthead">
        <div className="plate">
          <h1>Barrel</h1>
          <p className="tagline">Will it all fit?</p>
        </div>
        <div className="units" role="group" aria-label="Units">
          <button type="button" aria-pressed={doc.units === 'imperial'} onClick={() => update({ units: 'imperial' })}>in, lb</button>
          <button type="button" aria-pressed={doc.units === 'metric'} onClick={() => update({ units: 'metric' })}>cm, kg</button>
        </div>
      </header>

      <main className="layout">
        <section className="stage" aria-label="Packed result">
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
          <button type="button" className="button" aria-expanded={typing} onClick={() => setTyping(!typing)}>
            {typing ? 'Close' : 'Type an item in by hand'}
          </button>
          {typing && (
            <ItemForm
              units={doc.units}
              onSubmit={(item) => ('volume' in item ? update({ soft: [...doc.soft, item] }) : update({ rigid: [...doc.rigid, item] }))}
            />
          )}
          <ItemList rigid={doc.rigid} soft={doc.soft} units={doc.units} colourOf={colourOf} inkOf={inkOf} onChange={update} />
          {doc.rigid.length + doc.soft.length > 0 && (
            <button type="button" className="button button-quiet" onClick={() => update({ rigid: [], soft: [] })}>
              Clear the list and start my own
            </button>
          )}
          <p className="hint">Your list is kept on this phone, so you can come back and add to it. No account needed.</p>
        </section>
      </main>

      <footer className="foot">
        <p>Sizes are typical and every one can be changed. Check your shipper's own limits before you seal it.</p>
      </footer>
    </div>
  )
}
