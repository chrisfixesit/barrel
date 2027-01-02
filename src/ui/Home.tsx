import { useWhere } from './useWhere'
import { useHeight } from './useHeight'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useLoad } from '../state/useLoad'
import { newId, toLines } from '../read/lines'
import { presetQty, withPreset } from '../catalogue/add'
import type { Preset } from '../catalogue/items'
import type { LoadDoc, RigidItem, SoftItem } from '../packing/types'
import { Answer } from './Answer'
import { ItemForm } from './ItemForm'
import { ItemList } from './ItemList'
import { ListSearch } from './ListSearch'
import { matches } from './search'
import { colourFor, inkFor, letterFor } from './colours'
import { PinnedAnswer } from './PinnedAnswer'
import { QuickAdd } from './QuickAdd'
import type { Picked } from './QuickAdd'
import { ReadButtons } from './ReadButtons'
import { ShareBar } from './ShareBar'
import { isExample } from '../state/example'
import { UndoBar } from './UndoBar'
import { Verdict } from './Verdict'
import { VesselPicker } from './VesselPicker'
import { answerText, totalsText } from './words'

const PackView = lazy(() => import('./PackView'))

/** Whether the element has scrolled off the top of the screen. */
function usePassed(shown: boolean) {
  const target = useRef<HTMLDivElement>(null)
  const [passed, setPassed] = useState(false)
  useEffect(() => {
    if (!shown || !target.current) return
    const watch = new IntersectionObserver(([entry]) => setPassed(!entry.isIntersecting && entry.boundingClientRect.top < 0))
    watch.observe(target.current)
    return () => watch.disconnect()
  }, [shown])
  return { target, passed }
}

