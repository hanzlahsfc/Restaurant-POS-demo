/**
 * Analytics — owner intelligence (Agent 4).
 * Period toggle → donuts, revenue/profit trend, item profit explorer,
 * best sellers, slow movers and peak-hour heat strip.
 */
import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Percent,
  Receipt,
  RefreshCw,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import clsx from 'clsx'
import { formatNum, formatPKR } from '../../lib/format'
import { Card, ChartCard, Chip, PageHeader, SegmentedToggle, StatCard } from './ui'
import {
  addDays,
  bestSellers,
  categorySlices,
  dayKey,
  downloadCsv,
  heatmapFor,
  itemRows,
  orderTypeSlices,
  paidInRange,
  paymentSlices,
  rangeFor,
  rowsToCsv,
  seriesFor,
  slowMovers,
  startOfDay,
  summarize,
  useAnalyticsData,
  type Period,
} from './data'
import { CategoryMarginChart, Donut, PeakHeatmap, RevenueProfitChart, type MarginRow } from './charts'
import { ItemProfitTable } from './ItemProfitTable'
import { BestSellers, SlowMovers } from './lists'

export default function AnalyticsPage() {
  const data = useAnalyticsData()
  const [now, setNow] = useState(() => new Date())
  const refresh = () => setNow(new Date())
  const [period, setPeriod] = useState<Period>('daily')

  const range = useMemo(() => rangeFor(period, now), [period, now])
  const orders = useMemo(() => paidInRange(data, range.from, range.to), [data, range])
  const summary = useMemo(() => summarize(orders), [orders])

  const previous = useMemo(() => {
    const span = range.to.getTime() - range.from.getTime() + 1
    const prevTo = new Date(range.from.getTime() - 1)
    const prevFrom = new Date(prevTo.getTime() - span)
    return summarize(paidInRange(data, prevFrom, prevTo))
  }, [data, range])

  const rows = useMemo(() => itemRows(data, orders), [data, orders])
  const categories = useMemo(() => categorySlices(rows), [rows])
  const types = useMemo(() => orderTypeSlices(orders).filter((t) => t.value > 0), [orders])
  const payments = useMemo(() => paymentSlices(orders), [orders])
  const series = useMemo(() => seriesFor(orders, period, range.from, range.to), [orders, period, range])
  const best = useMemo(() => bestSellers(rows, 10), [rows])
  const slow = useMemo(() => slowMovers(data, rows, 6), [data, rows])

  const catMargins = useMemo<MarginRow[]>(() => {
    const map = new Map<string, { name: string; color: string; revenue: number; cost: number }>()
    for (const row of rows) {
      if (row.revenue <= 0) continue
      const entry = map.get(row.categoryId) ?? {
        name: row.categoryName,
        color: row.color,
        revenue: 0,
        cost: 0,
      }
      entry.revenue += row.revenue
      entry.cost += row.cost
      map.set(row.categoryId, entry)
    }
    return [...map.values()]
      .map((c) => ({
        name: c.name,
        color: c.color,
        revenue: c.revenue,
        margin: c.revenue > 0 ? ((c.revenue - c.cost) / c.revenue) * 100 : 0,
      }))
      .sort((a, b) => b.margin - a.margin)
  }, [rows])

  /* Heat strip: daily view widens to the last 7 days so patterns are visible. */
  const heat = useMemo(() => {
    const heatFrom = period === 'daily' ? startOfDay(addDays(range.to, -6)) : range.from
    const heatOrders = paidInRange(data, heatFrom, range.to)
    return heatmapFor(heatOrders, heatFrom, range.to)
  }, [data, period, range])

  const delta = (cur: number, prev: number) => {
    if (prev === 0) return cur === 0 ? 0 : 100
    return ((cur - prev) / prev) * 100
  }

  const exportAll = () => {
    downloadCsv(
      `tikkapos-item-profit-${period}-${dayKey(range.to)}.csv`,
      rowsToCsv([...rows].sort((a, b) => b.profit - a.profit)),
    )
  }

  return (
    <div className="space-y-4 pb-10">
      <PageHeader
        title="Analytics"
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-fg">{range.label}</span>
            <span className="text-muted">·</span>
            <span>{formatNum(summary.orders)} paid orders</span>
            <span className="text-muted">·</span>
            <span>{summary.margin.toFixed(1)}% blended margin</span>
          </span>
        }
        actions={
          <>
            <SegmentedToggle<Period>
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'daily', label: 'Daily' },
                { value: 'weekly', label: 'Weekly' },
                { value: 'monthly', label: 'Monthly' },
              ]}
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={refresh}
              title="Refresh from this device"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface/60 text-muted transition-colors hover:border-orange-400/50 hover:text-orange-500"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={exportAll}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface/60 px-3 text-xs font-semibold text-fg transition-colors hover:border-emerald-400/50 hover:bg-emerald-500/10 hover:text-emerald-500 dark:hover:text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </motion.button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Gross sales"
          value={summary.sales}
          icon={<Wallet className="h-4 w-4" />}
          accent="#f97316"
          format={(n) => formatPKR(n)}
          hint={<Delta value={delta(summary.sales, previous.sales)} />}
          delay={0}
        />
        <StatCard
          label="Net profit"
          value={summary.profit}
          icon={<TrendingUp className="h-4 w-4" />}
          accent="#34d399"
          format={(n) => formatPKR(n)}
          hint={
            <span className="inline-flex flex-wrap items-center gap-x-1.5">
              <span className="font-semibold text-emerald-500 dark:text-emerald-400">
                {summary.margin.toFixed(1)}% margin
              </span>
              <Delta value={delta(summary.profit, previous.profit)} />
            </span>
          }
          delay={0.05}
        />
        <StatCard
          label="Orders"
          value={summary.orders}
          icon={<Receipt className="h-4 w-4" />}
          accent="#f59e0b"
          format={(n) => formatNum(Math.round(n))}
          hint={<Delta value={delta(summary.orders, previous.orders)} />}
          delay={0.1}
        />
        <StatCard
          label="Avg bill"
          value={summary.avgBill}
          icon={<Percent className="h-4 w-4" />}
          accent="#38bdf8"
          format={(n) => formatPKR(n)}
          hint={<Delta value={delta(summary.avgBill, previous.avgBill)} />}
          delay={0.15}
        />
      </div>

      {orders.length === 0 ? (
        <Card className="flex flex-wrap items-center gap-3 border-dashed px-4 py-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-orange-500/10 text-orange-400">
            <Receipt className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-fg">No paid orders in this range yet</p>
            <p className="text-[11px] text-muted">
              Ring up a sale or pick another period — category, margin and item breakdowns will fill in
              automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[11px] font-semibold text-fg hover:border-orange-400/50"
          >
            <RefreshCw className="h-3 w-3" /> Refresh
          </button>
        </Card>
      ) : null}

      {/* Row 1 — category donut + revenue vs profit */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <ChartCard
          title="Sales by category"
          subtitle={`${range.label} · ${formatPKR(summary.sales)} in food sales`}
          action={<Chip color="#f97316">Donut</Chip>}
          className="xl:col-span-7"
          delay={0.08}
        >
          <div className="flex min-h-[300px] items-center">
            <Donut
              slices={categories}
              centerTitle="Total sales"
              centerSub={`${formatNum(summary.itemsSold)} items`}
              size={290}
              thickness={30}
              legend="right"
            />
          </div>
        </ChartCard>

        <ChartCard
          title="Revenue vs net profit"
          subtitle={
            period === 'daily'
              ? 'Hourly mix for today'
              : period === 'weekly'
                ? 'Day by day this week'
                : 'Day by day this month'
          }
          className="xl:col-span-5"
          delay={0.14}
        >
          <RevenueProfitChart series={series} />
        </ChartCard>
      </div>

      {/* Row 2 — order type, payments, category margins */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <ChartCard
          title="Sales by order type"
          subtitle="Where revenue comes from"
          className="xl:col-span-3"
          delay={0.16}
        >
          <Donut
            slices={types}
            centerTitle="Order sales"
            centerSub={`${formatNum(summary.orders)} bills`}
            size={196}
            thickness={24}
            legend="below"
          />
          <p className="mt-1 px-1 text-[10px] text-muted">
            {types[0]
              ? `${types[0].name} leads with ${types[0].pct.toFixed(0)}% of sales`
              : 'No paid orders yet'}
          </p>
        </ChartCard>

        <ChartCard
          title="Payment methods"
          subtitle="Tender split"
          className="xl:col-span-3"
          delay={0.2}
        >
          <Donut
            slices={payments}
            centerTitle="Collected"
            centerSub={`${payments.length} methods`}
            size={176}
            thickness={22}
            legend="below"
          />
          <p className="mt-1 px-1 text-[10px] text-muted">
            {payments[0]
              ? `${payments[0].name} covers ${payments[0].pct.toFixed(0)}% of collections`
              : 'No payments yet'}
          </p>
        </ChartCard>

        <ChartCard
          title="Category margin"
          subtitle="Net margin after food cost"
          className="xl:col-span-6"
          delay={0.24}
        >
          <CategoryMarginChart data={catMargins} height={300} />
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 px-2 text-[10px] text-muted">
            {catMargins.map((c) => (
              <span key={c.name} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: c.color }} />
                {c.name}
                <span className="font-semibold text-fg">{c.margin.toFixed(1)}%</span>
              </span>
            ))}
          </div>
          {catMargins.length > 1 ? (
            <p className="mt-1.5 px-2 text-[10px] text-muted">
              Best margin{' '}
              <span className="font-semibold text-emerald-500 dark:text-emerald-400">
                {catMargins[0].name} {catMargins[0].margin.toFixed(1)}%
              </span>{' '}
              · thinnest{' '}
              <span className="font-semibold text-rose-500 dark:text-rose-400">
                {catMargins[catMargins.length - 1].name}{' '}
                {catMargins[catMargins.length - 1].margin.toFixed(1)}%
              </span>
            </p>
          ) : null}
        </ChartCard>
      </div>

      {/* Row 3 — item profit explorer + best sellers */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <ChartCard
          title="Per-item net profit"
          subtitle="Revenue − food cost · sort, search, export"
          action={<Chip color="#34d399">{rows.length} menu items</Chip>}
          className="xl:col-span-8"
          delay={0.26}
        >
          <ItemProfitTable rows={rows} period={period} rangeKey={dayKey(range.to)} />
        </ChartCard>

        <ChartCard
          title="Best sellers"
          subtitle="Top 10 by units sold"
          className="xl:col-span-4"
          delay={0.3}
        >
          <BestSellers rows={best} />
        </ChartCard>
      </div>

      {/* Row 4 — slow movers + peak hours */}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <ChartCard
          title="Slow movers"
          subtitle="Weakest menu items this period"
          className="xl:col-span-5"
          delay={0.32}
        >
          <SlowMovers rows={slow} />
        </ChartCard>

        <ChartCard
          title="Peak hours"
          subtitle={
            period === 'daily'
              ? 'Hour × day · last 7 days'
              : `Hour × day · ${range.label}`
          }
          className="xl:col-span-7"
          delay={0.36}
        >
          <PeakHeatmap heat={heat} />
        </ChartCard>
      </div>

      <Card className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] text-muted">
          Paid orders only. Profit = revenue − food cost (delivery and tax excluded).
          Latest refresh uses live data from this device.
        </p>
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Profit
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
            Loss
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
            Revenue
          </span>
        </div>
      </Card>
    </div>
  )
}

function Delta({ value }: { value: number }) {
  const up = value >= 0
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-0.5 text-[11px] font-semibold',
        up ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400',
      )}
    >
      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {Math.abs(value).toFixed(1)}%
      <span className="ml-0.5 font-normal text-muted">vs prev</span>
    </span>
  )
}
