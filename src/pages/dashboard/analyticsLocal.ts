/**
 * Dashboard-local analytics. Mirrors the Agent 20 contract signatures so the
 * dashboard can be built (and stay compiling) independently. All functions
 * are pure and take the demo data first.
 */

import type {
  CashierOnDuty,
  CategoryId,
  DashboardData,
  DayPoint,
  HourPoint,
  Kpis,
  Order,
  OrderType,
  Slice,
  TableStatus,
  TopItem,
} from './dashTypes'

const DAY = 86_400_000

/**
 * Route switches remount these pages, so `useMemo` alone is not enough: the
 * store keeps the same `orders` array reference between navigations. These
 * weak caches survive the remount and are discarded automatically whenever
 * the store produces a new array (i.e. a real order change).
 */
const rangeCache = new WeakMap<Order[], Map<string, Order[]>>()
const recentCache = new WeakMap<Order[], Order[]>()
const tableCache = new WeakMap<Order[], { tables: DashboardData['tables']; result: TableStatus[] }>()
const menuCache = new WeakMap<DashboardData['menu'], Map<string, DashboardData['menu'][number]>>()

function menuIndex(menu: DashboardData['menu']): Map<string, DashboardData['menu'][number]> {
  let index = menuCache.get(menu)
  if (!index) {
    index = new Map(menu.map((m) => [m.id, m]))
    menuCache.set(menu, index)
  }
  return index
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
}

export function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
}

function orderTime(o: Order): Date {
  return new Date(o.paidAt ?? o.createdAt)
}

export function paidOrders(d: DashboardData, from: Date, to: Date): Order[] {
  const a = from.getTime()
  const b = to.getTime()
  let ranges = rangeCache.get(d.orders)
  if (!ranges) {
    ranges = new Map()
    rangeCache.set(d.orders, ranges)
  }
  const key = `${a}:${b}`
  const hit = ranges.get(key)
  if (hit) return hit
  const result = d.orders.filter((o) => {
    if (o.status !== 'paid') return false
    const t = orderTime(o).getTime()
    return t >= a && t <= b
  })
  if (ranges.size > 96) ranges.clear()
  ranges.set(key, result)
  return result
}

export function orderCost(o: Order): number {
  return o.lines.reduce((sum, l) => sum + (l.cost || 0) * l.qty, 0)
}

/** Net revenue (subtotal − discount, delivery charge excluded) minus food cost. */
export function orderProfit(o: Order): number {
  const net = o.subtotal - o.discount
  return net - orderCost(o)
}

export function runningTotal(o: Order): number {
  const sub = o.lines.reduce((sum, l) => sum + l.price * l.qty, 0)
  return Math.max(0, sub - (o.discount || 0) + (o.deliveryCharge || 0))
}

export function kpis(d: DashboardData, day: Date): Kpis {
  const orders = paidOrders(d, startOfDay(day), endOfDay(day))
  const sales = orders.reduce((s, o) => s + o.total, 0)
  const profit = orders.reduce((s, o) => s + orderProfit(o), 0)
  const lowStock = d.stock.filter((s) => s.qty <= s.lowThreshold).length
  return {
    sales,
    profit,
    orders: orders.length,
    avgBill: orders.length ? sales / orders.length : 0,
    lowStock,
    dineIn: orders.filter((o) => o.type === 'dine-in').length,
    takeaway: orders.filter((o) => o.type === 'takeaway').length,
    delivery: orders.filter((o) => o.type === 'delivery').length,
  }
}

function pctDelta(cur: number, prev: number): number {
  if (!Number.isFinite(prev) || prev === 0) return cur === 0 ? 0 : 100
  return ((cur - prev) / Math.abs(prev)) * 100
}

export function kpisDelta(d: DashboardData, day: Date): Kpis {
  const cur = kpis(d, day)
  const prev = kpis(d, new Date(day.getTime() - DAY))
  return {
    sales: pctDelta(cur.sales, prev.sales),
    profit: pctDelta(cur.profit, prev.profit),
    orders: pctDelta(cur.orders, prev.orders),
    avgBill: pctDelta(cur.avgBill, prev.avgBill),
    lowStock: cur.lowStock - prev.lowStock,
    dineIn: pctDelta(cur.dineIn, prev.dineIn),
    takeaway: pctDelta(cur.takeaway, prev.takeaway),
    delivery: pctDelta(cur.delivery, prev.delivery),
  }
}

