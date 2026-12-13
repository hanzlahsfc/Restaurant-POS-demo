/**
 * TikkaPOS — pure analytics engine.
 * Owned by Agent 20.
 *
 * Every export is a pure function over a DemoData-shaped snapshot. Nothing here
 * reads localStorage, React state or the clock at import time (functions accept
 * a `now`/`day` where it matters), so results are deterministic and easy to test.
 *
 * Sales rules (per shared contract):
 *  - Only orders with status === 'paid' contribute to sales / profit.
 *  - Voided and open orders are ignored everywhere.
 *  - profit = total - deliveryCharge - sum(line.cost * line.qty)   (tax ignored)
 *  - "Sales" is money collected (order.total); "revenue" on item rows is
 *    pre-discount line revenue (price * qty).
 *
 * Performance: hot paths iterate `d.orders` once and use Map lookups, so a
 * 45-day seed with ~4,000 orders stays cheap even on a phone.
 */

/* ------------------------------------------------------------------ */
/* Shared contract types                                               */
/* ------------------------------------------------------------------ */
/* Real types from Agent 1 so consumers get exactly Order[], StockItem[],
 * DiningTable[] etc. (structural aliases below keep the internals terse). */

import type {
  Category,
  CategoryId,
  DemoData,
  DiningTable,
  MenuItem,
  Order,
  OrderType,
  PaymentMethod,
  StockItem,
  User,
} from './types'

export type { CategoryId, OrderType, PaymentMethod } from './types'
export type Period = 'daily' | 'weekly' | 'monthly'

type AOrder = Order
type AMenuItem = MenuItem
type ACategory = Category
type AStockItem = StockItem
type ATable = DiningTable
type AUser = User

/** Everything analytics needs; identical to the shared DemoData shape. */
type AnalyticsData = DemoData

/* ------------------------------------------------------------------ */
/* Palette + labels                                                    */
/* ------------------------------------------------------------------ */

export const ORDER_TYPE_COLORS: Record<OrderType, string> = {
  'dine-in': '#f97316',
  takeaway: '#22c55e',
  delivery: '#3b82f6',
}

export const PAYMENT_COLORS: Record<PaymentMethod, string> = {
  cash: '#f59e0b',
  card: '#8b5cf6',
  easypaisa: '#10b981',
  jazzcash: '#ef4444',
}

export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  'dine-in': 'Dine-in',
  takeaway: 'Takeaway',
  delivery: 'Delivery',
}

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  card: 'Card',
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
}

const ORDER_TYPES: OrderType[] = ['dine-in', 'takeaway', 'delivery']
const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'card', 'easypaisa', 'jazzcash']

/* ------------------------------------------------------------------ */
/* Small numeric + date helpers                                        */
/* ------------------------------------------------------------------ */

const round2 = (n: number): number => Math.round(n * 100) / 100
const pctOf = (part: number, total: number): number =>
  total > 0 ? Math.round((part / total) * 1000) / 10 : 0

function startOfDay(input: Date): Date {
  const d = new Date(input)
  d.setHours(0, 0, 0, 0)
  return d
}

function endOfDay(input: Date): Date {
  const d = new Date(input)
  d.setHours(23, 59, 59, 999)
  return d
}

function addDays(input: Date, days: number): Date {
  const d = new Date(input)
  d.setDate(d.getDate() + days)
  return d
}

/** Monday-first week start. */
function startOfWeek(input: Date): Date {
  const d = startOfDay(input)
  const offset = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - offset)
  return d
}

function startOfMonth(input: Date): Date {
  const d = startOfDay(input)
  d.setDate(1)
  return d
}

function endOfMonth(input: Date): Date {
  const d = startOfMonth(input)
  d.setMonth(d.getMonth() + 1)
  d.setDate(0)
  d.setHours(23, 59, 59, 999)
  return d
}

function addMonths(input: Date, months: number): Date {
  const d = new Date(input)
  d.setMonth(d.getMonth() + months)
  return d
}

