/**
 * Session-scoped "animate only the first time" flag.
 *
 * Identical to the shared helper the core agent is adding to
 * `src/components/ui` (behaviour-for-behaviour local copy so this page stays
 * green either way). A module-level Set answers synchronously on the first
 * render; sessionStorage keeps the answer across reloads in the same tab.
 */
import { useEffect, useState } from 'react'

const SESSION_KEY = 'tikkapos-anim-v1:'
const seen = new Set<string>()

function initiallyVisible(key: string): boolean {
  if (seen.has(key)) return false
  if (typeof window === 'undefined') return false
  try {
    if (window.sessionStorage.getItem(SESSION_KEY + key) === '1') {
      seen.add(key)
      return false
    }
  } catch {
    /* private mode / storage disabled — animate once in memory */
  }
  return true
}

export function useAnimateOnce(key: string): boolean {
  const [animate] = useState(() => initiallyVisible(key))

  useEffect(() => {
    if (!animate) return
    seen.add(key)
    try {
      window.sessionStorage.setItem(SESSION_KEY + key, '1')
    } catch {
      /* ignore */
    }
  }, [animate, key])

  return animate
}
