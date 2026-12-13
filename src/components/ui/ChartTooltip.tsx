import type { ReactNode } from 'react'
import type { TooltipProps } from 'recharts'
import { formatNumber, formatPKR } from '../../lib/format'
import { cn } from './cn'

export interface ChartTooltipProps extends TooltipProps<number, string> {
  /** Format numeric values as PKR (default true). Count-style series stay plain. */
  currency?: boolean
  formatter?: (value: number, name: string) => string
  labelFormatter?: (label: unknown) => ReactNode
  className?: string
}

const COUNT_KEY = /order|qty|count|guest|item|txn|transaction|orders/i

/**
 * Glassy recharts tooltip. Use directly as `content={<ChartTooltip />}`;
 * values are formatted as PKR unless the series looks like a count.
 */
export function ChartTooltip({
  active,
  payload,
  label,
  currency = true,
  formatter,
  labelFormatter,
  className,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  const rows = payload.filter((entry) => entry && entry.value !== null && entry.value !== undefined)
  if (rows.length === 0) return null

  return (
    <div
      className={cn(
        'min-w-[9rem] rounded-xl border border-line/70 bg-surface/95 px-3 py-2 text-xs shadow-lift backdrop-blur-xl',
        'dark:border-white/10 dark:bg-[#151a24]/95',
        className,
      )}
    >
      {label !== undefined && label !== null && label !== '' && (
        <p className="mb-1.5 border-b border-line/60 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
          {labelFormatter ? labelFormatter(label) : String(label)}
        </p>
      )}
      <div className="space-y-1">
        {rows.map((entry, index) => {
          const key = String(entry.dataKey ?? entry.name ?? index)
          const name = String(entry.name ?? entry.dataKey ?? 'Value')
          const numeric = Number(entry.value)
          const isCount = COUNT_KEY.test(key) || COUNT_KEY.test(name)
          const text = Number.isFinite(numeric)
            ? formatter
              ? formatter(numeric, name)
              : currency && !isCount
                ? formatPKR(numeric)
                : formatNumber(numeric)
            : String(entry.value)

          return (
            <div key={`${key}-${index}`} className="flex items-center justify-between gap-4">
              <span className="flex min-w-0 items-center gap-1.5 text-muted">
                <span
                  aria-hidden
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color ?? entry.payload?.fill ?? '#f97316' }}
                />
                <span className="truncate">{name}</span>
              </span>
              <span className="tabular shrink-0 font-semibold text-fg">{text}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