function dayKey(input: Date): string {
  const y = input.getFullYear()
  const m = String(input.getMonth() + 1).padStart(2, '0')
  const d = String(input.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function monthKey(input: Date): string {
  return `${input.getFullYear()}-${String(input.getMonth() + 1).padStart(2, '0')}`
}

/** "08 Dec" */
function shortDate(input: Date): string {
  return input.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

/** "Dec 2026" */
function monthLabel(input: Date): string {
  return input.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
}

function rangeLabel(from: Date, to: Date): string {
  const sameMonth =
    from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear()
  return sameMonth ? `${shortDate(from)} – ${shortDate(to)}` : `${shortDate(from)} – ${shortDate(to)}`
}

function hourLabel(hour: number): string {
  if (hour === 0) return '12 AM'
  if (hour < 12) return `${hour} AM`
  if (hour === 12) return '12 PM'
  return `${hour - 12} PM`
}

/** When a paid order should be counted — paidAt wins, createdAt is fallback. */
function orderTimestamp(order: AOrder): number {
  const raw = order.paidAt || order.createdAt
  const t = new Date(raw).getTime()
  return Number.isFinite(t) ? t : NaN
}

/* ------------------------------------------------------------------ */
/* Memoisation                                                         */
/* ------------------------------------------------------------------ */
/*
 * Tab switches used to re-scan all ~4,000 orders for every chart. Results are
 * now cached against the identity of the orders array (zustand replaces it
 * only when orders actually change) and invalidated automatically when that
 * array is replaced. A one-time per-day bucketing pass is shared by every
 * consumer: kpis, daily/hourly series, period table, cashier summary …
 */

interface OrdersCache {
  paid: AOrder[]
  /** dayKey → paid orders for that local calendar day */
  paidByDay: Map<string, AOrder[]>
  /** memoised public-function results for this exact orders array */
  results: Map<string, unknown>
}

const ordersCaches = new WeakMap<AOrder[], OrdersCache>()
const refIds = new WeakMap<object, number>()
let refSeq = 0

/** Cheap stable identity for supporting arrays (menu, users, stock…). */
function refId(value: unknown): number {
  if (!value || typeof value !== 'object') return 0
  const obj = value as object
  let id = refIds.get(obj)
  if (id === undefined) {
    id = ++refSeq
    refIds.set(obj, id)
  }
  return id
}

function cacheFor(orders: AOrder[]): OrdersCache {
  let cache = ordersCaches.get(orders)
  if (cache) return cache

  const paid: AOrder[] = []
  const paidByDay = new Map<string, AOrder[]>()
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i]
    if (order.status !== 'paid') continue
    paid.push(order)
    const t = orderTimestamp(order)
    if (!Number.isFinite(t)) continue
    const key = dayKey(new Date(t))
    const bucket = paidByDay.get(key)
    if (bucket) bucket.push(order)
    else paidByDay.set(key, [order])
  }

  cache = { paid, paidByDay, results: new Map() }
  ordersCaches.set(orders, cache)
  return cache
}

function memoResult<T>(data: AnalyticsData, key: string, compute: () => T): T {
  const results = cacheFor(data.orders).results
  if (results.has(key)) return results.get(key) as T
  const value = compute()
  results.set(key, value)
  return value
}

const stockCaches = new WeakMap<AStockItem[], AStockItem[]>()

function rangeKey(from: Date, to: Date): string {
  return `${from.getTime()}:${to.getTime()}`
}

function todayKey(): string {
  return dayKey(new Date())
}

/* ------------------------------------------------------------------ */
/* Core order maths                                                    */
/* ------------------------------------------------------------------ */

export function orderCost(order: AOrder): number {
  let cost = 0
  const lines = order.lines
  for (let i = 0; i < lines.length; i++) {
    cost += (lines[i].cost || 0) * (lines[i].qty || 0)
  }
  return cost
}

/**
 * total - deliveryCharge - food cost. Tax is intentionally ignored, matching
 * the contract's profit definition.
 */
export function orderProfit(order: AOrder): number {
  return order.total - (order.deliveryCharge || 0) - orderCost(order)
}

/** Paid orders whose timestamp falls inside [from, to] (inclusive). */
export function paidOrders(data: AnalyticsData, from: Date, to: Date): AOrder[] {
  const lo = from.getTime()
  const hi = to.getTime()
  return memoResult(data, `paid:${lo}:${hi}`, () => {
    const result: AOrder[] = []
    const orders = cacheFor(data.orders).paid
    for (let i = 0; i < orders.length; i++) {
      const order = orders[i]
      const t = orderTimestamp(order)
      if (t >= lo && t <= hi) result.push(order)
    }
    return result
  })
}

/* ------------------------------------------------------------------ */
/* KPI headline + deltas                                               */
/* ------------------------------------------------------------------ */

export interface Kpis {
  sales: number
  profit: number
  orders: number
  avgBill: number
  lowStock: number
  dineIn: number
  takeaway: number
  delivery: number
}

export function kpis(data: AnalyticsData, day: Date): Kpis {
  const key = dayKey(day)
  return memoResult(data, `kpis:${key}`, () => {
    let sales = 0
    let profit = 0
    let orders = 0
    let dineIn = 0
    let takeaway = 0
    let delivery = 0

    const bucket = cacheFor(data.orders).paidByDay.get(key) ?? []
    for (let i = 0; i < bucket.length; i++) {
      const order = bucket[i]
      sales += order.total
      profit += orderProfit(order)
      orders += 1
      if (order.type === 'dine-in') dineIn += 1
      else if (order.type === 'takeaway') takeaway += 1
      else if (order.type === 'delivery') delivery += 1
    }

    return {
      sales: round2(sales),
      profit: round2(profit),
      orders,
      avgBill: orders > 0 ? round2(sales / orders) : 0,
      lowStock: lowStockItems(data).length,
      dineIn,
      takeaway,
      delivery,
    }
  })
}

function changePct(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100
  return Math.round(((current - previous) / previous) * 1000) / 10
}

/** Percentage change for every KPI versus the previous calendar day. */
export function kpisDelta(data: AnalyticsData, day: Date): Kpis {
  const today = kpis(data, day)
  const yesterday = kpis(data, addDays(day, -1))
  return {
    sales: changePct(today.sales, yesterday.sales),
    profit: changePct(today.profit, yesterday.profit),
    orders: changePct(today.orders, yesterday.orders),
    avgBill: changePct(today.avgBill, yesterday.avgBill),
    lowStock: changePct(today.lowStock, yesterday.lowStock),
    dineIn: changePct(today.dineIn, yesterday.dineIn),
    takeaway: changePct(today.takeaway, yesterday.takeaway),
    delivery: changePct(today.delivery, yesterday.delivery),
  }
}

/* ------------------------------------------------------------------ */
/* Time series                                                         */
/* ------------------------------------------------------------------ */

export interface DailyPoint {
  date: string
  label: string
  sales: number
  profit: number
  orders: number
}

/** Last `days` calendar days, oldest first, ending today. */
export function dailySeries(data: AnalyticsData, days: number): DailyPoint[] {
  const count = Math.max(1, Math.floor(days) || 1)
  return memoResult(data, `daily:${count}:${todayKey()}`, () => {
    const today = startOfDay(new Date())
    const points: DailyPoint[] = []
    const index = new Map<string, number>()
    const buckets = cacheFor(data.orders).paidByDay

    for (let i = count - 1; i >= 0; i--) {
      const day = addDays(today, -i)
      const key = dayKey(day)
      index.set(key, points.length)
      points.push({ date: key, label: shortDate(day), sales: 0, profit: 0, orders: 0 })
    }

    index.forEach((slot, key) => {
      const bucket = buckets.get(key)
      if (!bucket) return
      const point = points[slot]
      for (let i = 0; i < bucket.length; i++) {
        const order = bucket[i]
        point.sales += order.total
        point.profit += orderProfit(order)
        point.orders += 1
      }
    })

    for (let i = 0; i < points.length; i++) {
      points[i].sales = round2(points[i].sales)
      points[i].profit = round2(points[i].profit)
    }
    return points
  })
}

export interface HourlyPoint {
  hour: number
  label: string
  sales: number
  orders: number
}

/** 24 hourly buckets for the supplied day (local time). */
export function hourlySeries(data: AnalyticsData, day: Date): HourlyPoint[] {
  const key = dayKey(day)
  return memoResult(data, `hourly:${key}`, () => {
    const points: HourlyPoint[] = []
    for (let hour = 0; hour < 24; hour++) {
      points.push({ hour, label: hourLabel(hour), sales: 0, orders: 0 })
    }

    const bucket = cacheFor(data.orders).paidByDay.get(key) ?? []
    for (let i = 0; i < bucket.length; i++) {
      const order = bucket[i]
      const t = orderTimestamp(order)
      if (!Number.isFinite(t)) continue
      const point = points[new Date(t).getHours()]
      point.sales += order.total
      point.orders += 1
    }

    for (let i = 0; i < points.length; i++) points[i].sales = round2(points[i].sales)
    return points
  })
}

/* ------------------------------------------------------------------ */
/* Ranges                                                              */
/* ------------------------------------------------------------------ */

export interface DateRange {
  from: Date
  to: Date
  label: string
}

/**
 * Daily   = today
 * Weekly  = Monday → now
 * Monthly = 1st → now
 */
export function rangeFor(period: Period, now: Date = new Date()): DateRange {
  if (period === 'weekly') {
    const from = startOfWeek(now)
    const to = endOfDay(now)
    return { from, to, label: `This week · ${rangeLabel(from, now)}` }
  }
  if (period === 'monthly') {
    const from = startOfMonth(now)
    const to = endOfDay(now)
    return { from, to, label: `This month · ${monthLabel(now)}` }
  }
  const from = startOfDay(now)
  const to = endOfDay(now)
  return { from, to, label: `Today · ${shortDate(now)}` }
}

/* ------------------------------------------------------------------ */
/* Item-level performance                                              */
/* ------------------------------------------------------------------ */

export interface ItemPerformance {
  itemId: string
  name: string
  categoryId: CategoryId
  qty: number
  revenue: number
  cost: number
  profit: number
  margin: number
}

interface ItemAccumulator {
  itemId: string
  name: string
  categoryId: CategoryId
  qty: number
  revenue: number
  cost: number
}

function menuIndex(data: AnalyticsData): Map<string, AMenuItem> {
  const map = new Map<string, AMenuItem>()
  const menu = data.menu
  for (let i = 0; i < menu.length; i++) map.set(menu[i].id, menu[i])
  return map
}

/** Single pass over paid orders in range; returns one accumulator per sold item. */
function aggregateSoldItems(
  data: AnalyticsData,
  from: Date,
  to: Date,
): Map<string, ItemAccumulator> {
  const key = `sold:${rangeKey(from, to)}:m${refId(data.menu)}`
  return memoResult(data, key, () => {
    const menu = menuIndex(data)
    const acc = new Map<string, ItemAccumulator>()
    const lo = from.getTime()
    const hi = to.getTime()
    const orders = cacheFor(data.orders).paid

    for (let i = 0; i < orders.length; i++) {
      const order = orders[i]
      const t = orderTimestamp(order)
      if (t < lo || t > hi) continue

      const lines = order.lines
      for (let j = 0; j < lines.length; j++) {
        const line = lines[j]
        const qty = line.qty || 0
        if (qty <= 0) continue
        const item = menu.get(line.itemId)
        let row = acc.get(line.itemId)
        if (!row) {
          row = {
            itemId: line.itemId,
            name: item?.name || line.name,
            categoryId: item?.categoryId || 'fry',
            qty: 0,
            revenue: 0,
            cost: 0,
          }
          acc.set(line.itemId, row)
        }
        row.qty += qty
        row.revenue += (line.price || 0) * qty
        row.cost += (line.cost || 0) * qty
      }
    }
    return acc
  })
}

function finaliseItem(row: ItemAccumulator): ItemPerformance {
  const profit = row.revenue - row.cost
  return {
    itemId: row.itemId,
    name: row.name,
    categoryId: row.categoryId,
    qty: row.qty,
    revenue: round2(row.revenue),
    cost: round2(row.cost),
    profit: round2(profit),
    margin: pctOf(profit, row.revenue),
  }
}

/** Best sellers by revenue. */
export function topItems(
  data: AnalyticsData,
  from: Date,
  to: Date,
  n = 10,
): ItemPerformance[] {
  const size = Math.max(0, Math.floor(n))
  return memoResult(data, `top:${rangeKey(from, to)}:${size}`, () => {
    const rows = Array.from(aggregateSoldItems(data, from, to).values()).map(finaliseItem)
    rows.sort((a, b) => b.revenue - a.revenue || b.qty - a.qty || a.name.localeCompare(b.name))
    return rows.slice(0, size)
  })
}

/** Every menu item — including zero-sales rows — with margin. */
export function itemProfit(data: AnalyticsData, from: Date, to: Date): ItemPerformance[] {
  const key = `itemProfit:${rangeKey(from, to)}:m${refId(data.menu)}`
  return memoResult(data, key, () => {
  const sold = aggregateSoldItems(data, from, to)
  const rows: ItemPerformance[] = []
  const menu = data.menu
  const seen = new Set<string>()

  for (let i = 0; i < menu.length; i++) {
    const item = menu[i]
    if (seen.has(item.id)) continue
    seen.add(item.id)
    const existing = sold.get(item.id)
    rows.push(
      finaliseItem(
        existing || {
          itemId: item.id,
          name: item.name,
          categoryId: item.categoryId,
          qty: 0,
          revenue: 0,
          cost: 0,
        },
      ),
    )
  }

  // Lines whose menu item was deleted still deserve a row.
  sold.forEach((row, id) => {
    if (!seen.has(id)) rows.push(finaliseItem(row))
  })

  rows.sort((a, b) => b.revenue - a.revenue || a.name.localeCompare(b.name))
  return rows
  })
}

/** Active menu items with the fewest units sold. */
export function slowMovers(
  data: AnalyticsData,
  from: Date,
  to: Date,
  n = 10,
): ItemPerformance[] {
  const size = Math.max(0, Math.floor(n))
  const key = `slow:${rangeKey(from, to)}:${size}:m${refId(data.menu)}`
  return memoResult(data, key, () => {
  const sold = aggregateSoldItems(data, from, to)
  const rows: ItemPerformance[] = []
  const menu = data.menu
  const seen = new Set<string>()

  for (let i = 0; i < menu.length; i++) {
    const item = menu[i]
    if (!item.active || seen.has(item.id)) continue
    seen.add(item.id)
    const existing = sold.get(item.id)
    rows.push(
      finaliseItem(
        existing || {
          itemId: item.id,
          name: item.name,
          categoryId: item.categoryId,
          qty: 0,
          revenue: 0,
          cost: 0,
        },
      ),
    )
  }

  rows.sort((a, b) => a.qty - b.qty || a.revenue - b.revenue || a.name.localeCompare(b.name))
  return rows.slice(0, size)
  })
}

/* ------------------------------------------------------------------ */
/* Breakdowns                                                          */
/* ------------------------------------------------------------------ */

export interface CategorySlice {
  categoryId: CategoryId
  name: string
  value: number
  color: string
  pct: number
}

export function salesByCategory(
  data: AnalyticsData,
  from: Date,
  to: Date,
): CategorySlice[] {
  const key = `cat:${rangeKey(from, to)}:m${refId(data.menu)}:c${refId(data.categories)}`
  return memoResult(data, key, () => {
  const sold = aggregateSoldItems(data, from, to)
  const byCategory = new Map<CategoryId, number>()
  sold.forEach((row) => {
    byCategory.set(row.categoryId, (byCategory.get(row.categoryId) || 0) + row.revenue)
  })

  let total = 0
  byCategory.forEach((value) => {
    total += value
  })

  const slices: CategorySlice[] = []
  const categories = data.categories
  for (let i = 0; i < categories.length; i++) {
    const category = categories[i]
    const value = byCategory.get(category.id) || 0
    if (value <= 0) continue
    slices.push({
      categoryId: category.id,
      name: category.name,
      value: round2(value),
      color: category.color,
      pct: pctOf(value, total),
    })
  }

  slices.sort((a, b) => b.value - a.value)
  return slices
  })
}

export interface OrderTypeSlice {
  type: OrderType
  name: string
  value: number
  orders: number
  color: string
  pct: number
}

export function salesByOrderType(
  data: AnalyticsData,
  from: Date,
  to: Date,
): OrderTypeSlice[] {
  return memoResult(data, `orderType:${rangeKey(from, to)}`, () => {
  const totals: Record<OrderType, { value: number; orders: number }> = {
    'dine-in': { value: 0, orders: 0 },
    takeaway: { value: 0, orders: 0 },
    delivery: { value: 0, orders: 0 },
  }

  const lo = from.getTime()
  const hi = to.getTime()
  const orders = data.orders
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i]
    if (order.status !== 'paid') continue
    const t = orderTimestamp(order)
    if (t < lo || t > hi) continue
    const bucket = totals[order.type]
    if (!bucket) continue
    bucket.value += order.total
    bucket.orders += 1
  }

  let grand = 0
  for (let i = 0; i < ORDER_TYPES.length; i++) grand += totals[ORDER_TYPES[i]].value

  return ORDER_TYPES.map((type) => ({
    type,
    name: ORDER_TYPE_LABELS[type],
    value: round2(totals[type].value),
    orders: totals[type].orders,
    color: ORDER_TYPE_COLORS[type],
    pct: pctOf(totals[type].value, grand),
  }))
  })
}

