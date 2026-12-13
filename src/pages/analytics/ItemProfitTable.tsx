/**
 * Per-item net profit explorer (Agent 4).
 * Sortable · searchable · CSV export · margin bars.
 */
import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronsUpDown, Download, Search } from 'lucide-react'
import clsx from 'clsx'
import { formatNum, formatPKR } from '../../lib/format'
import { downloadCsv, rowsToCsv, type ItemRow } from './data'

type SortKey = 'name' | 'categoryName' | 'qty' | 'revenue' | 'cost' | 'profit' | 'margin'
type Dir = 'asc' | 'desc'

/** Never render more than this many rows at once — keeps route switches snappy. */
const PAGE_SIZE = 50

interface Column {
  key: SortKey
  label: string
  align: 'left' | 'right'
  className?: string
}

const COLUMNS: Column[] = [
  { key: 'name', label: 'Item', align: 'left' },
  { key: 'categoryName', label: 'Category', align: 'left', className: 'hidden md:table-cell' },
  { key: 'qty', label: 'Qty', align: 'right' },
  { key: 'revenue', label: 'Revenue', align: 'right' },
  { key: 'cost', label: 'Cost', align: 'right', className: 'hidden lg:table-cell' },
  { key: 'profit', label: 'Net profit', align: 'right' },
  { key: 'margin', label: 'Margin', align: 'right' },
]

