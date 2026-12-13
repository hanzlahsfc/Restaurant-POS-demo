/**
 * Reports — period performance, order mix, shift reconciliation and logs.
 *
 * Perf notes (Agent 6):
 *  - Reads narrow, memo-friendly store slices via `useData()` (shallow compare).
 *  - Every derivation is `useMemo`-keyed on the stable store slices.
 *  - Log tables paginate at 50 rows, so a 45-day audit trail never renders at
 *    once. There is no timer on this page.
 */
import { useMemo, useState } from 'react'
import { Download, Percent, ReceiptText, TrendingUp, Wallet } from 'lucide-react'
import clsx from 'clsx'
import { Badge, Card, PageHeader, SegmentedToggle, Tabs } from '../../components/ui'
import { formatDate, formatDateTime, formatNum, formatPKR } from '../../lib/format'
import { periodTable, type Period } from '../../lib/analytics'
import { useData } from '../../lib/store'
import {
  actionLabel,
  allShiftMetrics,
  auditRows,
  drawerRows,
  downloadCsv,
  DRAWER_REASON_LABELS,
  inBounds,
  LOG_RANGE_LABELS,
  logBounds,
  marginTone,
  orderTypesByPeriod,
  PERIOD_COUNTS,
  PERIOD_LABELS,
  shortId,
  slug,
  voidRows,
  type LogRange,
} from './data'

const PAGE_SIZE = 50

type LogTab = 'drawer' | 'voids' | 'audit'

const LOG_TABS: Array<{ id: LogTab; label: string }> = [
  { id: 'drawer', label: 'Drawer' },
  { id: 'voids', label: 'Voids' },
  { id: 'audit', label: 'Audit trail' },
]

const marginClass = (tone: 'good' | 'warn' | 'bad') =>
  tone === 'good'
    ? 'text-emerald-600 dark:text-emerald-400'
    : tone === 'warn'
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-rose-600 dark:text-rose-400'