export interface PaymentSlice {
  method: PaymentMethod
  name: string
  value: number
  color: string
  pct: number
}

export function paymentSplit(
  data: AnalyticsData,
  from: Date,
  to: Date,
): PaymentSlice[] {
  return memoResult(data, `payment:${rangeKey(from, to)}`, () => {
  const totals: Record<PaymentMethod, number> = {
    cash: 0,
    card: 0,
    easypaisa: 0,
    jazzcash: 0,
  }

  const lo = from.getTime()
  const hi = to.getTime()
  const orders = data.orders
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i]
    if (order.status !== 'paid') continue
    const t = orderTimestamp(order)
    if (t < lo || t > hi) continue
    const payments = order.payments
    for (let j = 0; j < payments.length; j++) {
      const payment = payments[j]
      if (payment.method in totals) totals[payment.method] += payment.amount || 0
    }
  }

  let grand = 0
  for (let i = 0; i < PAYMENT_METHODS.length; i++) grand += totals[PAYMENT_METHODS[i]]

  const slices: PaymentSlice[] = []
  for (let i = 0; i < PAYMENT_METHODS.length; i++) {
    const method = PAYMENT_METHODS[i]
    if (totals[method] <= 0) continue
    slices.push({
      method,
      name: PAYMENT_LABELS[method],
      value: round2(totals[method]),
      color: PAYMENT_COLORS[method],
      pct: pctOf(totals[method], grand),
    })
  }
  slices.sort((a, b) => b.value - a.value)
  return slices
  })
}

