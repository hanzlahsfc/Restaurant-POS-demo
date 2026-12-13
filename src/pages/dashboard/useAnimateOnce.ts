/**
 * Session-scoped "animate only the first time" flag.
 *
 * Charts and entrance micro-animations should play on the first visit per
 * browser session, then stay instant on every later route switch. The shared
 * `src/components/ui` helper (owned by the core agent) may not exist yet, so
 * this is a behaviour-identical local copy: a module-level Set gives a
 * synchronous answer during the first render, and sessionStorage keeps the
 * flag across reloads inside the same tab.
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
