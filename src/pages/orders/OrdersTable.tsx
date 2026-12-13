import { ChevronRight, ReceiptText } from 'lucide-react'
import type { Order } from '../../lib/types'
import { cn } from '../../components/ui/cn'
import { formatDate, formatPKR, formatTime } from '../../lib/format'
import { CashierChip, PaymentBadges, StatusPill, TypeGlyph } from './OrderBits'
import { TYPE_LABELS, itemCount, shortItemSummary } from './orderUtils'

export interface OrdersTableProps {
  orders: Order[]
  todayKey: string
  tableName: (id?: string) => string
  cashierName: (id: string) => string
  onSelect: (id: string) => void
}

function secondaryFor(order: Order, tableName: (id?: string) => string): string {
  if (order.type === 'dine-in') return tableName(order.tableId) || 'No table'
  if (order.type === 'delivery') return order.customer?.name || 'Delivery'
  return order.customer?.name || ''
}

function createdLabel(order: Order, todayKey: string): string {
  if (order.createdAt.slice(0, 10) === todayKey) return formatTime(order.createdAt)
  return formatDate(order.createdAt, 'short')
}

/** Desktop table — one row per bill, everything scannable at a glance. */
export function OrdersTable({
  orders,
  todayKey,
  tableName,
  cashierName,
  onSelect,
}: OrdersTableProps) {
  return (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-line/70 bg-fg/[0.025] dark:bg-white/[0.025]">
            <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
              Order
            </th>
            <th className="px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
              Time
            </th>
            <th className="px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
              Type
            </th>
            <th className="hidden px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.07em] text-muted lg:table-cell">
              Cashier
            </th>
            <th className="hidden px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.07em] text-muted xl:table-cell">
              Items
            </th>
            <th className="px-3 py-2.5 text-right text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
              Total
            </th>
            <th className="hidden px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.07em] text-muted lg:table-cell">
              Payment
            </th>
            <th className="px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
              Status
            </th>
            <th className="w-8 px-2 py-2.5" aria-label="Open" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line/50">
          {orders.map((order) => {
            const voided = order.status === 'voided'
            const secondary = secondaryFor(order, tableName)
            return (
              <tr
                key={order.id}
                tabIndex={0}
                role="button"
                aria-label={`Open bill ${order.orderNo}`}
                onClick={() => onSelect(order.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    onSelect(order.id)
                  }
                }}
                className={cn(
                  'group cursor-pointer outline-none transition-colors',
                  'hover:bg-orange-500/[0.055] focus-visible:bg-orange-500/[0.07] dark:hover:bg-white/[0.035]',
                  voided && 'opacity-60',
                )}
              >
                <td className="whitespace-nowrap px-4 py-3">
                  <span
                    className={cn(
                      'font-mono text-[13px] font-semibold tracking-tight text-fg',
                      voided && 'text-rose-500/80 line-through decoration-rose-500/60',
                    )}
                  >
                    {order.orderNo}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">
                  {createdLabel(order, todayKey)}
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2.5">
                    <TypeGlyph type={order.type} className="h-7 w-7" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-fg">{TYPE_LABELS[order.type]}</p>
                      {secondary && (
                        <p className="max-w-[9rem] truncate text-[11px] text-muted">{secondary}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="hidden whitespace-nowrap px-3 py-3 lg:table-cell">
                  <CashierChip name={cashierName(order.cashierId)} />
                </td>
                <td className="hidden px-3 py-3 xl:table-cell">
                  <p className="text-xs text-fg/85">
                    {itemCount(order)} <span className="text-muted">items</span>
                  </p>
                  <p className="max-w-[13rem] truncate text-[11px] text-muted">
                    {shortItemSummary(order)}
                  </p>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-right">
                  <span
                    className={cn(
                      'text-sm font-semibold tabular-nums text-fg',
                      voided && 'text-rose-500/80 line-through decoration-rose-500/60',
                    )}
                  >
                    {formatPKR(order.total)}
                  </span>
                  {order.discount > 0 && !voided && (
                    <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      −{formatPKR(order.discount)} disc.
                    </p>
                  )}
                </td>
                <td className="hidden px-3 py-3 lg:table-cell">
                  <PaymentBadges payments={order.payments} />
                </td>
                <td className="whitespace-nowrap px-3 py-3">
                  <StatusPill status={order.status} />
                </td>
                <td className="px-2 py-3 text-right">
                  <ChevronRight className="ml-auto h-4 w-4 text-muted/50 transition-transform group-hover:translate-x-0.5 group-hover:text-orange-500" />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Mobile card list — the same information, thumb-friendly. */
export function OrderCards({
  orders,
  todayKey,
  tableName,
  cashierName,
  onSelect,
}: OrdersTableProps) {
  return (
    <ul className="divide-y divide-line/50 md:hidden">
      {orders.map((order) => {
        const voided = order.status === 'voided'
        const secondary = secondaryFor(order, tableName)
        return (
          <li key={order.id}>
            <button
              type="button"
              onClick={() => onSelect(order.id)}
              className={cn(
                'flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors active:bg-orange-500/[0.07]',
                voided && 'opacity-60',
              )}
            >
              <TypeGlyph type={order.type} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'font-mono text-[13px] font-semibold text-fg',
                      voided && 'text-rose-500/80 line-through decoration-rose-500/60',
                    )}
                  >
                    {order.orderNo}
                  </span>
                  <span
                    className={cn(
                      'shrink-0 text-sm font-semibold tabular-nums text-fg',
                      voided && 'text-rose-500/80 line-through decoration-rose-500/60',
                    )}
                  >
                    {formatPKR(order.total)}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
                  <span>{TYPE_LABELS[order.type]}</span>
                  {secondary && (
                    <>
                      <span aria-hidden>·</span>
                      <span className="truncate">{secondary}</span>
                    </>
                  )}
                  <span aria-hidden>·</span>
                  <span className="shrink-0">{createdLabel(order, todayKey)}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <StatusPill status={order.status} />
                  <PaymentBadges payments={order.payments} max={2} />
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-muted">
                    <ReceiptText className="h-3 w-3" aria-hidden />
                    {itemCount(order)} items · {cashierName(order.cashierId).split(' ')[0]}
                  </span>
                </div>
              </div>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