/* ------------------------------------------------------------------ */
/* Period comparison table                                             */
/* ------------------------------------------------------------------ */

export interface PeriodRow {
  key: string
  label: string
  orders: number
  gross: number
  discounts: number
  cost: number
  profit: number
  margin: number
}

interface PeriodBucket {
  key: string
  label: string
  from: Date
  to: Date
  orders: number
  gross: number
  discounts: number
  cost: number
  profit: number
}

function buildPeriodBuckets(period: Period, count: number): PeriodBucket[] {
  const today = startOfDay(new Date())
  const buckets: PeriodBucket[] = []

  if (period === 'weekly') {
    const currentWeek = startOfWeek(today)
    for (let i = count - 1; i >= 0; i--) {
      const from = addDays(currentWeek, -7 * i)
      const naturalEnd = endOfDay(addDays(from, 6))
      const to = naturalEnd.getTime() > endOfDay(today).getTime() ? endOfDay(today) : naturalEnd
      buckets.push({
        key: dayKey(from),
        label: rangeLabel(from, to),
        from,
        to,
        orders: 0,
        gross: 0,
        discounts: 0,
        cost: 0,
        profit: 0,
      })
    }
    return buckets
  }

  if (period === 'monthly') {
    const currentMonth = startOfMonth(today)
    for (let i = count - 1; i >= 0; i--) {
      const from = startOfMonth(addMonths(currentMonth, -i))
      const naturalEnd = endOfMonth(from)
      const to = naturalEnd.getTime() > endOfDay(today).getTime() ? endOfDay(today) : naturalEnd
      buckets.push({
        key: monthKey(from),
        label: monthLabel(from),
        from,
        to,
        orders: 0,
        gross: 0,
        discounts: 0,
        cost: 0,
        profit: 0,
      })
    }
    return buckets
  }

  for (let i = count - 1; i >= 0; i--) {
    const from = addDays(today, -i)
    const to = endOfDay(from)
    buckets.push({
      key: dayKey(from),
      label: shortDate(from),
      from,
      to,
      orders: 0,
      gross: 0,
      discounts: 0,
      cost: 0,
      profit: 0,
    })
  }
  return buckets
}

