import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useLoad } from '../state/useLoad'
import { newId, toLines } from '../read/lines'
import { withPreset } from '../catalogue/add'
import type { Preset } from '../catalogue/items'
import type { LoadDoc, RigidItem, SoftItem } from '../packing/types'
import { Answer } from './Answer'
import { ItemForm } from './ItemForm'
import { ItemList } from './ItemList'
import { colourFor, inkFor, letterFor } from './colours'
import { QuickAdd } from './QuickAdd'
import type { Picked } from './QuickAdd'
import { ReadButtons } from './ReadButtons'
import { ShareBar } from './ShareBar'
import { UndoBar } from './UndoBar'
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
  const letterOf = (itemId: string) => letterFor(doc.rigid.findIndex((item) => item.id === itemId))
  // What the list was before the last Remove or Clear, so one tap puts it back.
  const [undo, setUndo] = useState<{ rigid: RigidItem[]; soft: SoftItem[]; words: string; pressed: string } | null>(null)
  // Undo removes its own button, so the keyboard goes back to the control that was pressed before it.
  const focusNext = useRef<string | null>(null)
  useEffect(() => {
    if (!focusNext.current) return
    document.getElementById(focusNext.current)?.focus()
    focusNext.current = null
  }, [undo])
  const update = (patch: Partial<LoadDoc>) => {
    // Any other change to the list makes the old copy stale: putting it back would lose the new work.
    if ('rigid' in patch || 'soft' in patch) setUndo(null)
    setDoc({ ...doc, ...patch })
  }
  const takeAway = (next: { rigid: RigidItem[]; soft: SoftItem[] }, words: string, pressed: string) => {
    setUndo({ rigid: doc.rigid, soft: doc.soft, words, pressed })
    setDoc({ ...doc, ...next })
  }
  const changeList = (next: { rigid: RigidItem[]; soft: SoftItem[] }) => {
    const kept = new Set([...next.rigid, ...next.soft].map((item) => item.id))
    const gone = [...doc.rigid, ...doc.soft].find((item) => !kept.has(item.id))
    if (gone) takeAway(next, `Removed ${gone.name}.`, `remove-${gone.id}`)
    else update(next)
  }
  const pick = (preset: Preset): Picked => {
    const before = [...doc.rigid, ...doc.soft]
    const next = withPreset(doc.rigid, doc.soft, preset, newId())
    // The picked line is the only one that comes back as a new object.
    const line = [...next.rigid, ...next.soft].find((item) => !before.includes(item))!
    const full = before.some((item) => item.id === line.id && item.qty === line.qty)
    if (!full) update(next)
    return { qty: line.qty, full }
  }

  return (
    <>
      <main className="layout">
        <section className="stage" aria-label="Packed result">
          <div className="units" role="group" aria-label="Units">
            <button type="button" aria-pressed={doc.units === 'imperial'} onClick={() => update({ units: 'imperial' })}>in, lb</button>
            <button type="button" aria-pressed={doc.units === 'metric'} onClick={() => update({ units: 'metric' })}>cm, kg</button>
          </div>
          {doc.vessels.length > 1 && (
            <div className="tabs" role="group" aria-label="Barrels and boxes in this list">
              {doc.vessels.map((v, i) => (
                <button key={v.id} type="button" aria-pressed={i === index} onClick={() => setSelected(i)}>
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
                <PackView vessel={vessel} placed={result.perVessel[index].placed} colourOf={colourOf} letterOf={letterOf} inkOf={inkOf} />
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
          <QuickAdd onPick={pick} />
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
          <ItemList rigid={doc.rigid} soft={doc.soft} units={doc.units} colourOf={colourOf} inkOf={inkOf} letterOf={letterOf} onChange={changeList} />
          {doc.rigid.length + doc.soft.length > 0 && <ShareBar doc={doc} />}
          {doc.rigid.length + doc.soft.length > 0 && (
            <button type="button" id="clear-list" className="button button-quiet button-danger" onClick={() => takeAway({ rigid: [], soft: [] }, 'List cleared.', 'clear-list')}>
              Clear the list and start my own
            </button>
          )}
          <UndoBar
            removal={undo}
            onUndo={() => {
              if (!undo) return
              focusNext.current = undo.pressed
              setDoc({ ...doc, rigid: undo.rigid, soft: undo.soft })
              setUndo(null)
            }}
          />
          <p className="hint">Your list is kept on this phone, so you can come back and add to it. No account needed.</p>
        </section>
      </main>

    </>
  )
}
