import { memo, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  Bike,
  Clock3,
  DoorOpen,
  PackageSearch,
  ReceiptText,
  ShoppingBag,
  Table2,
  Users,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '../../components/ui'
import { formatPKR, formatTime, initials, timeAgo, unitLabel } from '../../lib/format'
import type { CashierOnDuty, Order, OrderType, StockItem, TableStatus } from './dashTypes'
import { ListEmpty, MiniBar, MoreLink, Panel } from './DashBits'

function orderAmount(o: Order): number {
  const sub = o.lines.reduce((s, l) => s + l.price * l.qty, 0)
  return Math.max(0, sub - (o.discount || 0) + (o.deliveryCharge || 0))
}

const TYPE_META: Record<OrderType, { label: string; icon: LucideIcon }> = {
  'dine-in': { label: 'Dine-in', icon: UtensilsCrossed },
  takeaway: { label: 'Takeaway', icon: ShoppingBag },
  delivery: { label: 'Delivery', icon: Bike },
}

const AREA_TONE: Record<string, string> = {
  'Main Hall': 'text-orange-500',
  'Family Hall': 'text-amber-500',
  Outdoor: 'text-emerald-500',
}

/* ------------------------------------------------------------------ */
/* Live tables                                                         */
/* ------------------------------------------------------------------ */

function LiveTablesPanelBase({
  tables,
  now,
  delay = 0,
}: {
  tables: TableStatus[]
  now: Date
  delay?: number
}) {
  const { occupied, running } = useMemo(() => {
    const seated = tables
      .filter((t): t is TableStatus & { order: Order } => Boolean(t.order))
      .sort((a, b) => +new Date(b.order.createdAt) - +new Date(a.order.createdAt))
    return { occupied: seated, running: seated.reduce((s, t) => s + orderAmount(t.order), 0) }
  }, [tables])

  return (
    <Panel
      title="Running Tables"
      subtitle={`${occupied.length} of ${tables.length} tables seated · ${formatPKR(running)} running`}
      icon={Table2}
      accent="orange"
      delay={delay}
      className="lg:col-span-4"
      action={<MoreLink to="/tables" label="Floor" />}
    >
      {occupied.length === 0 ? (
        <ListEmpty text="No tables seated right now. Open the floor to start a dine-in order." />
      ) : (
        <ul className="space-y-1.5">
          {occupied.slice(0, 5).map(({ table, order }) => {
            const mins = Math.max(0, Math.round((now.getTime() - +new Date(order.createdAt)) / 60_000))
            return (
              <li key={table.id}>
                <Link
                  to="/tables"
                  className="flex items-center gap-3 rounded-xl border border-transparent px-2 py-1.5 transition-colors hover:border-orange-500/20 hover:bg-orange-500/[0.05]"
                >
                  <span className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg border border-line/70 bg-fg/[0.03]">
                    <span className="text-[11px] font-bold leading-none text-fg">{table.name}</span>
                    <span className="mt-0.5 text-[8px] uppercase leading-none text-muted">{table.area.split(' ')[0]}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-fg">
                      <span className={AREA_TONE[table.area] ?? 'text-muted'}>{table.area}</span>
                      {order.guests ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-normal text-muted">
                          <Users className="h-3 w-3" /> {order.guests}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 text-[10px] text-muted">
                      <Clock3 className="h-3 w-3" /> {mins}m · {order.orderNo}
                    </span>
                  </span>
                  <span className="tabular shrink-0 text-xs font-bold text-orange-500">{formatPKR(orderAmount(order))}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/* Active deliveries                                                   */
/* ------------------------------------------------------------------ */

const DELIVERY_TONE = {
  preparing: { tone: 'amber' as const, label: 'Preparing' },
  out: { tone: 'blue' as const, label: 'On the way' },
  delivered: { tone: 'green' as const, label: 'Delivered' },
}

function DeliveriesPanelBase({
  orders,
  riderName,
  delay = 0,
}: {
  orders: Order[]
  riderName: (id?: string) => string
  delay?: number
}) {
  return (
    <Panel
      title="Active Deliveries"
      subtitle={`${orders.length} out for delivery`}
      icon={Bike}
      accent="blue"
      delay={delay}
      className="lg:col-span-4"
      action={<MoreLink to="/delivery" label="Track" />}
    >
      {orders.length === 0 ? (
        <ListEmpty text="All deliveries are done. New delivery orders will appear here live." />
      ) : (
        <ul className="space-y-1.5">
          {orders.slice(0, 4).map((order) => {
            const status = DELIVERY_TONE[order.deliveryStatus ?? 'preparing']
            return (
              <li key={order.id}>
                <Link
                  to="/delivery"
                  className="block rounded-xl border border-transparent px-2 py-1.5 transition-colors hover:border-sky-500/20 hover:bg-sky-500/[0.05]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-fg">
                      <Bike className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                      <span className="truncate">{order.orderNo}</span>
                      <span className="truncate text-[10px] font-normal text-muted">· {riderName(order.riderId)}</span>
                    </span>
                    <Badge tone={status.tone} dot>{status.label}</Badge>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 pl-5">
                    <span className="truncate text-[10px] text-muted">
                      {order.customer?.name ?? 'Walk-in'} · {order.customer?.address ?? '—'}
                    </span>
                    <span className="tabular shrink-0 text-xs font-bold text-fg">{formatPKR(order.total || orderAmount(order))}</span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/* Recent orders                                                       */
/* ------------------------------------------------------------------ */

function RecentOrdersPanelBase({ orders, delay = 0 }: { orders: Order[]; delay?: number }) {
  return (
    <Panel
      title="Recent Orders"
      subtitle="Newest activity across the counter"
      icon={ReceiptText}
      accent="violet"
      delay={delay}
      className="lg:col-span-4"
      action={<MoreLink to="/orders" label="All" />}
    >
      {orders.length === 0 ? (
        <ListEmpty text="No orders yet. Ring up a sale on the POS and it shows here instantly." />
      ) : (
        <ul className="space-y-1">
          {orders.slice(0, 5).map((order) => {
            const meta = TYPE_META[order.type]
            const Icon = meta.icon
            return (
              <li key={order.id}>
                <Link
                  to="/orders"
                  className="flex items-center gap-2.5 rounded-xl border border-transparent px-2 py-1.5 transition-colors hover:border-violet-500/20 hover:bg-violet-500/[0.05]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-fg/[0.04] text-muted">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-fg">
                      <span className="truncate">{order.orderNo}</span>
                      {order.status === 'open' ? (
                        <Badge tone="amber">Open</Badge>
                      ) : (
                        <Badge tone="green">Paid</Badge>
                      )}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-muted">
                      {meta.label} · {timeAgo(order.paidAt ?? order.createdAt)}
                    </span>
                  </span>
                  <span className="tabular shrink-0 text-xs font-bold text-fg">
                    {formatPKR(order.total || orderAmount(order))}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/* Low stock                                                           */
/* ------------------------------------------------------------------ */

function LowStockPanelBase({ items, delay = 0 }: { items: StockItem[]; delay?: number }) {
  return (
    <Panel
      title="Low Stock Alerts"
      subtitle={`${items.length} raw items below threshold`}
      icon={PackageSearch}
      accent="rose"
      delay={delay}
      className="lg:col-span-4"
      action={<MoreLink to="/inventory" label="Stock" />}
    >
      {items.length === 0 ? (
        <ListEmpty text="Kitchen stock is healthy. Nothing below its low-stock threshold." />
      ) : (
        <ul className="space-y-2">
          {items.slice(0, 5).map((item) => {
            const ratio = item.lowThreshold > 0 ? (item.qty / item.lowThreshold) * 100 : 0
            return (
              <li key={item.id} className="rounded-xl border border-transparent px-2 py-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-fg">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="tabular shrink-0 text-[11px] text-muted">
                    <b className="font-bold text-rose-500">{item.qty}</b> / {item.lowThreshold} {unitLabel(item.unit)}
                  </span>
                </div>
                <MiniBar
                  value={ratio}
                  className="mt-1.5 h-1"
                  barClassName="bg-gradient-to-r from-rose-500 to-amber-500"
                />
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

/* ------------------------------------------------------------------ */
/* Cashier on duty                                                     */
/* ------------------------------------------------------------------ */

function CashierPanelBase({ cashier, delay = 0 }: { cashier: CashierOnDuty | null; delay?: number }) {
  return (
    <Panel
      title="Cashier on Duty"
      subtitle={cashier ? 'Live shift · today' : 'No open shift'}
      icon={Wallet}
      accent="green"
      delay={delay}
      className="lg:col-span-4"
      action={<MoreLink to="/shift" label="Shift" />}
    >
      {!cashier ? (
        <ListEmpty text="No cashier is clocked in. Open a shift to start collecting cash." />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(249,115,22,0.9)]">
              {initials(cashier.user.name)}
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface bg-emerald-400" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-fg">{cashier.user.name}</p>
              <p className="flex items-center gap-1 text-[10px] text-muted">
                <DoorOpen className="h-3 w-3" /> Since {formatTime(cashier.shift.openedAt)} · opening{' '}
                {formatPKR(cashier.shift.openingCash)}
              </p>
            </div>
            <Badge tone="green" dot>On duty</Badge>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-line/60 bg-fg/[0.03] px-2 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">Cash collected</p>
              <p className="tabular mt-1 truncate text-sm font-bold text-emerald-500">{formatPKR(cashier.cash)}</p>
            </div>
            <div className="rounded-xl border border-line/60 bg-fg/[0.03] px-2 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">Orders</p>
              <p className="tabular mt-1 text-sm font-bold text-fg">{cashier.orders}</p>
            </div>
            <div className="rounded-xl border border-line/60 bg-fg/[0.03] px-2 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted">Drawer opens</p>
              <p className="tabular mt-1 text-sm font-bold text-amber-500">{cashier.drawerOpens}</p>
            </div>
          </div>
        </div>
      )}
    </Panel>
  )
}

export const LiveTablesPanel = memo(LiveTablesPanelBase)
export const DeliveriesPanel = memo(DeliveriesPanelBase)
export const RecentOrdersPanel = memo(RecentOrdersPanelBase)
export const LowStockPanel = memo(LowStockPanelBase)
export const CashierPanel = memo(CashierPanelBase)