export function ItemProfitTable({
  rows,
  period,
  rangeKey,
}: {
  rows: ItemRow[]
  period: string
  rangeKey: string
}) {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('profit')
  const [dir, setDir] = useState<Dir>('desc')
  const [soldOnly, setSoldOnly] = useState(true)
  const [page, setPage] = useState(0)

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = rows.filter((r) => {
      if (soldOnly && r.qty <= 0) return false
      if (!q) return true
      return r.name.toLowerCase().includes(q) || r.categoryName.toLowerCase().includes(q)
    })
    const sorted = [...filtered].sort((a, b) => {
      if (sortKey === 'name' || sortKey === 'categoryName') {
        return a[sortKey].localeCompare(b[sortKey])
      }
      return (a[sortKey] as number) - (b[sortKey] as number)
    })
    return dir === 'asc' ? sorted : sorted.reverse()
  }, [rows, search, sortKey, dir, soldOnly])

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const paged = useMemo(
    () => visible.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE),
    [visible, safePage],
  )

  const totals = useMemo(() => {
    let qty = 0
    let revenue = 0
    let cost = 0
    let profit = 0
    for (const r of visible) {
      qty += r.qty
      revenue += r.revenue
      cost += r.cost
      profit += r.profit
    }
    return { qty, revenue, cost, profit, margin: revenue > 0 ? (profit / revenue) * 100 : 0 }
  }, [visible])

  const sortedLabel = (key: SortKey) => sortKey === key

  const toggleSort = (key: SortKey) => {
    setPage(0)
    if (key === sortKey) {
      setDir((d) => (d === 'desc' ? 'asc' : 'desc'))
      return
    }
    setSortKey(key)
    setDir(key === 'name' || key === 'categoryName' ? 'asc' : 'desc')
  }

  const exportCsv = () => {
    downloadCsv(`tikkapos-item-profit-${period}-${rangeKey}.csv`, rowsToCsv(visible))
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-col gap-2 border-b border-line/60 px-1 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative min-w-0 flex-1 sm:max-w-[240px]">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
            placeholder="Search item or category…"
            className="h-9 w-full rounded-lg border border-line/80 bg-canvas/60 pl-8 pr-3 text-xs text-fg placeholder:text-muted/80 focus:border-orange-400/60 focus:outline-none focus:ring-1 focus:ring-orange-400/40"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSoldOnly((v) => !v)
              setPage(0)
            }}
            aria-pressed={soldOnly}
            className={clsx(
              'inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors',
              soldOnly
                ? 'border-orange-400/50 bg-orange-500/10 text-orange-500 dark:text-orange-300'
                : 'border-line/80 text-muted hover:text-fg',
            )}
          >
            <span
              className={clsx(
                'h-2 w-2 rounded-full',
                soldOnly ? 'bg-orange-400' : 'bg-muted/50',
              )}
            />
            Sold only
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line/80 px-2.5 text-[11px] font-semibold text-fg transition-colors hover:border-emerald-400/50 hover:bg-emerald-500/10 hover:text-emerald-500 dark:hover:text-emerald-300"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      </div>

      <div className="scrollbar-thin mt-2 max-h-[440px] min-h-[200px] overflow-auto rounded-lg">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-xs">
          <thead className="sticky top-0 z-10">
            <tr>
              {COLUMNS.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={clsx(
                    'whitespace-nowrap border-b border-line/70 bg-surface/95 px-2 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-muted backdrop-blur',
                    col.align === 'right' ? 'text-right' : 'text-left',
                    col.className,
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className={clsx(
                      'inline-flex items-center gap-1 transition-colors hover:text-fg',
                      sortedLabel(col.key) && 'text-fg',
                      col.align === 'right' && 'flex-row-reverse',
                    )}
                  >
                    {col.label}
                    {sortedLabel(col.key) ? (
                      dir === 'desc' ? (
                        <ArrowDown className="h-3 w-3 text-orange-400" />
                      ) : (
                        <ArrowUp className="h-3 w-3 text-orange-400" />
                      )
                    ) : (
                      <ChevronsUpDown className="h-3 w-3 opacity-40" />
                    )}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.map((row) => (
              <tr
                key={row.itemId}
                className={clsx(
                  'group transition-colors hover:bg-fg/[0.035]',
                  row.qty <= 0 && 'opacity-55',
                )}
              >
                <td className="border-b border-line/40 px-2 py-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    <span className="max-w-[170px] truncate font-medium text-fg">{row.name}</span>
                  </div>
                </td>
                <td className="hidden border-b border-line/40 px-2 py-2 md:table-cell">
                  <span
                    className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                    style={{ backgroundColor: `${row.color}18`, color: row.color }}
                  >
                    {row.categoryName}
                  </span>
                </td>
                <td className="tabular border-b border-line/40 px-2 py-2 text-right text-fg/90">
                  {formatNum(row.qty)}
                </td>
                <td className="tabular border-b border-line/40 px-2 py-2 text-right text-fg/90">
                  {formatPKR(row.revenue)}
                </td>
                <td className="tabular hidden border-b border-line/40 px-2 py-2 text-right text-muted lg:table-cell">
                  {formatPKR(row.cost)}
                </td>
                <td
                  className={clsx(
                    'tabular border-b border-line/40 px-2 py-2 text-right font-semibold',
                    row.profit >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400',
                  )}
                >
                  {formatPKR(row.profit)}
                </td>
                <td className="border-b border-line/40 px-2 py-2">
                  <div className="flex items-center justify-end gap-2">
                    <span className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-line/70 sm:block">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${Math.max(0, Math.min(100, row.margin))}%`,
                          backgroundColor: marginColor(row.margin),
                        }}
                      />
                    </span>
                    <span
                      className="tabular w-10 text-right font-semibold"
                      style={{ color: marginColor(row.margin) }}
                    >
                      {row.margin.toFixed(1)}%
                    </span>
                  </div>
                </td>
              </tr>
            ))}
            {visible.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-3 py-10 text-center text-xs text-muted">
                  No items match “{search}”.
                </td>
              </tr>
            ) : null}
          </tbody>
          {visible.length > 0 ? (
            <tfoot>
              <tr>
                <td className="sticky bottom-0 border-t border-line/70 bg-surface/95 px-2 py-2.5 text-[10px] font-semibold uppercase tracking-wide text-muted backdrop-blur">
                  {visible.length} items
                </td>
                <td className="sticky bottom-0 hidden border-t border-line/70 bg-surface/95 px-2 py-2.5 md:table-cell" />
                <td className="tabular sticky bottom-0 border-t border-line/70 bg-surface/95 px-2 py-2.5 text-right font-semibold text-fg backdrop-blur">
                  {formatNum(totals.qty)}
                </td>
                <td className="tabular sticky bottom-0 border-t border-line/70 bg-surface/95 px-2 py-2.5 text-right font-semibold text-fg backdrop-blur">
                  {formatPKR(totals.revenue)}
                </td>
                <td className="tabular sticky bottom-0 hidden border-t border-line/70 bg-surface/95 px-2 py-2.5 text-right font-semibold text-muted backdrop-blur lg:table-cell">
                  {formatPKR(totals.cost)}
                </td>
                <td className="tabular sticky bottom-0 border-t border-line/70 bg-surface/95 px-2 py-2.5 text-right font-bold text-emerald-500 backdrop-blur dark:text-emerald-400">
                  {formatPKR(totals.profit)}
                </td>
                <td className="tabular sticky bottom-0 border-t border-line/70 bg-surface/95 px-2 py-2.5 text-right font-bold text-fg backdrop-blur">
                  {totals.margin.toFixed(1)}%
                </td>
              </tr>
            </tfoot>
          ) : null}
        </table>
      </div>

      {pageCount > 1 ? (
        <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[11px] text-muted">
          <span>
            Page {safePage + 1} of {pageCount} · {visible.length} items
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
    </div>
  )
}

export function marginColor(margin: number): string {
  if (margin >= 55) return '#34d399'
  if (margin >= 35) return '#fbbf24'
  if (margin >= 15) return '#fb923c'
  return '#f43f5e'
}
