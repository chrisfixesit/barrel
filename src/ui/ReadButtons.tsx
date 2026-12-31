import { useId, useRef, useState } from 'react'
import { readItems } from '../read/client'
import type { ReadReply } from '../read/client'
import type { ReadItem } from '../../server/validate'

type Props = { onItems(items: ReadItem[]): void; read?: typeof readItems }

const CAP = "Today's reading limit is reached. You can still add items one at a time below."
const OFFLINE = "Couldn't read that just now. You can still add items one at a time below."
const NOTHING = "We couldn't find any items in that. Try adding them one at a time below."
const EMPTY = "Type what you're sending first."

export function ReadButtons({ onItems, read = readItems }: Props) {
  const id = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const textInput = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notes, setNotes] = useState<string[]>([])
  // Enter sends only where there is a mouse or trackpad, so a real keyboard with Shift for a new line.
  // A phone's keyboard has no Shift and Enter, so there Enter stays a new line and the button sends.
  const [enterSends] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches)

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

  /** Send what is typed, or ask for some words first. */
  function send() {
    if (busy) return
    if (text.trim()) return void run({ text: text.trim() })
    setNotes([])
    setError(EMPTY)
    textInput.current?.focus()
  }

  return (
    <section className="read" aria-busy={busy}>
      <input
        ref={fileInput}
        hidden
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
      <p className="hint"><span>We read the screenshot once and don't keep it.</span> <span>Up to four at a time.</span></p>

      <div className="field field-wide">
        <label htmlFor={`${id}-text`}>Or type what you're sending</label>
        <p className="hint" id={`${id}-text-hint`}>
          Write it the way you'd say it. We work out each item and its size, and add them to your list below.
          {enterSends && <> Press Enter to send. Shift and Enter starts a new line.</>}
        </p>
        <textarea
          ref={textInput}
          id={`${id}-text`}
          aria-describedby={`${id}-text-hint`}
          rows={3}
          value={text}
          placeholder="For example: 4 bags of rice 10 lb, a box 18 x 12 x 10 in, clothes for three children"
          onChange={(e) => setText(e.target.value)}
          enterKeyHint={enterSends ? 'send' : undefined}
          onKeyDown={(e) => {
            if (!enterSends || e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
            e.preventDefault()
            send()
          }}
        />
      </div>
      <button
        type="button"
        className="button"
        disabled={busy}
        onClick={send}
      >
        Add these to my list
      </button>

      {busy && <p className="hint" role="status">Working out your items…</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {notes.length > 0 && (
        <ul className="notes">
          {notes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      )}
    </section>
  )
}
