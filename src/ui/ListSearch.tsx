import { useEffect, useRef } from 'react'
import { flushSync } from 'react-dom'

type Props = {
  value: string
  onChange(next: string): void
  /** How many lines the search finds, out of how many there are. */
  found: number
  /** How many of those have a box in the 3D view. Things that fill the gaps, or were left out, have none. */
  boxed: number
  total: number
}

/** Finds a line on a long list. What it finds stands out in the 3D view as well. */
export function ListSearch({ value, onChange, found, boxed, total }: Props) {
  const box = useRef<HTMLInputElement>(null)
  const searching = value.trim() !== ''
  // A printed packing list is the whole list, so a search is dropped before the page is drawn for paper.
  useEffect(() => {
    const whole = () => flushSync(() => onChange(''))
    window.addEventListener('beforeprint', whole)
    return () => window.removeEventListener('beforeprint', whole)
  }, [onChange])

  return (
    <div className="list-search">
      <div className="list-search-row">
        <label className="field">
          Search your list
          <input ref={box} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Such as rice" autoComplete="off" enterKeyHint="search" />
        </label>
        {searching && (
          <button type="button" className="button button-quiet" aria-label="Clear search" onClick={() => { onChange(''); box.current?.focus() }}>
            Clear
          </button>
        )}
      </div>
      {/* Always there, so the list below keeps its place as the words come and go. */}
      <p className="hint list-search-status" role="status">
        {searching && (found === 0 ? 'Nothing on your list matches.' : `${found} of ${total} match${boxed > 0 ? ', and stand out in 3D.' : '. No box to show in 3D.'}`)}
      </p>
    </div>
  )
}
