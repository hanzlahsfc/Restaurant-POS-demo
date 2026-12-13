/**
 * Analytics visuals (Agent 4).
 * Hand-built animated donut + recharts composed / margin charts + heat strip.
 */
import { memo, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompact, formatNum, formatPKR } from '../../lib/format'
import { ChartTooltip } from '../../components/ui'
import type { Heatmap, Slice, SeriesPoint } from './data'
import { useAnimateOnce } from './useAnimateOnce'
import clsx from 'clsx'

/* ------------------------------------------------------------------ */
/* Animated donut                                                      */
/* ------------------------------------------------------------------ */

export interface DonutProps {
  slices: Slice[]
  centerTitle: string
  centerSub?: string
  /** viewBox size; the SVG scales to its container. */
  size?: number
  thickness?: number
  legend?: 'right' | 'below' | 'none'
  valueFormat?: (n: number) => string
  emptyText?: string
  className?: string
}

function DonutBase({
  slices,
  centerTitle,
  centerSub,
  size = 280,
  thickness = 28,
  legend = 'right',
  valueFormat = formatPKR,
  emptyText = 'No sales in this range',
  className,
}: DonutProps) {
  const animate = useAnimateOnce('analytics-donut')
  const [active, setActive] = useState(-1)
  const [mounted, setMounted] = useState(!animate)

  useEffect(() => {
    if (!animate) return
    const raf = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(raf)
  }, [animate])

  const total = useMemo(() => slices.reduce((acc, s) => acc + s.value, 0), [slices])
  const c = size / 2
  const radius = (size - thickness) / 2 - 4
  const circ = 2 * Math.PI * radius
  const gap = Math.max(2, circ * 0.006)

  let start = 0
  const arcs = slices.map((slice) => {
    const frac = total > 0 ? slice.value / total : 0
    const arc = { slice, frac, start, dash: Math.max(0, frac * circ - gap) }
    start += frac
    return arc
  })

  const current = active >= 0 ? slices[active] : undefined

  return (
    <div
      className={clsx(
        'flex w-full items-center gap-4',
        legend === 'right' ? 'flex-col sm:flex-row' : 'flex-col',
        className,
      )}
    >
      <div className="relative mx-auto shrink-0" style={{ width: size, maxWidth: '100%' }}>
        <svg
          viewBox={`0 0 ${size} ${size}`}
          className="h-auto w-full -rotate-0"
          role="img"
          aria-label={`${centerTitle} donut chart`}
        >
          <defs>
            {slices.map((s) => (
              <filter key={s.key} id={`glow-${s.key}`} x="-40%" y="-40%" width="180%" height="180%">
                <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor={s.color} floodOpacity="0.6" />
              </filter>
            ))}
          </defs>
          <circle
            cx={c}
            cy={c}
            r={radius}
            fill="none"
            stroke="#94a3b8"
            strokeOpacity={0.12}
            strokeWidth={thickness}
          />
          <g transform={`rotate(-90 ${c} ${c})`}>
            {arcs.map(({ slice, start: arcStart, dash }, i) => {
              const isActive = active === i
              const dim = active >= 0 && !isActive
              return (
                <circle
                  key={slice.key}
                  cx={c}
                  cy={c}
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={isActive ? thickness + 7 : thickness}
                  strokeLinecap="butt"
                  strokeDasharray={mounted ? `${dash} ${circ}` : `0 ${circ}`}
                  strokeDashoffset={-arcStart * circ}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(-1)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(-1)}
                  tabIndex={0}
                  role="button"
                  aria-label={`${slice.name}: ${valueFormat(slice.value)}, ${slice.pct.toFixed(1)}%`}
                  className="cursor-pointer outline-none"
                  style={{
                    opacity: dim ? 0.42 : 1,
                    filter: isActive && slice.color ? `url(#glow-${slice.key})` : undefined,
                    transition: animate
                      ? 'stroke-dasharray 900ms cubic-bezier(.22,1,.36,1) ' +
                        `${i * 90}ms, stroke-width .22s ease, opacity .2s ease`
                      : 'stroke-width .22s ease, opacity .2s ease',
                  }}
                />
              )
            })}
          </g>
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
          <span className="max-w-full truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            {current ? current.name : centerTitle}
          </span>
          <span
            className="mt-1 text-xl font-bold leading-tight text-fg sm:text-2xl"
            style={current ? { color: current.color } : undefined}
          >
            {total > 0 ? valueFormat(current ? current.value : total) : '—'}
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-muted">
            {total > 0
              ? current
                ? `${current.pct.toFixed(1)}% of total`
                : centerSub
              : emptyText}
          </span>
        </div>
      </div>

      {legend !== 'none' && slices.length > 0 ? (
        <div
          className={clsx('w-full min-w-0 space-y-1', legend === 'below' && 'mt-1')}
        >
          {slices.map((slice, i) => {
            const isActive = active === i
            return (
              <button
                key={slice.key}
                type="button"
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(-1)}
                onClick={() => setActive(isActive ? -1 : i)}
                className={clsx(
                  'group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors',
                  isActive ? 'bg-fg/[0.06]' : 'hover:bg-fg/[0.04]',
                )}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[3px] transition-transform group-hover:scale-110"
                  style={{ backgroundColor: slice.color, boxShadow: `0 0 10px -2px ${slice.color}` }}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[12px] font-semibold text-fg">{slice.name}</span>
                    <span className="tabular shrink-0 text-[11px] font-semibold text-fg/80">
                      {valueFormat(slice.value)}
                    </span>
                  </span>
                  <span className="mt-1 flex items-center gap-2">
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-line/70">
                      <span
                        className="block h-full rounded-full transition-[width] duration-700"
                        style={{
                          width: `${Math.max(2, slice.pct)}%`,
                          backgroundColor: slice.color,
                        }}
                      />
                    </span>
                    <span className="tabular w-9 shrink-0 text-right text-[10px] font-medium text-muted">
                      {slice.pct.toFixed(1)}%
                    </span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Revenue vs profit (bars + line)                                     */
/* ------------------------------------------------------------------ */

function RevenueProfitChartBase({ series }: { series: SeriesPoint[] }) {
  const animate = useAnimateOnce('analytics-chart-revenue')
  return (
    <div className="flex h-full flex-col">
      <div className="mb-1 flex items-center justify-end gap-4 pr-2 text-[10px] font-semibold uppercase tracking-wide text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-gradient-to-b from-orange-400 to-orange-600" /> Revenue
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-emerald-400" /> Net profit
        </span>
      </div>
      <div className="h-[250px] w-full sm:h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series} margin={{ top: 16, right: 8, bottom: 0, left: -14 }}>
            <defs>
              <linearGradient id="an-rev" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="100%" stopColor="#ea580c" stopOpacity={0.75} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#94a3b8" strokeOpacity={0.13} strokeDasharray="3 6" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: '#94a3b8' }}
              tickLine={false}
              axisLine={{ stroke: '#94a3b8', strokeOpacity: 0.2 }}
              interval="preserveStartEnd"
              minTickGap={18}
            />
            <YAxis
              tick={{ fontSize: 10, fill: '#94a3b8' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => formatCompact(v).replace('.0k', 'k')}
              width={54}
            />
            <Tooltip
              cursor={{ fill: 'rgba(148,163,184,0.09)', radius: 6 }}
              content={<ChartTooltip />}
            />
            <Bar
              dataKey="sales"
              name="Revenue"
              fill="url(#an-rev)"
              barSize={18}
              radius={[6, 6, 2, 2]}
              isAnimationActive={animate}
              animationDuration={900}
              animationBegin={120}
            />
            <Line
              type="monotone"
              dataKey="profit"
              name="Net profit"
              stroke="#34d399"
              strokeWidth={2.5}
              dot={{ r: 2.5, fill: '#34d399', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#34d399', stroke: '#065f46', strokeWidth: 2 }}
              isAnimationActive={animate}
              animationDuration={1100}
              animationBegin={320}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Category margin                                                     */
/* ------------------------------------------------------------------ */

export interface MarginRow {
  name: string
  color: string
  margin: number
  revenue: number
}

function CategoryMarginChartBase({ data, height = 230 }: { data: MarginRow[]; height?: number }) {
  const animate = useAnimateOnce('analytics-chart-margin')
  const positive = useMemo(
    () => data.map((d) => ({ ...d, bar: Math.max(0, Math.min(100, d.margin)) })),
    [data],
  )
  if (data.length === 0) {
    return <EmptyChart text="No category sales yet" height={height} />
  }
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={positive}
          layout="vertical"
          margin={{ top: 4, right: 40, bottom: 0, left: 0 }}
          barCategoryGap={14}
        >
          <CartesianGrid stroke="#94a3b8" strokeOpacity={0.1} strokeDasharray="3 6" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            tickFormatter={(v: number) => `${v}%`}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={58}
            tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 600 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(148,163,184,0.08)' }}
            content={<ChartTooltip formatter={(v: number) => `${v.toFixed(1)}%`} />}
          />
          <Bar
            dataKey="bar"
            name="Margin"
            radius={[0, 6, 6, 0]}
            background={{ fill: 'rgba(148,163,184,0.1)', radius: 6 }}
            isAnimationActive={animate}
            animationDuration={900}
            animationBegin={180}
          >
            {positive.map((row) => (
              <Cell key={row.name} fill={row.color} fillOpacity={0.9} />
            ))}
            <LabelList
              dataKey="margin"
              position="right"
              formatter={(v: number) => `${Number(v).toFixed(1)}%`}
              style={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Peak hours heat strip                                               */
/* ------------------------------------------------------------------ */

function PeakHeatmapBase({ heat }: { heat: Heatmap }) {
  const animate = useAnimateOnce('analytics-heatmap')
  const [hover, setHover] = useState<{ day: string; hour: number; orders: number; sales: number } | null>(
    null,
  )
  const { days, hours, cells, max } = heat

  const cellMap = useMemo(() => {
    const m = new Map<string, (typeof cells)[number]>()
    for (const cell of cells) m.set(`${cell.dayIndex}:${cell.hour}`, cell)
    return m
  }, [cells])

  const busiest = useMemo(() => {
    const totals = days.map((day, di) => ({
      label: day.label,
      orders: cells.reduce((acc, cell) => (cell.dayIndex === di ? acc + cell.orders : acc), 0),
    }))
    return totals.sort((a, b) => b.orders - a.orders)[0]
  }, [cells, days])

  const tone = (orders: number) => {
    const t = max > 0 ? Math.min(1, orders / max) : 0
    if (orders <= 0) return 'rgba(148,163,184,0.08)'
    return `rgba(249,115,22,${(0.14 + t * 0.82).toFixed(3)})`
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-h-[22px] items-center justify-between gap-3 text-[11px]">
        <span className="text-muted">
          {hover ? (
            <span className="text-fg">
              <span className="font-semibold">{hover.day}</span>
              {' · '}
              {hourText(hover.hour)}
              {' — '}
              <span className="font-semibold text-orange-400">{formatNum(hover.orders)} orders</span>
              {' · '}
              {formatPKR(hover.sales)}
            </span>
          ) : (
            'Busiest slots glow brightest · hover a cell'
          )}
        </span>
        <span className="hidden items-center gap-1 sm:flex">
          <span className="text-muted">Low</span>
          {[0.15, 0.35, 0.55, 0.75, 1].map((t) => (
            <span
              key={t}
              className="h-2.5 w-4 rounded-[2px]"
              style={{ backgroundColor: `rgba(249,115,22,${0.12 + t * 0.82})` }}
            />
          ))}
          <span className="text-muted">Peak</span>
        </span>
      </div>

      <div className="overflow-x-auto pb-1 scrollbar-thin">
        <div className="min-w-[560px]">
          <div
            className="grid items-center gap-1"
            style={{ gridTemplateColumns: `3.2rem repeat(${hours.length}, minmax(0, 1fr))` }}
          >
            <span />
            {hours.map((h) => (
              <span key={h} className="pb-1 text-center text-[9px] font-medium text-muted">
                {h % 2 === 0 ? hourText(h) : ''}
              </span>
            ))}

            {days.map((day, di) => (
              <div key={day.key} className="contents">
                <span className="pr-1 text-right text-[10px] font-medium text-muted">{day.label}</span>
                {hours.map((h) => {
                  const cell = cellMap.get(`${di}:${h}`)
                  const orders = cell?.orders ?? 0
                  const isHot = max > 0 && orders >= max * 0.72
                  return (
                    <motion.button
                      key={`${day.key}-${h}`}
                      type="button"
                      initial={animate ? { opacity: 0, scale: 0.7 } : false}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={
                        animate
                          ? { delay: Math.min(0.6, di * 0.03 + h * 0.012), duration: 0.3 }
                          : { duration: 0 }
                      }
                      onMouseEnter={() =>
                        setHover({ day: day.label, hour: h, orders, sales: cell?.sales ?? 0 })
                      }
                      onFocus={() => setHover({ day: day.label, hour: h, orders, sales: cell?.sales ?? 0 })}
                      onMouseLeave={() => setHover(null)}
                      onBlur={() => setHover(null)}
                      title={`${day.label} · ${hourText(h)} — ${orders} orders`}
                      className={clsx(
                        'h-7 rounded-[4px] transition-transform hover:scale-[1.18] hover:ring-1 hover:ring-orange-300/70 focus-visible:outline-none',
                        isHot && 'shadow-[0_0_10px_-2px_rgba(249,115,22,0.75)]',
                      )}
                      style={{ backgroundColor: tone(orders) }}
                      aria-label={`${day.label} ${hourText(h)}: ${orders} orders`}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="text-[10px] text-muted">
        Busiest day: <span className="font-semibold text-fg">{busiest?.label}</span>
        {busiest ? ` (${formatNum(busiest.orders)} orders)` : ''} · Peak window:{' '}
        <span className="font-semibold text-fg">{peakWindow(heat)}</span>
      </p>
    </div>
  )
}

function hourText(hour: number): string {
  if (hour >= 24 || hour === 0) return '12a'
  if (hour < 12) return `${hour}a`
  if (hour === 12) return '12p'
  return `${hour - 12}p`
}

function peakWindow(heat: Heatmap): string {
  const totals = new Map<number, number>()
  for (const cell of heat.cells) totals.set(cell.hour, (totals.get(cell.hour) ?? 0) + cell.orders)
  const ranked = [...totals.entries()].sort((a, b) => b[1] - a[1])
  if (!ranked.length || ranked[0][1] === 0) return 'not enough data'
  const hour = ranked[0][0]
  return `${hourText(hour)}–${hourText(hour + 1)}`
}

/* ------------------------------------------------------------------ */
/* Small shared bits                                                   */
/* ------------------------------------------------------------------ */

export function EmptyChart({ text, height = 220 }: { text: string; height?: number }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 text-center"
      style={{ height }}
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500/10 text-orange-400">
        <span className="text-lg">∅</span>
      </span>
      <p className="text-xs text-muted">{text}</p>
    </div>
  )
}

export const Donut = memo(DonutBase)
export const RevenueProfitChart = memo(RevenueProfitChartBase)
export const CategoryMarginChart = memo(CategoryMarginChartBase)
export const PeakHeatmap = memo(PeakHeatmapBase)