/**
 * Last `count` periods (daily / weekly / monthly), oldest first.
 * gross = pre-discount subtotal; profit = gross - discounts - food cost.
 */
export function periodTable(
  data: AnalyticsData,
  period: Period,
  count: number,
): PeriodRow[] {
  const size = Math.max(1, Math.floor(count) || 1)
  return memoResult(data, `period:${period}:${size}:${todayKey()}`, () => {
  const buckets = buildPeriodBuckets(period, size)
  if (buckets.length === 0) return []

  const index = new Map<string, number>()
  for (let i = 0; i < buckets.length; i++) index.set(buckets[i].key, i)

  const rangeFrom = buckets[0].from.getTime()
  const rangeTo = buckets[buckets.length - 1].to.getTime()
  const orders = cacheFor(data.orders).paid

  for (let i = 0; i < orders.length; i++) {
    const order = orders[i]
    if (order.status !== 'paid') continue
    const t = orderTimestamp(order)
    if (t < rangeFrom || t > rangeTo) continue

    const when = new Date(t)
    const key =
      period === 'weekly' ? dayKey(startOfWeek(when)) : period === 'monthly' ? monthKey(when) : dayKey(when)
    const slot = index.get(key)
    if (slot === undefined) continue

    const bucket = buckets[slot]
    const cost = orderCost(order)
    bucket.orders += 1
    bucket.gross += order.subtotal
    bucket.discounts += order.discount
    bucket.cost += cost
    bucket.profit += orderProfit(order)
  }

  return buckets.map((bucket) => {
    const net = bucket.gross - bucket.discounts
    return {
      key: bucket.key,
      label: bucket.label,
      orders: bucket.orders,
      gross: round2(bucket.gross),
      discounts: round2(bucket.discounts),
      cost: round2(bucket.cost),
      profit: round2(bucket.profit),
      margin: pctOf(bucket.profit, net),
    }
  })
  })
}

