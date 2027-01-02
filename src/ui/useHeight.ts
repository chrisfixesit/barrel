import { useEffect, useRef } from 'react'

/** Keeps an element's own height in `--height` on it, so the styles can tell whether it is taller than the window. */
export function useHeight<T extends HTMLElement>() {
  const target = useRef<T>(null)
  useEffect(() => {
    const element = target.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const watch = new ResizeObserver(() => element.style.setProperty('--height', `${element.offsetHeight}px`))
    watch.observe(element)
    return () => watch.disconnect()
  }, [])
  return target
}
