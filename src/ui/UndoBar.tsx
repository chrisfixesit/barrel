import { useEffect, useRef } from 'react'

type Props = {
  /** What was just taken away. A new object each time, so two removals that read the same still count as two. */
  removal: { words: string } | null
  onUndo(): void
}

/**
 * Says what was just taken off the list and offers to put it back.
 * It stays at the bottom of the screen while the list is in view, and takes the
 * keyboard focus, because the button that was just pressed has gone.
 */
export function UndoBar({ removal, onUndo }: Props) {
  const words = removal?.words ?? ''
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (removal) button.current?.focus({ preventScroll: true })
  }, [removal])

  return (
    <div className={words ? 'undo' : 'undo undo-empty'}>
      <p role="status">{words}</p>
      {words && <button ref={button} type="button" className="button button-chip" onClick={onUndo}>Undo</button>}
    </div>
  )
}
