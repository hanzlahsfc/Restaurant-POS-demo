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

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const rawId = useId()
  const gradientId = `spark-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const width = 120
  const height = 36
  const pad = 2
  const values = data.length > 1 ? data : [0, 0]
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const step = (width - pad * 2) / (values.length - 1)

  const points = values.map((v, i) => {
    const x = pad + i * step
    const y = height - pad - ((v - min) / span) * (height - pad * 2)
    return [x, y] as const
  })

  const line = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
  const area = `${line} L${points[points.length - 1][0].toFixed(2)},${height} L${points[0][0].toFixed(2)},${height} Z`
  const last = points[points.length - 1]

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="h-9 w-full"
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
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</p>
          <p className="tabular mt-1.5 text-[26px] font-semibold leading-none tracking-tight text-fg sm:text-[28px]">
            <CountUp value={value} format={format} />
          </p>
        </div>
        {icon && (
          <span
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
              style.chip,
            )}
          >
            {renderIcon(icon)}
          </span>
        )}
      </div>

      <div className="relative mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {hasDelta ? (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[11px] font-medium',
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
        {sparkline && sparkline.length > 1 && (
          <div className="w-24 shrink-0 sm:w-28">
            <Sparkline data={sparkline} color={style.stroke} />
          </div>
        )}
      </div>
    </Card>
  )
}
