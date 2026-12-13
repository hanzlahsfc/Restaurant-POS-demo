import { useId } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { cn } from './cn'
import { Card } from './Card'
import { CountUp, type CountUpFormat } from './CountUp'
import { renderIconNode, type IconProp } from './icon'

export type KpiAccent = 'orange' | 'amber' | 'green' | 'red' | 'blue' | 'violet' | 'slate'

export interface KpiCardProps {
  label: string
  value: number
  format?: CountUpFormat
  /** Percentage change vs the comparison period (e.g. yesterday). */
  delta?: number
  icon?: IconProp
  accent?: KpiAccent | string
  sparkline?: number[]
  /** Scale the sparkline from zero — right for counts, where every value matters. */
  sparklineZero?: boolean
  hint?: string
  className?: string
  onClick?: () => void
}

interface AccentStyle {
  chip: string
  stroke: string
  glow: string
}

const accents: Record<KpiAccent, AccentStyle> = {
  orange: {
    chip: 'bg-orange-500/12 text-orange-500 ring-1 ring-orange-500/20 dark:text-orange-400',
    stroke: '#f97316',
    glow: 'from-orange-500/[0.10]',
  },
  amber: {
    chip: 'bg-amber-500/12 text-amber-500 ring-1 ring-amber-500/20 dark:text-amber-400',
    stroke: '#f59e0b',
    glow: 'from-amber-500/[0.10]',
  },
  green: {
    chip: 'bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 dark:text-emerald-400',
    stroke: '#10b981',
    glow: 'from-emerald-500/[0.10]',
  },
  red: {
    chip: 'bg-rose-500/12 text-rose-500 ring-1 ring-rose-500/20 dark:text-rose-400',
    stroke: '#f43f5e',
    glow: 'from-rose-500/[0.10]',
  },
  blue: {
    chip: 'bg-sky-500/12 text-sky-600 ring-1 ring-sky-500/20 dark:text-sky-400',
    stroke: '#0ea5e9',
    glow: 'from-sky-500/[0.10]',
  },
  violet: {
    chip: 'bg-violet-500/12 text-violet-600 ring-1 ring-violet-500/20 dark:text-violet-400',
    stroke: '#8b5cf6',
    glow: 'from-violet-500/[0.10]',
  },
  slate: {
    chip: 'bg-slate-500/12 text-slate-500 ring-1 ring-slate-500/20 dark:text-slate-300',
    stroke: '#94a3b8',
    glow: 'from-slate-500/[0.08]',
  },
}

function resolveAccent(accent?: string): AccentStyle {
  if (accent && accent in accents) return accents[accent as KpiAccent]
  return accents.orange
}

function renderIcon(icon: KpiCardProps['icon']) {
  return renderIconNode(icon, 'h-[18px] w-[18px]')
}

/**
 * Monotone cubic path (Fritsch–Carlson tangents): smooths the polyline without
 * the overshoot a plain Catmull-Rom curve would add, so a 14-point sparkline
 * reads as a trend instead of a sawtooth.
 */