export function Home() {
  const { doc, result, suggestion, busy, setDoc, addSuggested } = useLoad()
  const [selected, setSelected] = useState(0)
  const [typing, setTyping] = useState(false)
  const index = Math.min(selected, doc.vessels.length - 1)
  const vessel = doc.vessels[index]
  const packed = result?.perVessel[index]
  const whereOf = useWhere(doc, result, busy)
  const stage = useHeight<HTMLElement>()
  const { target: answer, passed } = usePassed(!!packed)
  const count = doc.rigid.length + doc.soft.length
  // What is being looked for on the list. The lines it finds are the boxes that stand out in the 3D view.
  const [query, setQuery] = useState('')
  // When a search is dropped the rest of the list comes back, and can push the line being worked on off the screen.
  useEffect(() => {
    const held = document.activeElement
    if (query === '' && held?.closest('.manifest')) held.scrollIntoView?.({ block: 'center' })
  }, [query])
  const found = new Set([...doc.rigid, ...doc.soft].filter((item) => matches(item.name, query)).map((item) => item.id))
  // Only what was packed as a box can stand out. Things that fill the gaps, or were left out, have no box.
  const boxed = new Set(query.trim() === '' ? [] : packed?.placed.filter((p) => found.has(p.itemId)).map((p) => p.itemId))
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
  /** Drop the search when it would hide what just changed, or when there is no list left to search. */
  const keepInSight = (next: { rigid: RigidItem[]; soft: SoftItem[] }) => {
    const before: (RigidItem | SoftItem)[] = [...doc.rigid, ...doc.soft]
    const after = [...next.rigid, ...next.soft]
    // A line that changed comes back as a new object.
    if (after.length === 0 || after.some((item) => !before.includes(item) && !matches(item.name, query))) setQuery('')
  }
  const update = (patch: Partial<LoadDoc>) => {
    // Any other change to the list makes the old copy stale: putting it back would lose the new work.
    if ('rigid' in patch || 'soft' in patch) {
      setUndo(null)
      keepInSight({ ...doc, ...patch })
    }
    setDoc({ ...doc, ...patch })
  }
  const takeAway = (next: { rigid: RigidItem[]; soft: SoftItem[] }, words: string, pressed: string) => {
    setUndo({ rigid: doc.rigid, soft: doc.soft, words, pressed })
    keepInSight(next)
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
      <main className="layout" tabIndex={-1}>
        <h1 className="visually-hidden">Pack your barrel or box</h1>
        <section ref={stage} className="stage" aria-label="Packed result">
          {doc.vessels.length > 1 && (
            <div className="tabs" role="group" aria-label="Barrels and boxes in this list">
              {doc.vessels.map((v, i) => (
                <button key={v.id} type="button" aria-pressed={i === index} onClick={() => setSelected(i)}>
                  {i + 1}. {v.name}
                </button>
              ))}
            </div>
          )}
          {packed && result && (
            <>
              <div ref={answer}>
                <Verdict verdict={result.verdict} vessel={vessel} packed={packed} units={doc.units} empty={count === 0} />
              </div>
              {passed && <PinnedAnswer verdict={result.verdict} words={answerText(result.verdict, count === 0)} percent={Math.round(packed.fillRatio * 100)} />}
            </>
          )}
          {packed && result ? (
            <Suspense fallback={<div className="view view-loading">Drawing it in 3D…</div>}>
              <PackView vessel={vessel} placed={packed.placed} colourOf={colourOf} letterOf={letterOf} inkOf={inkOf} lit={boxed.size > 0 ? (id) => boxed.has(id) : undefined} />
            </Suspense>
          ) : (
            <div className="view view-loading">Packing…</div>
          )}
          <VesselPicker
            vessel={vessel}
            units={doc.units}
            chosen={!doc.choosing}
            onUnits={(units) => update({ units })}
            onChange={(next) => update({ choosing: undefined, vessels: doc.vessels.map((v, i) => (i === index ? next : v)) })}
            onRemove={doc.vessels.length > 1 ? () => { update({ vessels: doc.vessels.filter((_, i) => i !== index) }); setSelected(0) } : undefined}
          />
          {packed && result && <Answer doc={doc} result={result} suggestion={suggestion} selected={index} onAddSuggested={addSuggested} />}
          {/* Always there, so its space is kept and the list below does not move when a pack starts or ends. */}
          {result && <p className="hint stage-status" role="status">{busy ? 'Repacking…' : ''}</p>}
        </section>

        <section className="list" aria-label="What you are sending">
          {isExample(doc) && (
            <div className="suggestion">
              <p>This is an example, so you can see how it works.</p>
              <button type="button" id="start-own" className="button button-solid" onClick={() => takeAway({ rigid: [], soft: [] }, 'Example cleared.', 'start-own')}>
                Start my own list
              </button>
            </div>
          )}
          <h2>Add what you're sending</h2>
          <ReadButtons
            onItems={(items) => {
              const lines = toLines(items)
              update({ rigid: [...doc.rigid, ...lines.rigid], soft: [...doc.soft, ...lines.soft] })
            }}
          />
          <div className="ways">
            <QuickAdd onPick={pick} countOf={(preset) => presetQty(doc.rigid, doc.soft, preset)} />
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
          </div>
          <div className="list-head">
            <h2>Your list</h2>
            {count > 0 && <p>{totalsText(doc.rigid, doc.soft, doc.units)}</p>}
          </div>
          <p className="print-only">Packing list for {doc.vessels.map((v) => v.name).join(', ')}. {totalsText(doc.rigid, doc.soft, doc.units)}.</p>
          {(count > 1 || query !== '') && <ListSearch value={query} onChange={setQuery} found={found.size} boxed={boxed.size} total={count} />}
          <ItemList rigid={doc.rigid} soft={doc.soft} units={doc.units} colourOf={colourOf} inkOf={inkOf} letterOf={letterOf}
            whereOf={whereOf} query={query}
            onChange={changeList}
          />
          {count > 0 && <ShareBar doc={doc} />}
          {count > 0 && !isExample(doc) && (
            <button type="button" id="clear-list" className="button button-quiet button-danger" onClick={() => takeAway({ rigid: [], soft: [] }, 'List cleared.', 'clear-list')}>
              Clear the list
            </button>
          )}
          <UndoBar
            removal={undo}
            onUndo={() => {
              if (!undo) return
              focusNext.current = undo.pressed
              keepInSight(undo)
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