/* ------------------------------------------------------------------ */
/* Cashier performance                                                 */
/* ------------------------------------------------------------------ */

export interface CashierRow {
  userId: string
  name: string
  shifts: number
  orders: number
  sales: number
  cash: number
  voids: number
  drawerOpens: number
}

export function cashierSummary(
  data: AnalyticsData,
  from: Date,
  to: Date,
): CashierRow[] {
  const key = `cashier:${rangeKey(from, to)}:u${refId(data.users)}:s${refId(data.shifts)}:v${refId(data.voids)}:d${refId(data.drawerEvents)}`
  return memoResult(data, key, () => {
  const lo = from.getTime()
  const hi = to.getTime()
  const rows = new Map<string, CashierRow>()

  const ensure = (userId: string, name?: string): CashierRow => {
    let row = rows.get(userId)
    if (!row) {
      const user = data.users.find((u) => u.id === userId)
      row = {
        userId,
        name: name || user?.name || userId,
        shifts: 0,
        orders: 0,
        sales: 0,
        cash: 0,
        voids: 0,
        drawerOpens: 0,
      }
      rows.set(userId, row)
    }
    return row
  }

  // Seed a row for every user so the table is stable.
  for (let i = 0; i < data.users.length; i++) ensure(data.users[i].id, data.users[i].name)

  const shifts = data.shifts
  for (let i = 0; i < shifts.length; i++) {
    const shift = shifts[i]
    const t = new Date(shift.openedAt).getTime()
    if (!Number.isFinite(t) || t < lo || t > hi) continue
    ensure(shift.cashierId).shifts += 1
  }

  const orders = data.orders
  for (let i = 0; i < orders.length; i++) {
    const order = orders[i]
    if (order.status !== 'paid') continue
    const t = orderTimestamp(order)
    if (t < lo || t > hi) continue
    const row = ensure(order.cashierId)
    row.orders += 1
    row.sales += order.total
    const payments = order.payments
    for (let j = 0; j < payments.length; j++) {
      if (payments[j].method === 'cash') row.cash += payments[j].amount || 0
    }
  }

  const voids = data.voids
  for (let i = 0; i < voids.length; i++) {
    const entry = voids[i]
    const t = new Date(entry.createdAt).getTime()
    if (!Number.isFinite(t) || t < lo || t > hi) continue
    ensure(entry.requestedBy).voids += 1
  }

  const drawer = data.drawerEvents
  for (let i = 0; i < drawer.length; i++) {
    const event = drawer[i]
    if (event.reason !== 'manual') continue
    const t = new Date(event.createdAt).getTime()
    if (!Number.isFinite(t) || t < lo || t > hi) continue
    ensure(event.userId).drawerOpens += 1
  }

  const result = Array.from(rows.values())
  for (let i = 0; i < result.length; i++) {
    result[i].sales = round2(result[i].sales)
    result[i].cash = round2(result[i].cash)
  }
  result.sort((a, b) => b.sales - a.sales || a.name.localeCompare(b.name))
  return result
  })
}

