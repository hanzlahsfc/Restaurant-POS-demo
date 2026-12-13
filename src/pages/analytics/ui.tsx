/**
 * Local UI primitives for the Analytics page (Agent 4).
 * Kept self-contained so the page never depends on another agent's
 * in-flight component library.
 */
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import clsx from 'clsx'
import { useAnimateOnce } from './useAnimateOnce'

export function Card({
  children,
  className,
  glow,
}: {
  children: ReactNode
  className?: string
  glow?: boolean
}) {
  return (
    <div
      className={clsx(
        'relative rounded-2xl border border-line/80 bg-surface/80 shadow-soft backdrop-blur-xl',
        glow && 'shadow-[0_0_60px_-24px_rgba(249,115,22,0.55)]',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: ReactNode
  subtitle?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-400">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_12px_2px_rgba(249,115,22,0.6)]" />
          Owner intelligence
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-fg md:text-3xl">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function ChartCard({
  title,
  subtitle,
  action,
  children,
  className,
  delay = 0,
}: {
  title: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  delay?: number
}) {
  const animate = useAnimateOnce('analytics-entrance')
  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 16 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={clsx(
        'relative flex flex-col rounded-2xl border border-line/80 bg-surface/80 shadow-soft backdrop-blur-xl',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-4 md:px-5 md:pt-5">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-fg md:text-[15px]">{title}</h2>
          {subtitle ? <p className="mt-0.5 truncate text-[11px] text-muted">{subtitle}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="min-w-0 flex-1 px-2 pb-3 pt-2 md:px-3">{children}</div>
    </motion.div>
  )
}

export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: Array<{ value: T; label: string }>
  value: T
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div
      className={clsx(
        'inline-flex items-center gap-1 rounded-xl border border-line/80 bg-elevated/60 p-1',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={clsx(
              'relative rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
              active ? 'text-white' : 'text-muted hover:text-fg',
            )}
          >
            {active ? (
              <motion.span
                layoutId="analytics-period-pill"
                className="absolute inset-0 rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 shadow-[0_6px_18px_-6px_rgba(249,115,22,0.8)]"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            ) : null}
            <span className="relative z-10">{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export function Chip({
  children,
  color,
  className,
}: {
  children: ReactNode
  color?: string
  className?: string
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
        className,
      )}
      style={
        color
          ? {
              borderColor: `${color}55`,
              backgroundColor: `${color}18`,
              color,
            }
          : undefined
      }
    >
      {color ? <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} /> : null}
      {children}
    </span>
  )
}

/** Smoothly counts up to `value`, re-animating whenever it changes. */
export function CountUp({
  value,
  format = (n) => Math.round(n).toLocaleString('en-PK'),
  duration = 900,
  className,
}: {
  value: number
  format?: (n: number) => string
  duration?: number
  className?: string
}) {
  const animate = useAnimateOnce('analytics-countup')
  const [display, setDisplay] = useState(() => (animate ? 0 : value))
  const fromRef = useRef(animate ? 0 : value)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    const to = Number.isFinite(value) ? value : 0
    if (!animate) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      fromRef.current = to
      setDisplay(to)
      return
    }
    const from = fromRef.current
    const start = performance.now()
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)

    const tick = (t: number) => {
      const progress = Math.min(1, (t - start) / Math.max(1, duration))
      const eased = 1 - Math.pow(1 - progress, 3)
      const next = from + (to - from) * eased
      setDisplay(next)
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        fromRef.current = to
        rafRef.current = null
      }
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [value, duration, animate])

  return <span className={clsx('tabular', className)}>{format(display)}</span>
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = '#f97316',
  format,
  delay = 0,
}: {
  label: string
  value: number
  hint?: ReactNode
  icon: ReactNode
  accent?: string
  format?: (n: number) => string
  delay?: number
}) {
  const animate = useAnimateOnce('analytics-stats')
  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 14 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-2xl border border-line/80 bg-surface/80 p-4 shadow-soft backdrop-blur-xl"
    >
      <div
        className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full opacity-30 blur-2xl"
        style={{ backgroundColor: accent }}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</span>
        <span
          className="grid h-8 w-8 place-items-center rounded-lg"
          style={{ backgroundColor: `${accent}1f`, color: accent }}
        >
          {icon}
        </span>
      </div>
      <div className="mt-2 text-xl font-bold text-fg md:text-2xl">
        <CountUp value={value} format={format} />
      </div>
      {hint ? <div className="mt-1 text-[11px] text-muted">{hint}</div> : null}
    </motion.div>
  )
}
