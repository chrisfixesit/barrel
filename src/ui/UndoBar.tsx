import { useEffect, useRef } from 'react'

type Props = { words: string; onUndo(): void }

/**
 * Says what was just taken off the list and offers to put it back.
 * It stays at the bottom of the screen while the list is in view, and takes the
 * keyboard focus, because the button that was just pressed has gone.
 */
export function UndoBar({ words, onUndo }: Props) {
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (words) button.current?.focus({ preventScroll: true })
  }, [words])

  return (
    <div className={words ? 'undo' : 'undo undo-empty'}>
      <p role="status">{words}</p>
      {words && <button ref={button} type="button" className="button button-chip" onClick={onUndo}>Undo</button>}
    </div>
  )
}
