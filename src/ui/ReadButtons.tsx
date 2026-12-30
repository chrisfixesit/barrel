import { useId, useRef, useState } from 'react'
import { readItems } from '../read/client'
import type { ReadReply } from '../read/client'
import type { ReadItem } from '../../server/validate'

type Props = { onItems(items: ReadItem[]): void; read?: typeof readItems }

const CAP = "Today's reading limit is reached. You can still type items in."
const OFFLINE = "Couldn't read that just now. You can still type items in."
const NOTHING = "We couldn't find any items in that. Try typing them in."

export function ReadButtons({ onItems, read = readItems }: Props) {
  const id = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notes, setNotes] = useState<string[]>([])

  async function run(input: { text?: string; files?: File[] }) {
    setBusy(true)
    setError('')
    setNotes([])
    const reply: ReadReply = await read(input)
    setBusy(false)
    if ('error' in reply) return setError(reply.error === 'offline' ? OFFLINE : CAP)
    setNotes(reply.notes)
    if (reply.items.length === 0) return setError(NOTHING)
    onItems(reply.items)
    setText('')
  }

  return (
    <section className="read" aria-busy={busy}>
      <input
        ref={fileInput}
        id={`${id}-file`}
        className="visually-hidden"
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = ''
          if (files.length) void run({ files })
        }}
      />
      <button type="button" className="button button-solid button-big" disabled={busy} onClick={() => fileInput.current?.click()}>
        Add a screenshot of an order
      </button>
      <p className="hint">We read the screenshot once and don't keep it.</p>
      <p className="hint">Up to four at a time.</p>

      <label className="field field-wide" htmlFor={`${id}-text`}>
        <span>Or say what you are sending</span>
        <textarea
          id={`${id}-text`}
          rows={3}
          value={text}
          placeholder="4 bags of rice 10 lb, a box 18 x 12 x 10 in, clothes for three children"
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <button type="button" className="button" disabled={busy || !text.trim()} onClick={() => void run({ text: text.trim() })}>
        Read my list
      </button>

      {busy && <p className="hint" role="status">Reading…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {notes.length > 0 && (
        <ul className="notes">
          {notes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      )}
    </section>
  )
}
