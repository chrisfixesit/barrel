import { useLayoutEffect, useRef } from 'react'

/**
 * The answer again, held at the top of a phone's screen while the list is changed.
 * Screen readers hear every change from the verdict itself, so this copy is hidden from them.
 */
export function PinnedAnswer({ words, percent, verdict }: { words: string; percent: number; verdict: string }) {
  const bar = useRef<HTMLDivElement>(null)

  // Larger text makes the bar taller, so the page is told its real height and keeps focused controls clear of it.
  useLayoutEffect(() => {
    const page = document.documentElement.style
    const measure = () => page.setProperty('--pin-height', `${bar.current?.offsetHeight ?? 0}px`)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(bar.current!)
    return () => {
      watch.disconnect()
      page.removeProperty('--pin-height')
    }
  }, [])

  return (
    <div className="pin" aria-hidden="true" ref={bar}>
      <p><strong>{words}</strong> <span>{percent}% full</span></p>
      <div className={`pin-fill fill-${verdict}`} style={{ width: `${Math.min(100, percent)}%` }} />
    </div>
  )
}
