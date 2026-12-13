import { memo, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartTooltip, SegmentedToggle } from '../../components/ui'
import { formatCompact, formatNum, formatPKR } from '../../lib/format'
import type { DayPoint, HourPoint, Slice, TopItem } from './dashTypes'
import { Panel, MoreLink } from './DashBits'
import { useAnimateOnce } from './useAnimateOnce'

const MUTED = 'rgb(var(--c-muted))'
const LINE = 'rgb(var(--c-line))'
const AXIS = { fontSize: 11, fill: MUTED } as const

/* ------------------------------------------------------------------ */
/* Sales vs profit                                                     */
/* ------------------------------------------------------------------ */

function SalesTrendCardBase({ series, delay = 0 }: { series: DayPoint[]; delay?: number }) {
  const [range, setRange] = useState<'14' | '30'>('14')
  const animate = useAnimateOnce('dashboard-chart-sales')
  // `series` ends with today, which is only partially traded. Plotting it next
  // to full days leaves a vertical cliff at the right edge, so the trend shows
  // completed days only.
  const complete = useMemo(() => series.slice(0, -1), [series])
  const data = useMemo(
    () => (range === '30' ? complete.slice(-30) : complete.slice(-14)),
    [complete, range],
  )
  const totals = useMemo(
    () => ({
      sales: data.reduce((s, p) => s + p.sales, 0),
      profit: data.reduce((s, p) => s + p.profit, 0),
    }),
    [data],
  )

  return (
    <Panel
      title="Sales vs Net Profit"
      subtitle={`${range} completed days · ${formatPKR(totals.sales)} collected`}
      icon={undefined}
      delay={delay}
      className="lg:col-span-8"
      action={
        <SegmentedToggle
          size="sm"
          value={range}
          onChange={(v) => setRange(v as '14' | '30')}
          options={[
            { value: '14', label: '14 days' },
            { value: '30', label: '30 days' },
          ]}
          className="w-[152px]"
        />
      }
      bodyClassName="pb-2"
    >
      <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 px-2 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
          Sales <b className="font-semibold text-fg">{formatPKR(totals.sales)}</b>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
          Net profit <b className="font-semibold text-emerald-500">{formatPKR(totals.profit)}</b>
        </span>
        <span className="ml-auto hidden sm:inline">
          Margin{' '}
          <b className="font-semibold text-fg">
            {totals.sales > 0 ? Math.round((totals.profit / totals.sales) * 100) : 0}%
          </b>
        </span>
      </div>
      <div className="h-[236px] w-full sm:h-[286px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="dashSalesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f97316" stopOpacity={0.55} />
                <stop offset="55%" stopColor="#f97316" stopOpacity={0.16} />
                <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="dashProfitFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.32} />
                <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="dashSalesStroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="100%" stopColor="#f97316" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 6" vertical={false} stroke={LINE} strokeOpacity={0.55} />
            <XAxis
              dataKey="label"
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={22}
              tickMargin={8}
            />
            <YAxis
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              width={46}
              tickFormatter={(value) => formatCompact(Number(value))}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: '#f97316', strokeOpacity: 0.35, strokeWidth: 1 }}
            />
            <Area
              type="monotone"
              dataKey="sales"
              name="Sales"
              stroke="url(#dashSalesStroke)"
              strokeWidth={2.6}
              fill="url(#dashSalesFill)"
              isAnimationActive={animate}
              animationDuration={1400}
              animationBegin={150}
              activeDot={{ r: 4.5, strokeWidth: 2, stroke: '#0f0f12', fill: '#f97316' }}
            />
            <Area
              type="monotone"
              dataKey="profit"
              name="Net profit"
              stroke="#10b981"
              strokeWidth={2}
              strokeDasharray="5 4"
              fill="url(#dashProfitFill)"
              isAnimationActive={animate}
              animationDuration={1400}
              animationBegin={320}
              activeDot={{ r: 4, strokeWidth: 2, stroke: '#0f0f12', fill: '#10b981' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/* Hourly bars                                                         */
/* ------------------------------------------------------------------ */

const isLunch = (hour: number) => hour >= 12 && hour <= 15
const isDinner = (hour: number) => hour >= 19 && hour <= 23
const isPeak = (hour: number) => isLunch(hour) || isDinner(hour)

function HourlyCardBase({ hourly, delay = 0 }: { hourly: HourPoint[]; delay?: number }) {
  const animate = useAnimateOnce('dashboard-chart-hourly')
  const data = useMemo(() => hourly.filter((h) => h.hour >= 11 && h.hour <= 23), [hourly])
  const peak = useMemo(
    () => data.reduce((best, h) => (h.sales > best.sales ? h : best), data[0] ?? { sales: 0, label: '—' }),
    [data],
  )

  return (
    <Panel
      title="Today by Hour"
      subtitle={`Lunch & dinner rush · peak ${peak.label} (${formatPKR(peak.sales)})`}
      delay={delay}
      className="lg:col-span-7"
      bodyClassName="pb-2"
    >
      <div className="mb-1 flex items-center gap-3 px-2 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-orange-500" /> Peak hours
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-slate-500/50" /> Off-peak
        </span>
      </div>
      <div className="h-[200px] w-full sm:h-[230px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 6, right: 8, left: 0, bottom: 0 }} barCategoryGap="22%">
            <defs>
              <linearGradient id="hourPeakFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="100%" stopColor="#ea580c" stopOpacity={0.72} />
              </linearGradient>
              <linearGradient id="hourOffFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#94a3b8" stopOpacity={0.55} />
                <stop offset="100%" stopColor="#64748b" stopOpacity={0.16} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 6" vertical={false} stroke={LINE} strokeOpacity={0.45} />
            <ReferenceArea
              x1="12 PM"
              x2="3 PM"
              fill="#f97316"
              fillOpacity={0.05}
              strokeOpacity={0}
            />
            <ReferenceArea
              x1="7 PM"
              x2="11 PM"
              fill="#f97316"
              fillOpacity={0.07}
              strokeOpacity={0}
            />
            <XAxis
              dataKey="label"
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              interval="preserveStartEnd"
              minTickGap={28}
            />
            <YAxis
              tick={AXIS}
              tickLine={false}
              axisLine={false}
              width={44}
              tickFormatter={(value) => formatCompact(Number(value))}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ fill: '#f97316', fillOpacity: 0.06 }}
            />
            <Bar dataKey="sales" name="Sales" radius={[6, 6, 2, 2]} isAnimationActive={animate} animationDuration={1300} animationBegin={200}>
              {data.map((point) => (
                <Cell
                  key={point.hour}
                  fill={isPeak(point.hour) ? 'url(#hourPeakFill)' : 'url(#hourOffFill)'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/* Top items                                                           */
/* ------------------------------------------------------------------ */

const RANK_TONES = ['#f97316', '#f59e0b', '#eab308', '#a3a3a3']

/**
 * Y-axis ticks are single-line: recharts wraps category labels to the axis
 * width, and eight wrapped item names overlap each other (the default
 * "Chicken Achari Karahi" broke into three lines). Truncate instead — the
 * tooltip still shows the full name.
 */
function axisLabel(value: unknown, max = 16): string {
  const text = String(value ?? '')
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

function TopItemsCardBase({ items, delay = 0 }: { items: TopItem[]; delay?: number }) {
  const animate = useAnimateOnce('dashboard-chart-top')
  const rows = useMemo(() => items.slice(0, 8), [items])
  return (
    <Panel
      title="Best Sellers"
      subtitle="Top 8 items by revenue · today"
      delay={delay}
      className="lg:col-span-5"
      action={<MoreLink to="/analytics" label="Analytics" />}
      bodyClassName="pb-2"
    >
      {rows.length === 0 ? (
        <div className="flex h-[240px] items-center justify-center text-xs text-muted">No sales yet today</div>
      ) : (
        <div className="h-[264px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 2, right: 14, left: 0, bottom: 2 }}
              barCategoryGap="24%"
            >
              <defs>
                <linearGradient id="topItemFill" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#7c2d12" />
                  <stop offset="45%" stopColor="#ea580c" />
                  <stop offset="100%" stopColor="#fbbf24" />
                </linearGradient>
              </defs>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={128}
                tick={(props: { x?: number; y?: number; payload?: { value?: unknown } }) => (
                  <text
                    x={props.x}
                    y={props.y}
                    dx={-6}
                    dy={4}
                    textAnchor="end"
                    fontSize={11}
                    fill={MUTED}
                  >
                    {axisLabel(props.payload?.value, 20)}
                  </text>
                )}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ fill: '#f97316', fillOpacity: 0.05 }}
              />
              <Bar dataKey="revenue" name="Revenue" barSize={13} radius={[0, 7, 7, 0]} isAnimationActive={animate} animationDuration={1300} animationBegin={250}>
                {rows.map((row) => (
                  <Cell key={row.itemId} fill="url(#topItemFill)" />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="mt-1 flex flex-wrap gap-1.5 px-1">
        {rows.slice(0, 4).map((row, i) => (
          <span
            key={row.itemId}
            className="inline-flex items-center gap-1 rounded-full border border-line/70 bg-fg/[0.03] px-2 py-0.5 text-[10px] text-muted"
          >
            <span
              className="flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold text-white"
              style={{ backgroundColor: RANK_TONES[i] ?? '#71717a' }}
            >
              {i + 1}
            </span>
            {row.name}
            <span className="text-muted/70">· {formatNum(row.qty)}</span>
          </span>
        ))}
      </div>
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/* Category donut                                                      */
/* ------------------------------------------------------------------ */

function CategoryDonutCardBase({ slices, delay = 0 }: { slices: Slice[]; delay?: number }) {
  const animate = useAnimateOnce('dashboard-chart-category')
  const pieData = useMemo(() => slices.filter((s) => s.value > 0), [slices])
  const total = useMemo(() => slices.reduce((s, x) => s + x.value, 0), [slices])

  return (
    <Panel
      title="Sales by Category"
      subtitle="Fry · BBQ · Karahi · Tandoor"
      delay={delay}
      className="lg:col-span-4"
      action={<MoreLink to="/menu" label="Menu" />}
    >
      {pieData.length === 0 ? (
        <div className="flex h-[240px] items-center justify-center text-xs text-muted">No sales yet today</div>
      ) : (
        <>
          <div className="relative mx-auto h-[186px] w-full max-w-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <defs>
                  <filter id="donutGlow" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={3}
                  cornerRadius={5}
                  stroke="none"
                  isAnimationActive={animate}
                  animationDuration={1200}
                  animationBegin={250}
                >
                  {pieData.map((slice) => (
                    <Cell key={slice.name} fill={slice.color} style={{ filter: 'url(#donutGlow)' }} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Today</span>
              <span className="tabular mt-0.5 text-lg font-bold tracking-tight text-fg">{formatPKR(total)}</span>
            </div>
          </div>
          <ul className="mt-2 space-y-1.5">
            {slices.map((slice) => (
              <li key={slice.name} className="flex items-center gap-2 text-xs">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
                <span className="min-w-0 flex-1 truncate text-muted">{slice.name}</span>
                <span className="tabular font-semibold text-fg">{formatPKR(slice.value)}</span>
                <span className="tabular w-9 text-right text-[11px] text-muted">{Math.round(slice.pct)}%</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/* Order type radial donut                                             */
/* ------------------------------------------------------------------ */

const TYPE_ICON_HUES: Record<string, string> = {
  'dine-in': '#f97316',
  takeaway: '#22c55e',
  delivery: '#3b82f6',
}

function OrderTypeCardBase({ slices, delay = 0 }: { slices: Slice[]; delay?: number }) {
  const animate = useAnimateOnce('dashboard-chart-ordertype')
  const data = useMemo(() => slices.filter((s) => s.value > 0), [slices])
  const orders = useMemo(() => slices.reduce((s, x) => s + (x.orders ?? 0), 0), [slices])

  return (
    <Panel title="Order Mix" subtitle="Dine-in · Takeaway · Delivery" delay={delay} className="lg:col-span-4">
      <div className="flex h-full flex-col items-center gap-3 sm:flex-row lg:flex-col">

        <div className="relative h-[136px] w-[136px] shrink-0">
          {data.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-muted">No orders</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={44}
                    outerRadius={64}
                    paddingAngle={4}
                    cornerRadius={4}
                    stroke="none"
                    isAnimationActive={animate}
                    animationDuration={1200}
                    animationBegin={300}
                  >
                    {data.map((slice) => (
                      <Cell key={slice.name} fill={TYPE_ICON_HUES[slice.type ?? ''] ?? slice.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="tabular text-xl font-bold leading-none text-fg">{formatNum(orders)}</span>
                <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">Orders</span>
              </div>
            </>
          )}
        </div>
        <ul className="w-full min-w-0 flex-1 space-y-1.5">
          {slices.map((slice) => (
            <li key={slice.name} className="flex items-center gap-2 text-xs">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: TYPE_ICON_HUES[slice.type ?? ''] ?? slice.color }}
              />
              <span className="min-w-0 flex-1 truncate text-muted">{slice.name}</span>
              <span className="tabular font-semibold text-fg">{formatPKR(slice.value)}</span>
              <span className="tabular w-9 text-right text-[11px] text-muted">{Math.round(slice.pct)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}

/* Memoised exports: stable store slices mean route switches reuse the charts. */
export const SalesTrendCard = memo(SalesTrendCardBase)
export const HourlyCard = memo(HourlyCardBase)
export const TopItemsCard = memo(TopItemsCardBase)
export const CategoryDonutCard = memo(CategoryDonutCardBase)
export const OrderTypeCard = memo(OrderTypeCardBase)
