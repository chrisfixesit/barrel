import { Suspense, lazy, useState } from 'react'
import { Link } from 'react-router-dom'
import { withPreset } from '../catalogue/add'
import { PRESETS } from '../catalogue/items'
import type { RigidItem, SoftItem } from '../packing/types'
import { EXAMPLE } from '../state/example'
import { hasOwnList } from '../state/storage'
import { useLoad } from '../state/useLoad'
import { colourFor, inkFor, letterFor } from './colours'
import { ItemList } from './ItemList'
import { Masthead } from './Masthead'
import { Verdict } from './Verdict'
import { suggestionText } from './words'

const PackView = lazy(() => import('./PackView'))

/** Things to try in the example barrel: one that goes in, one that crowds others out, one that is awkward. */
const TRY = [
  { id: 'towels', label: 'Bath towels' },
  { id: 'air-fryer', label: 'Air fryer' },
  { id: 'tv-32', label: '32 inch TV' },
].map((t) => ({ ...t, preset: PRESETS.find((p) => p.id === t.id)! }))

/** What the sentence beside it turns into. Typed things come back as guesses, so these are marked as guesses. */
const guess = <T extends RigidItem | SoftItem>(item: T): T => ({ ...item, source: 'guess' })
const SAID = ['ex-tins', 'ex-rice', 'ex-clothes']
const said = (item: { id: string }) => SAID.includes(item.id)
const SAID_RIGID = EXAMPLE.rigid.filter(said).map(guess)
const SAID_SOFT = EXAMPLE.soft.filter(said).map(guess)
const saidIndex = (id: string) => SAID_RIGID.findIndex((item) => item.id === id)

/** A barrel that is really packed, by the same engine the app uses. Nothing here is saved. */
function Demo() {
  const { doc, result, suggestion, setDoc } = useLoad(EXAMPLE)
  const [added, setAdded] = useState<string[]>([])
  const index = (id: string) => doc.rigid.findIndex((item) => item.id === id)
  const packed = result?.perVessel[0]
  const left = result?.leftOut.length ?? 0

  function toggle(id: string) {
    const next = added.includes(id) ? added.filter((a) => a !== id) : [...added, id]
    setAdded(next)
    const lists = TRY.filter((t) => next.includes(t.id)).reduce(
      (list, t) => withPreset(list.rigid, list.soft, t.preset, `try-${t.id}`),
      { rigid: EXAMPLE.rigid, soft: EXAMPLE.soft },
    )
    setDoc({ ...EXAMPLE, ...lists })
  }

  return (
    <section className="demo" aria-label="An example barrel">
      {packed ? (
        <Suspense fallback={<div className="view view-loading">Drawing the barrel…</div>}>
          <PackView
            vessel={doc.vessels[0]}
            placed={packed.placed}
            colourOf={(id) => colourFor(index(id))}
            letterOf={(id) => letterFor(index(id))}
            inkOf={(id) => inkFor(index(id))}
            drop
          />
        </Suspense>
      ) : (
        <div className="view view-loading">Packing…</div>
      )}
      {packed && result && <Verdict verdict={result.verdict} vessel={doc.vessels[0]} packed={packed} units={doc.units} />}
      <div className="try">
        <p id="try-label">This is an example. Add something and see:</p>
        <div className="try-chips" role="group" aria-labelledby="try-label">
          {TRY.map((t) => (
            <button key={t.id} type="button" className="button button-chip" aria-pressed={added.includes(t.id)} onClick={() => toggle(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <p className="demo-left" role="status">
          {left > 0 && `${left} ${left === 1 ? 'thing stays' : 'things stay'} behind. `}
          {suggestion && suggestionText(suggestion)}
        </p>
      </div>
    </section>
  )
}

/** The front door: the question, a barrel that answers it, and the way in. */
export function Landing() {
  const [returning] = useState(() => hasOwnList({ getItem: (key) => window.localStorage.getItem(key) }))
  const start = returning ? 'Open my list' : 'Pack my barrel'

  return (
    <main tabIndex={-1}>
      <div className="hero sea">
        <Masthead ask={false} />
        <div className="hero-plate">
          <div className="pitch">
            <h1>Will it all fit?</h1>
            <p className="lead">
              Barrel packs what you're sending home into a shipping barrel or box, in 3D, and gives you the answer before packing day.
            </p>
            <Link to="/pack" className="button button-solid button-big">{start}</Link>
            <p className="hint">No account needed. Your list stays on your phone.</p>
          </div>
          <Demo />
        </div>
      </div>

      <section className="band">
        <div className="band-words">
          <h2>Say it the way you'd say it</h2>
          <p>
            Type your list, or add a screenshot of an order. Barrel works out each item and its size. Anything it had to guess is marked, so you can change it.
          </p>
        </div>
        <div className="said">
          <p className="said-words">3 bags of rice 10 lb, 2 cases of luncheon meat, clothes for two children</p>
          <ItemList
            rigid={SAID_RIGID}
            soft={SAID_SOFT}
            units="imperial"
            colourOf={(id) => colourFor(saidIndex(id))}
            inkOf={(id) => inkFor(saidIndex(id))}
            letterOf={(id) => letterFor(saidIndex(id))}
          />
        </div>
      </section>

      <section className="band">
        <div className="band-words">
          <h2>If it doesn't fit, you'll know what to do</h2>
        </div>
        <dl className="know">
          <div>
            <dt>What stays behind</dt>
            <dd>Each thing that's left out, and whether it's too big or there's no room left.</dd>
          </div>
          <div>
            <dt>What would take the rest</dt>
            <dd>The size of barrel or box to add for whatever didn't go in.</dd>
          </div>
          <div>
            <dt>What to ask your shipper</dt>
            <dd>Things that may be refused, and a warning when a barrel is getting heavy.</dd>
          </div>
          <div>
            <dt>What to send with it</dt>
            <dd>A link to the packed barrel, or a packing list you can print.</dd>
          </div>
        </dl>
      </section>

      <section className="last sea">
        <div className="last-plate">
          <h2>Pack it on your phone first</h2>
          <Link to="/pack" className="button button-solid button-big">{start}</Link>
        </div>
      </section>
    </main>
  )
}