export function dailySeries(d: DashboardData, days: number): DayPoint[] {
  const out: DayPoint[] = []
  const now = new Date()
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const orders = paidOrders(d, startOfDay(day), endOfDay(day))
    out.push({
      date: day.toISOString().slice(0, 10),
      label: day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      sales: Math.round(orders.reduce((s, o) => s + o.total, 0)),
      profit: Math.round(orders.reduce((s, o) => s + orderProfit(o), 0)),
      orders: orders.length,
    })
  }
  return out
}

export function hourlySeries(d: DashboardData, day: Date): HourPoint[] {
  const buckets: HourPoint[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${hour % 12 === 0 ? 12 : hour % 12}${hour < 12 ? 'a' : 'p'}`,
    sales: 0,
    orders: 0,
  }))
  for (const o of paidOrders(d, startOfDay(day), endOfDay(day))) {
    const h = orderTime(o).getHours()
    buckets[h].sales += o.total
    buckets[h].orders += 1
  }
  return buckets.map((b) => ({ ...b, sales: Math.round(b.sales) }))
}

export function topItems(d: DashboardData, from: Date, to: Date, n: number): TopItem[] {
  const map = new Map<string, TopItem>()
  const menu = menuIndex(d.menu)
  for (const o of paidOrders(d, from, to)) {
    for (const l of o.lines) {
      const item = menu.get(l.itemId)
      const entry =
        map.get(l.itemId) ??
        ({
          itemId: l.itemId,
          name: l.name || item?.name || 'Item',
          categoryId: (item?.categoryId ?? 'fry') as CategoryId,
          qty: 0,
          revenue: 0,
          cost: 0,
          profit: 0,
        } satisfies TopItem)
      entry.qty += l.qty
      entry.revenue += l.price * l.qty
      entry.cost += (l.cost || 0) * l.qty
      entry.profit = entry.revenue - entry.cost
      map.set(l.itemId, entry)
    }
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, n)
}

const TYPE_COLORS: Record<OrderType, string> = {
  'dine-in': '#f97316',
  takeaway: '#fbbf24',
  delivery: '#34d399',
}

const CATEGORY_FALLBACK: Record<string, string> = {
  fry: '#f97316',
  bbq: '#ef4444',
  karahi: '#f59e0b',
  tandoor: '#eab308',
}

export function salesByCategory(d: DashboardData, from: Date, to: Date): Slice[] {
  const totals = new Map<string, number>()
  const menu = menuIndex(d.menu)
  for (const o of paidOrders(d, from, to)) {
    for (const l of o.lines) {
      const item = menu.get(l.itemId)
      const cat = item?.categoryId ?? 'fry'
      totals.set(cat, (totals.get(cat) ?? 0) + l.price * l.qty)
    }
  }
  const total = [...totals.values()].reduce((s, v) => s + v, 0) || 1
  const cats = d.categories.length
    ? d.categories
    : ([
        { id: 'fry', name: 'Fry', nameUr: 'فرائی', color: CATEGORY_FALLBACK.fry },
        { id: 'bbq', name: 'BBQ', nameUr: 'باربی کیو', color: CATEGORY_FALLBACK.bbq },
        { id: 'karahi', name: 'Karahi', nameUr: 'کڑاہی', color: CATEGORY_FALLBACK.karahi },
        { id: 'tandoor', name: 'Tandoor', nameUr: 'تندوری', color: CATEGORY_FALLBACK.tandoor },
      ] as DashboardData['categories'])
  return cats.map((c) => {
    const value = Math.round(totals.get(c.id) ?? 0)
    return {
      categoryId: c.id,
      name: c.name,
      value,
      color: c.color || CATEGORY_FALLBACK[c.id] || '#f97316',
      pct: (value / total) * 100,
    }
  })
}

export function salesByOrderType(d: DashboardData, from: Date, to: Date): Slice[] {
  const orders = paidOrders(d, from, to)
  const total = orders.reduce((s, o) => s + o.total, 0) || 1
  const labels: Record<OrderType, string> = {
    'dine-in': 'Dine-in',
    takeaway: 'Takeaway',
    delivery: 'Delivery',
  }
  return (['dine-in', 'takeaway', 'delivery'] as OrderType[]).map((type) => {
    const subset = orders.filter((o) => o.type === type)
    const value = Math.round(subset.reduce((s, o) => s + o.total, 0))
    return {
      type,
      name: labels[type],
      value,
      orders: subset.length,
      color: TYPE_COLORS[type],
      pct: (value / total) * 100,
    }
  })
}

export function lowStockItems(d: DashboardData) {
  return d.stock
    .filter((s) => s.qty <= s.lowThreshold)
    .sort((a, b) => a.qty / Math.max(1, a.lowThreshold) - b.qty / Math.max(1, b.lowThreshold))
}

/**
 * How many raw items sat at or below their low-stock threshold at the end of
 * each of the last `days` days. Rebuilt from recorded stock movements so the
 * KPI sparkline is a real trend instead of an unordered snapshot of items.
 */
export function lowStockSeries(d: DashboardData, days: number, now = new Date()): number[] {
  const count = Math.max(1, Math.floor(days) || 1)
  const perItem: number[][] = d.stock.map((item) => {
    const mine = d.stockMovements.filter((m) => m.stockId === item.id)
    const levels: number[] = []
    for (let i = count - 1; i >= 0; i -= 1) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
      const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999).getTime()
      let after = 0
      for (const m of mine) {
        const t = new Date(m.createdAt).getTime()
        if (Number.isFinite(t) && t > end) after += m.qty
      }
      levels.push(item.qty - after)
    }
    return levels
  })

  const series: number[] = []
  for (let day = 0; day < count; day += 1) {
    let low = 0
    for (let i = 0; i < d.stock.length; i += 1) {
      if (perItem[i][day] <= d.stock[i].lowThreshold) low += 1
    }
    series.push(low)
  }
  return series
}

export function tableStatus(d: DashboardData): TableStatus[] {
  const cached = tableCache.get(d.orders)
  if (cached && cached.tables === d.tables) return cached.result
  const open = d.orders.filter((o) => o.status === 'open' && o.type === 'dine-in' && o.tableId)
  const result = d.tables.map((table) => ({
    table,
    order: open.find((o) => o.tableId === table.id),
  }))
  tableCache.set(d.orders, { tables: d.tables, result })
  return result
}

export function activeDeliveries(d: DashboardData): Order[] {
  return d.orders
    .filter(
      (o) =>
        o.type === 'delivery' &&
        o.status === 'open' &&
        o.deliveryStatus !== 'delivered',
    )
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
}

export function recentOrders(d: DashboardData, n: number): Order[] {
  let sorted = recentCache.get(d.orders)
  if (!sorted) {
    sorted = d.orders
      .filter((o) => o.status !== 'voided')
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    recentCache.set(d.orders, sorted)
  }
  return sorted.slice(0, n)
}

export function cashierOnDuty(d: DashboardData, now: Date): CashierOnDuty | null {
  const sod = startOfDay(now).getTime()
  const shift = [...d.shifts]
    .filter((s) => s.status === 'open' && +new Date(s.openedAt) >= sod)
    .sort((a, b) => +new Date(b.openedAt) - +new Date(a.openedAt))[0]
  if (!shift) return null
  const user = d.users.find((u) => u.id === shift.cashierId)
  if (!user) return null
  const opened = +new Date(shift.openedAt)
  const paid = d.orders.filter((o) => {
    if (o.status !== 'paid') return false
    if (o.cashierId !== user.id) return false
    return +new Date(o.paidAt ?? o.createdAt) >= opened
  })
  const cash = paid.reduce(
    (sum, o) => sum + o.payments.filter((p) => p.method === 'cash').reduce((s, p) => s + p.amount, 0),
    0,
  )
  const drawerOpens = d.drawerEvents.filter(
    (e) =>
      e.userId === user.id &&
      e.reason === 'manual' &&
      +new Date(e.createdAt) >= sod,
  ).length
  return { user, shift, cash, drawerOpens, orders: paid.length }
}

export function sumTotals(orders: Order[]): number {
  return orders.reduce((s, o) => s + o.total, 0)
}
