import { useEffect, useRef, useState } from 'react'
import { formatNum, formatPKR } from '../../lib/format'

export type CountUpFormat = 'pkr' | 'num'

export interface CountUpProps {
  value: number
  format?: CountUpFormat
  /** Animation length in ms. */
  duration?: number
  className?: string
}

const easeOutExpo = (t: number): number => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))

function formatValue(n: number, format: CountUpFormat): string {
  return format === 'pkr' ? formatPKR(n) : formatNum(n)
}

/**
 * Animated number that eases from 0 (or the previous value) to `value`
 * with an easeOutExpo curve driven by requestAnimationFrame.
 */
export function CountUp({ value, format = 'num', duration = 900, className }: CountUpProps) {
  const target = Number.isFinite(value) ? value : 0
  const [display, setDisplay] = useState(0)
  const displayRef = useRef(0)
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduce) {
      displayRef.current = target
      setDisplay(target)
      return
    }

    const from = displayRef.current
    const delta = target - from
    if (delta === 0) {
      setDisplay(target)
      return
    }

    const start = performance.now()

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / Math.max(1, duration))
      const current = from + delta * easeOutExpo(progress)
      displayRef.current = current
      setDisplay(current)
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick)
      } else {
        displayRef.current = target
        setDisplay(target)
      }
    }

    frameRef.current = requestAnimationFrame(tick)
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    }
  }, [target, duration])

  return <span className={className}>{formatValue(Math.round(display), format)}</span>
}