/* ------------------------------------------------------------------ */
/* Live floor helpers                                                  */
/* ------------------------------------------------------------------ */

/** Stock at or below its low threshold, most critical first. */
export function lowStockItems(data: AnalyticsData): AStockItem[] {
  const stock = data.stock
  const cached = stockCaches.get(stock)
  if (cached) return cached
  const items = stock.filter((item) => item.qty <= item.lowThreshold)
  items.sort((a, b) => {
    const ratioA = a.qty / (a.lowThreshold || 1)
    const ratioB = b.qty / (b.lowThreshold || 1)
    return ratioA - ratioB || a.name.localeCompare(b.name)
  })
  stockCaches.set(stock, items)
  return items
}

export interface TableState {
  table: ATable
  order?: AOrder
}

/** Every table with its currently-open order (latest wins if data is messy). */
export function tableStatus(data: AnalyticsData): TableState[] {
  return memoResult(data, `tables:t${refId(data.tables)}`, () => {
    const openByTable = new Map<string, AOrder>()
    const orders = data.orders
    for (let i = 0; i < orders.length; i++) {
      const order = orders[i]
      if (order.status !== 'open' || !order.tableId) continue
      const existing = openByTable.get(order.tableId)
      if (!existing || orderTimestamp(order) > orderTimestamp(existing)) {
        openByTable.set(order.tableId, order)
      }
    }
    return data.tables.map((table) => ({ table, order: openByTable.get(table.id) }))
  })
}
