import { useState } from 'react'
import type { LoadDoc } from '../packing/types'
import { shareLoad } from '../share/link'

const WORDS = {
  shared: '',
  cancelled: '',
  copied: 'Link copied. Paste it into a message.',
  failed: "Couldn't make the link. You can still print the list.",
}

/** Share the packed result by link, or print the packing list. */
export function ShareBar({ doc }: { doc: LoadDoc }) {
  const [status, setStatus] = useState('')

  async function share() {
    const outcome = await shareLoad(doc, {
      origin: window.location.origin,
      share: navigator.share ? (data) => navigator.share(data) : undefined,
      copy: navigator.clipboard ? (text) => navigator.clipboard.writeText(text) : undefined,
    })
    setStatus(WORDS[outcome])
  }

  return (
    <div className="share">
      <button type="button" className="button" onClick={() => void share()}>Share this list</button>
      <button type="button" className="button" onClick={() => window.print()}>Print the packing list</button>
      <p className="hint" role="status">{status}</p>
    </div>
  )
}
