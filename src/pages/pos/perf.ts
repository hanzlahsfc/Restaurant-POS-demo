/**
 * Small performance helpers shared by the POS / floor / back-office pages.
 *
 * `useAnimateOnce` returns true only the first time a key is seen in this tab
 * (module Set + sessionStorage), so entrance animations never replay on every
 * route switch. `useTick` drives isolated elapsed-time badges without making
 * their parent page re-render.
 */

import { useEffect, useState } from 'react'

const seen = new Set<string>()

export function useAnimateOnce(key: string): boolean {
  const [fresh] = useState(() => {
    if (typeof window === 'undefined') return false
    if (seen.has(key)) return false
    seen.add(key)
    const storageKey = `tikkapos:animated:${key}`
    try {
      if (window.sessionStorage.getItem(storageKey)) return false
      window.sessionStorage.setItem(storageKey, '1')
    } catch {
      /* private mode / storage disabled — module Set still prevents repeats */
    }
    return true
  })
  return fresh
}

/** Trails fast-changing input (search boxes) by `delayMs` to keep typing cheap. */
export function useDebouncedValue<T>(value: T, delayMs = 180): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), Math.max(0, delayMs))
    return () => window.clearTimeout(id)
  }, [value, delayMs])
  return debounced
}

/** Re-renders only the calling component at most once per `intervalMs`. */
export function useTick(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), Math.max(1_000, intervalMs))
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}