function smoothPath(points: ReadonlyArray<readonly [number, number]>): string {
  const n = points.length
  if (n === 0) return ''
  if (n === 1) return `M${points[0][0]},${points[0][1]}`

  const dx: number[] = []
  const slope: number[] = []
  for (let i = 0; i < n - 1; i += 1) {
    const h = points[i + 1][0] - points[i][0] || 1e-6
    dx.push(h)
    slope.push((points[i + 1][1] - points[i][1]) / h)
  }

  const m: number[] = new Array(n)
  m[0] = slope[0]
  m[n - 1] = slope[n - 2]
  for (let i = 1; i < n - 1; i += 1) {
    if (slope[i - 1] * slope[i] <= 0) {
      m[i] = 0
    } else {
      const w1 = 2 * dx[i] + dx[i - 1]
      const w2 = dx[i] + 2 * dx[i - 1]
      m[i] = (w1 + w2) / (w1 / slope[i - 1] + w2 / slope[i])
    }
  }

  let d = `M${points[0][0].toFixed(2)},${points[0][1].toFixed(2)}`
  for (let i = 0; i < n - 1; i += 1) {
    const h = dx[i]
    const c1x = points[i][0] + h / 3
    const c1y = points[i][1] + (m[i] * h) / 3
    const c2x = points[i + 1][0] - h / 3
    const c2y = points[i + 1][1] - (m[i + 1] * h) / 3
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${points[i + 1][0].toFixed(2)},${points[i + 1][1].toFixed(2)}`
  }
  return d
}

function Sparkline({ data, color, zero }: { data: number[]; color: string; zero?: boolean }) {
  const rawId = useId()
  const gradientId = `spark-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const width = 120
  const height = 36
  const padX = 2
  const padTop = 5
  const padBottom = 4
  const values = data.length > 1 ? data : [0, 0]
  const min = zero ? Math.min(0, ...values) : Math.min(...values)
  const max = Math.max(...values)
  const span = max - min
  const step = (width - padX * 2) / (values.length - 1)
  // Flat series (nothing changed) sit on the mid-line instead of hugging the floor.
  const flat = span === 0
  const midY = (height - padTop - padBottom) / 2 + padTop
  const baseline = height - 1

  const points = values.map((v, i) => {
    const x = padX + i * step
    const y = flat
      ? midY
      : height - padBottom - ((v - min) / span) * (height - padTop - padBottom)
    return [x, y] as const
  })

  const line = smoothPath(points)
  const area = `${line} L${(width - padX).toFixed(2)},${baseline} L${padX.toFixed(2)},${baseline} Z`
  const last = points[points.length - 1]

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="h-full w-full"
      aria-hidden
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.35} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={last[0]} cy={last[1]} r={2.2} fill={color} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/**
 * Dashboard KPI tile: label, animated value, delta chip, icon and optional sparkline.
 */
export function KpiCard({
  label,
  value,
  format = 'num',
  delta,
  icon,
  accent,
  sparkline,
  sparklineZero,
  hint,
  className,
  onClick,
}: KpiCardProps) {
  const style = resolveAccent(accent)
  const hasDelta = typeof delta === 'number' && Number.isFinite(delta)
  const deltaUp = hasDelta && delta > 0
  const deltaDown = hasDelta && delta < 0
  const deltaFlat = hasDelta && delta === 0
  const DeltaIcon = deltaUp ? ArrowUpRight : deltaDown ? ArrowDownRight : Minus

  return (
    <Card
      flush
      hover={Boolean(onClick)}
      onClick={onClick}
      className={cn(
        'group overflow-hidden p-4 sm:p-5',
        onClick && 'cursor-pointer',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100',
          style.glow,
        )}
      />
      <div className="relative flex items-center justify-between gap-2">
        <p className="min-w-0 text-[11px] font-semibold uppercase leading-tight tracking-[0.08em] text-muted">
          {label}
        </p>
        {icon && (
          <span
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
              style.chip,
            )}
          >
            {renderIcon(icon)}
          </span>
        )}
      </div>

      <p className="tabular relative mt-2 whitespace-nowrap text-[26px] font-semibold leading-none tracking-tight text-fg sm:text-[28px]">
        <CountUp value={value} format={format} />
      </p>

      <div className="relative mt-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          {hasDelta ? (
            <span
              className={cn(
                'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-1.5 py-0.5 text-[11px] font-medium',
                deltaUp &&
                  'border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                deltaDown &&
                  'border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400',
                deltaFlat && 'border-line bg-fg/[0.04] text-muted',
              )}
            >
              <DeltaIcon className="h-3 w-3" aria-hidden />
              {Math.abs(delta).toFixed(1)}%
              <span className="font-normal text-muted">vs prev</span>
            </span>
          ) : hint ? (
            <span className="text-[11px] text-muted">{hint}</span>
          ) : (
            <span />
          )}
        </div>
      </div>

      {sparkline && sparkline.length > 1 && (
        <div className="relative mt-3 h-9 w-full">
          <Sparkline data={sparkline} color={style.stroke} zero={sparklineZero} />
        </div>
      )}
    </Card>
  )
}