export default function ReportsPage() {
  const data = useData()
  const [now] = useState(() => new Date())
  const [period, setPeriod] = useState<Period>('daily')
  const [logTab, setLogTab] = useState<LogTab>('drawer')
  const [logRange, setLogRange] = useState<LogRange>('7d')
  const [page, setPage] = useState(0)

  const periods = useMemo(
    () => periodTable(data, period, PERIOD_COUNTS[period]),
    [data, period],
  )
  const totals = useMemo(
    () =>
      periods.reduce(
        (acc, row) => {
          acc.orders += row.orders
          acc.gross += row.gross
          acc.discounts += row.discounts
          acc.cost += row.cost
          acc.profit += row.profit
          return acc
        },
        { orders: 0, gross: 0, discounts: 0, cost: 0, profit: 0 },
      ),
    [periods],
  )
  const totalsMargin = totals.gross > 0 ? (totals.profit / totals.gross) * 100 : 0

  const typeRows = useMemo(
    () => orderTypesByPeriod(data, period, PERIOD_COUNTS[period], now),
    [data, period, now],
  )

  const shifts = useMemo(() => allShiftMetrics(data).slice(0, PAGE_SIZE), [data])

  const bounds = useMemo(() => logBounds(logRange, now), [logRange, now])
  const drawer = useMemo(
    () =>
      logTab === 'drawer'
        ? drawerRows(data).filter((row) => inBounds(row.event.createdAt, bounds.from, bounds.to))
        : [],
    [data, logTab, bounds],
  )
  const voids = useMemo(
    () =>
      logTab === 'voids'
        ? voidRows(data).filter((row) => inBounds(row.entry.createdAt, bounds.from, bounds.to))
        : [],
    [data, logTab, bounds],
  )
  const audit = useMemo(
    () =>
      logTab === 'audit'
        ? auditRows(data).filter((row) => inBounds(row.entry.createdAt, bounds.from, bounds.to))
        : [],
    [data, logTab, bounds],
  )

  const logCount = logTab === 'drawer' ? drawer.length : logTab === 'voids' ? voids.length : audit.length
  const pageCount = Math.max(1, Math.ceil(logCount / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const from = safePage * PAGE_SIZE
  const to = from + PAGE_SIZE
  const pagedDrawer = useMemo(() => drawer.slice(from, to), [drawer, from, to])
  const pagedVoids = useMemo(() => voids.slice(from, to), [voids, from, to])
  const pagedAudit = useMemo(() => audit.slice(from, to), [audit, from, to])

  const selectTab = (tab: LogTab) => {
    setLogTab(tab)
    setPage(0)
  }
  const selectRange = (range: LogRange) => {
    setLogRange(range)
    setPage(0)
  }

  const exportPeriods = () => {
    downloadCsv(`tikkapos-reports-${period}-${slug(PERIOD_LABELS[period])}.csv`, [
      ['Period', 'Orders', 'Gross', 'Discounts', 'Food cost', 'Net profit', 'Margin %'],
      ...periods.map((row) => [
        row.label,
        row.orders,
        Math.round(row.gross),
        Math.round(row.discounts),
        Math.round(row.cost),
        Math.round(row.profit),
        row.margin.toFixed(1),
      ]),
    ])
  }

  const exportLog = () => {
    if (logTab === 'drawer') {
      downloadCsv(`tikkapos-drawer-${logRange}.csv`, [
        ['When', 'User', 'Reason', 'Order', 'Shift', 'Note'],
        ...drawer.map((row) => [
          row.event.createdAt,
          row.user,
          DRAWER_REASON_LABELS[row.event.reason],
          row.orderNo,
          row.shiftShort,
          row.event.note ?? '',
        ]),
      ])
    } else if (logTab === 'voids') {
      downloadCsv(`tikkapos-voids-${logRange}.csv`, [
        ['When', 'Order', 'Requested by', 'Approved by', 'Reason', 'Amount'],
        ...voids.map((row) => [
          row.entry.createdAt,
          row.entry.orderNo,
          row.requestedByName,
          row.approvedByName,
          row.entry.reason,
          row.entry.amount,
        ]),
      ])
    } else {
      downloadCsv(`tikkapos-audit-${logRange}.csv`, [
        ['When', 'User', 'Action', 'Details'],
        ...audit.map((row) => [row.entry.createdAt, row.user, actionLabel(row.entry.action), row.entry.details]),
      ])
    }
  }

  return (
    <div className="space-y-4 pb-10">
      <PageHeader
        eyebrow="Back office"
        title="Reports"
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium text-fg">
              {PERIOD_LABELS[period]} · last {PERIOD_COUNTS[period]}
            </span>
            <span className="text-muted">·</span>
            <span>{formatNum(totals.orders)} paid orders</span>
            <span className="text-muted">·</span>
            <span>{totalsMargin.toFixed(1)}% blended margin</span>
          </span>
        }
        actions={
          <>
            <SegmentedToggle
              size="sm"
              value={period}
              onChange={(value) => setPeriod(value as Period)}
              options={[
                { value: 'daily', label: 'Daily' },
                { value: 'weekly', label: 'Weekly' },
                { value: 'monthly', label: 'Monthly' },
              ]}
              className="w-[210px]"
            />
            <button
              type="button"
              onClick={exportPeriods}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface/60 px-3 text-xs font-semibold text-fg transition-colors hover:border-emerald-400/50 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Gross sales" value={formatPKR(totals.gross)} icon={<Wallet className="h-4 w-4" />} tone="#f97316" />
        <Stat label="Net profit" value={formatPKR(totals.profit)} icon={<TrendingUp className="h-4 w-4" />} tone="#34d399" />
        <Stat
          label="Discounts"
          value={formatPKR(totals.discounts)}
          icon={<Percent className="h-4 w-4" />}
          tone="#f59e0b"
        />
        <Stat label="Orders" value={formatNum(totals.orders)} icon={<ReceiptText className="h-4 w-4" />} tone="#38bdf8" />
      </div>

      <Card flush className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-4 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-fg">
              {PERIOD_LABELS[period]} performance
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">
              Gross − discounts − food cost · {periods.length} periods
            </p>
          </div>
          <Badge tone="orange">{formatPKR(totals.profit)} profit</Badge>
        </div>
        <div className="scrollbar-thin max-h-[480px] overflow-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-xs">
            <thead className="sticky top-0 z-10">
              <tr>
                {['Period', 'Orders', 'Gross', 'Discounts', 'Food cost', 'Net profit', 'Margin'].map(
                  (label, i) => (
                    <th
                      key={label}
                      className={clsx(
                        'whitespace-nowrap border-b border-line/70 bg-surface/95 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-muted backdrop-blur',
                        i === 0 ? 'text-left' : 'text-right',
                      )}
                    >
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {periods.map((row) => {
                const tone = marginTone(row.margin)
                return (
                  <tr key={row.key} className="transition-colors hover:bg-fg/[0.035]">
                    <td className="border-b border-line/40 px-3 py-2 font-medium text-fg">{row.label}</td>
                    <td className="tabular border-b border-line/40 px-3 py-2 text-right text-fg/90">
                      {formatNum(row.orders)}
                    </td>
                    <td className="tabular border-b border-line/40 px-3 py-2 text-right text-fg/90">
                      {formatPKR(row.gross)}
                    </td>
                    <td className="tabular border-b border-line/40 px-3 py-2 text-right text-muted">
                      {formatPKR(row.discounts)}
                    </td>
                    <td className="tabular border-b border-line/40 px-3 py-2 text-right text-muted">
                      {formatPKR(row.cost)}
                    </td>
                    <td
                      className={clsx(
                        'tabular border-b border-line/40 px-3 py-2 text-right font-semibold',
                        row.profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400',
                      )}
                    >
                      {formatPKR(row.profit)}
                    </td>
                    <td
                      className={clsx(
                        'tabular border-b border-line/40 px-3 py-2 text-right font-semibold',
                        marginClass(tone),
                      )}
                    >
                      {row.margin.toFixed(1)}%
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        <Card flush className="overflow-hidden">
          <div className="px-4 pb-2 pt-4 sm:px-5">
            <h2 className="text-sm font-semibold tracking-tight text-fg">Order mix</h2>
            <p className="mt-0.5 text-[11px] text-muted">Revenue by order type per {period.slice(0, -2)}</p>
          </div>
          <div className="scrollbar-thin max-h-[420px] overflow-auto">
            <table className="w-full min-w-[560px] border-separate border-spacing-0 text-xs">
              <thead className="sticky top-0 z-10">
                <tr>
                  {['Period', 'Dine-in', 'Takeaway', 'Delivery', 'Orders'].map((label, i) => (
                    <th
                      key={label}
                      className={clsx(
                        'whitespace-nowrap border-b border-line/70 bg-surface/95 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-muted backdrop-blur',
                        i === 0 ? 'text-left' : 'text-right',
                      )}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {typeRows.map((row) => (
                  <tr key={row.key} className="transition-colors hover:bg-fg/[0.035]">
                    <td className="border-b border-line/40 px-3 py-2 font-medium text-fg">{row.label}</td>
                    <td className="tabular border-b border-line/40 px-3 py-2 text-right text-fg/90">
                      {formatPKR(row.dineIn.sales)}
                    </td>
                    <td className="tabular border-b border-line/40 px-3 py-2 text-right text-fg/90">
                      {formatPKR(row.takeaway.sales)}
                    </td>
                    <td className="tabular border-b border-line/40 px-3 py-2 text-right text-fg/90">
                      {formatPKR(row.delivery.sales)}
                    </td>
                    <td className="tabular border-b border-line/40 px-3 py-2 text-right text-muted">
                      {formatNum(row.orders)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card flush className="overflow-hidden">
          <div className="px-4 pb-2 pt-4 sm:px-5">
            <h2 className="text-sm font-semibold tracking-tight text-fg">Shift reconciliation</h2>
            <p className="mt-0.5 text-[11px] text-muted">Expected vs counted cash · newest {shifts.length}</p>
          </div>
          <div className="scrollbar-thin max-h-[420px] overflow-auto">
            <table className="w-full min-w-[600px] border-separate border-spacing-0 text-xs">
              <thead className="sticky top-0 z-10">
                <tr>
                  {['Shift', 'Cashier', 'Orders', 'Expected', 'Counted', 'Diff'].map((label, i) => (
                    <th
                      key={label}
                      className={clsx(
                        'whitespace-nowrap border-b border-line/70 bg-surface/95 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-muted backdrop-blur',
                        i < 2 ? 'text-left' : 'text-right',
                      )}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shifts.map((row) => {
                  const diff = row.difference
                  return (
                    <tr key={row.shift.id} className="transition-colors hover:bg-fg/[0.035]">
                      <td className="border-b border-line/40 px-3 py-2 font-medium text-fg">
                        {formatDate(row.shift.openedAt, 'short')}
                        <span className="ml-1 text-[10px] text-muted">{shortId(row.shift.id)}</span>
                      </td>
                      <td className="border-b border-line/40 px-3 py-2 text-fg/90">{row.cashierName}</td>
                      <td className="tabular border-b border-line/40 px-3 py-2 text-right text-muted">
                        {formatNum(row.orders)}
                      </td>
                      <td className="tabular border-b border-line/40 px-3 py-2 text-right text-fg/90">
                        {formatPKR(row.expected)}
                      </td>
                      <td className="tabular border-b border-line/40 px-3 py-2 text-right text-fg/90">
                        {typeof row.counted === 'number' ? formatPKR(row.counted) : '—'}
                      </td>
                      <td
                        className={clsx(
                          'tabular border-b border-line/40 px-3 py-2 text-right font-semibold',
                          typeof diff !== 'number'
                            ? 'text-muted'
                            : Math.abs(diff) < 1
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : diff > 0
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400',
                        )}
                      >
                        {typeof diff === 'number' ? `${diff > 0 ? '+' : ''}${formatPKR(diff)}` : 'open'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card flush className="overflow-hidden">
        <div className="flex flex-col gap-3 px-4 pt-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold tracking-tight text-fg">Activity logs</h2>
            <p className="mt-0.5 text-[11px] text-muted">
              {formatNum(logCount)} records · {LOG_RANGE_LABELS[logRange]} · showing at most {PAGE_SIZE}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedToggle
              size="sm"
              value={logRange}
              onChange={(value) => selectRange(value as LogRange)}
              options={[
                { value: 'today', label: 'Today' },
                { value: '7d', label: '7d' },
                { value: '30d', label: '30d' },
                { value: 'all', label: 'All' },
              ]}
              className="w-[220px]"
            />
            <button
              type="button"
              onClick={exportLog}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface/60 px-3 text-xs font-semibold text-fg transition-colors hover:border-emerald-400/50 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5">
          <Tabs
            tabs={LOG_TABS}
            value={logTab}
            onChange={(id) => selectTab(id as LogTab)}
            className="mt-2"
          />
        </div>

        <div className="scrollbar-thin max-h-[480px] overflow-auto">
          {logTab === 'drawer' ? (
            <table className="w-full min-w-[680px] border-separate border-spacing-0 text-xs">
              <LogHead labels={['When', 'User', 'Reason', 'Order', 'Shift', 'Note']} />
              <tbody>
                {pagedDrawer.map((row) => (
                  <tr key={row.event.id} className="transition-colors hover:bg-fg/[0.035]">
                    <LogCell className="text-fg/90">{formatDateTime(row.event.createdAt)}</LogCell>
                    <LogCell>{row.user}</LogCell>
                    <LogCell>
                      <Badge tone={row.event.reason === 'sale' ? 'green' : 'amber'}>
                        {DRAWER_REASON_LABELS[row.event.reason]}
                      </Badge>
                    </LogCell>
                    <LogCell className="text-fg/90">{row.orderNo}</LogCell>
                    <LogCell className="text-muted">{row.shiftShort}</LogCell>
                    <LogCell className="text-muted">{row.event.note ?? '—'}</LogCell>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}

          {logTab === 'voids' ? (
            <table className="w-full min-w-[680px] border-separate border-spacing-0 text-xs">
              <LogHead labels={['When', 'Order', 'Requested by', 'Approved by', 'Reason', 'Amount']} />
              <tbody>
                {pagedVoids.map((row) => (
                  <tr key={row.entry.id} className="transition-colors hover:bg-fg/[0.035]">
                    <LogCell className="text-fg/90">{formatDateTime(row.entry.createdAt)}</LogCell>
                    <LogCell className="text-fg/90">{row.entry.orderNo}</LogCell>
                    <LogCell>{row.requestedByName}</LogCell>
                    <LogCell>{row.approvedByName}</LogCell>
                    <LogCell className="text-muted">{row.entry.reason}</LogCell>
                    <LogCell className="tabular text-right font-semibold text-rose-600 dark:text-rose-400">
                      {formatPKR(row.entry.amount)}
                    </LogCell>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}

          {logTab === 'audit' ? (
            <table className="w-full min-w-[680px] border-separate border-spacing-0 text-xs">
              <LogHead labels={['When', 'User', 'Action', 'Details']} />
              <tbody>
                {pagedAudit.map((row) => (
                  <tr key={row.entry.id} className="transition-colors hover:bg-fg/[0.035]">
                    <LogCell className="text-fg/90">{formatDateTime(row.entry.createdAt)}</LogCell>
                    <LogCell>{row.user}</LogCell>
                    <LogCell>
                      <Badge tone="gray">{actionLabel(row.entry.action)}</Badge>
                    </LogCell>
                    <LogCell className="text-muted">{row.entry.details}</LogCell>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}

          {logCount === 0 ? (
            <p className="px-4 py-10 text-center text-xs text-muted">
              No {LOG_TABS.find((tab) => tab.id === logTab)?.label.toLowerCase()} records in this range.
            </p>
          ) : null}
        </div>

        {pageCount > 1 ? (
          <div className="flex items-center justify-between gap-2 border-t border-line/60 px-4 py-2.5 text-[11px] text-muted sm:px-5">
            <span>
              Page {safePage + 1} of {pageCount}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={safePage === 0}
                className="rounded-lg border border-line/80 px-2 py-1 font-semibold text-fg transition-colors hover:border-orange-400/50 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
                disabled={safePage >= pageCount - 1}
                className="rounded-lg border border-line/80 px-2 py-1 font-semibold text-fg transition-colors hover:border-orange-400/50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        ) : null}
      </Card>

      <p className="px-1 text-center text-[10px] text-muted">
        TikkaPOS reports · paid orders only · delivery and tax excluded from profit
      </p>
    </div>
  )
}

function Stat({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value: string
  icon: React.ReactNode
  tone: string
}) {
  return (
    <Card className="relative overflow-hidden p-4">
      <div
        className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full opacity-25 blur-2xl"
        style={{ backgroundColor: tone }}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</span>
        <span
          className="grid h-8 w-8 place-items-center rounded-lg"
          style={{ backgroundColor: `${tone}1f`, color: tone }}
        >
          {icon}
        </span>
      </div>
      <div className="tabular mt-2 text-lg font-bold text-fg md:text-xl">{value}</div>
    </Card>
  )
}

function LogHead({ labels }: { labels: string[] }) {
  return (
    <thead className="sticky top-0 z-10">
      <tr>
        {labels.map((label, i) => (
          <th
            key={label}
            className={clsx(
              'whitespace-nowrap border-b border-line/70 bg-surface/95 px-3 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-muted backdrop-blur',
              i === labels.length - 1 && label === 'Amount' ? 'text-right' : 'text-left',
            )}
          >
            {label}
          </th>
        ))}
      </tr>
    </thead>
  )
}

function LogCell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <td className={clsx('border-b border-line/40 px-3 py-2 align-middle', className)}>{children}</td>
  )
}
