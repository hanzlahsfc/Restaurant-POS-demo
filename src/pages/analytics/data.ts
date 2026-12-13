/**
 * Analytics data layer (Agent 4).
 *
 * Reads the persisted TikkaPOS demo data straight from localStorage and
 * derives everything the analytics page needs. Self-contained on purpose:
 * the shared store / analytics modules are written by other agents in
 * parallel, and this page must stay green no matter what lands first.
 *
 * Shapes follow the shared contract exactly (orders/menu/categories).
 */

import { useMemo } from 'react'
import { useStore } from '../../lib/store'

/* ------------------------------------------------------------------ */
/* Contract-shaped types (local fallback)                              */
/* ------------------------------------------------------------------ */

export type Period = 'daily' | 'weekly' | 'monthly'

export interface AnalyticsCategory {
  id: string
  name: string
  nameUr?: string
  color: string
}

export interface AnalyticsMenuItem {
  id: string
  name: string
  categoryId: string
  price: number
  cost: number
  active?: boolean
}

export interface AnalyticsLine {
  id?: string
  itemId: string
  name: string
  qty: number
  price: number
  cost: number
}

export interface AnalyticsPayment {
  method: string
  amount: number
}

export interface AnalyticsOrder {
  id: string
  orderNo?: string
  createdAt: string
  paidAt?: string
  type: string
  status: string
  lines: AnalyticsLine[]
  discount: number
  subtotal: number
  total: number
  deliveryCharge?: number
  payments?: AnalyticsPayment[]
}

export interface AnalyticsData {
  categories: AnalyticsCategory[]
  menu: AnalyticsMenuItem[]
  orders: AnalyticsOrder[]
  settings?: { storeName?: string }
}

export const CATEGORY_COLORS: Record<string, string> = {
  fry: '#f97316',
  bbq: '#ef4444',
  karahi: '#f59e0b',
  tandoor: '#eab308',
}

export const CATEGORY_NAMES: Record<string, string> = {
  fry: 'Fry',
  bbq: 'BBQ',
  karahi: 'Karahi',
  tandoor: 'Tandoor',
}

export const ORDER_TYPE_META: Record<string, { name: string; color: string }> = {
  'dine-in': { name: 'Dine-in', color: '#f97316' },
  takeaway: { name: 'Takeaway', color: '#fbbf24' },
  delivery: { name: 'Delivery', color: '#34d399' },
}

export const PAYMENT_META: Record<string, { name: string; color: string }> = {
  cash: { name: 'Cash', color: '#22c55e' },
  card: { name: 'Card', color: '#38bdf8' },
  easypaisa: { name: 'Easypaisa', color: '#a78bfa' },
  jazzcash: { name: 'JazzCash', color: '#fb7185' },
}

/* ------------------------------------------------------------------ */
/* Date helpers                                                        */
/* ------------------------------------------------------------------ */

export function startOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function endOfDay(d: Date): Date {
  const x = new Date(d)
  x.setHours(23, 59, 59, 999)
  return x
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function dayKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function rangeFor(
  period: Period,
  now: Date = new Date(),
): { from: Date; to: Date; label: string } {
  if (period === 'daily') {
    const from = startOfDay(now)
    const to = endOfDay(now)
    return {
      from,
      to,
      label: `Today · ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`,
    }
  }
  if (period === 'weekly') {
    const from = startOfDay(addDays(now, -6))
    const to = endOfDay(now)
    const sameMonth = from.getMonth() === to.getMonth()
    const label = sameMonth
      ? `${from.getDate()} – ${to.getDate()} ${MONTHS[to.getMonth()]} ${to.getFullYear()}`
      : `${from.getDate()} ${MONTHS[from.getMonth()]} – ${to.getDate()} ${MONTHS[to.getMonth()]}`
    return { from, to, label }
  }
  const from = new Date(now.getFullYear(), now.getMonth(), 1)
  const to = endOfDay(now)
  return { from, to, label: `${MONTHS[now.getMonth()]} ${now.getFullYear()}` }
}

function orderTime(o: AnalyticsOrder): Date {
  return new Date(o.paidAt || o.createdAt)
}

function isPaid(o: AnalyticsOrder): boolean {
  if (o.status === 'paid') return true
  if (o.status === 'voided' || o.status === 'open') return false
  return Boolean(o.paidAt)
}

export function paidInRange(data: AnalyticsData, from: Date, to: Date): AnalyticsOrder[] {
  const a = from.getTime()
  const b = to.getTime()
  return data.orders.filter((o) => {
    if (!isPaid(o)) return false
    const t = orderTime(o).getTime()
    return t >= a && t <= b
  })
}

/* ------------------------------------------------------------------ */
/* Aggregation                                                         */
/* ------------------------------------------------------------------ */

export interface ItemRow {
  itemId: string
  name: string
  categoryId: string
  categoryName: string
  color: string
  qty: number
  revenue: number
  cost: number
  profit: number
  margin: number
}

export interface Slice {
  key: string
  name: string
  value: number
  color: string
  pct: number
  qty?: number
  orders?: number
}

export interface Summary {
  sales: number
  cost: number
  profit: number
  margin: number
  orders: number
  avgBill: number
  itemsSold: number
}

function lineFactor(o: AnalyticsOrder): number {
  const computed = o.lines.reduce((acc, l) => acc + l.price * l.qty, 0)
  const sub = o.subtotal > 0 ? o.subtotal : computed
  if (sub <= 0) return 1
  const factor = (sub - (o.discount || 0)) / sub
  return Math.max(0, Math.min(1.15, factor))
}

export function summarize(orders: AnalyticsOrder[]): Summary {
  let sales = 0
  let cost = 0
  let items = 0
  let billed = 0
  for (const o of orders) {
    const f = lineFactor(o)
    for (const l of o.lines) {
      sales += l.price * l.qty * f
      cost += l.cost * l.qty
      items += l.qty
    }
    billed += o.total || 0
  }
  const profit = sales - cost
  return {
    sales,
    cost,
    profit,
    margin: sales > 0 ? (profit / sales) * 100 : 0,
    orders: orders.length,
    avgBill: orders.length ? billed / orders.length : 0,
    itemsSold: items,
  }
}

function categoryInfo(data: AnalyticsData) {
  const map = new Map<string, AnalyticsCategory>()
  for (const c of data.categories) map.set(c.id, c)
  for (const m of data.menu) {
    if (!map.has(m.categoryId)) {
      map.set(m.categoryId, {
        id: m.categoryId,
        name: CATEGORY_NAMES[m.categoryId] ?? m.categoryId,
        color: CATEGORY_COLORS[m.categoryId] ?? '#94a3b8',
      })
    }
  }
  return map
}

export function itemRows(data: AnalyticsData, orders: AnalyticsOrder[]): ItemRow[] {
  const cats = categoryInfo(data)
  const rows = new Map<string, ItemRow>()
  const menuMap = new Map<string, AnalyticsMenuItem>()
  for (const m of data.menu) menuMap.set(m.id, m)

  for (const m of data.menu) {
    const cat = cats.get(m.categoryId)
    rows.set(m.id, {
      itemId: m.id,
      name: m.name,
      categoryId: m.categoryId,
      categoryName: cat?.name ?? m.categoryId,
      color: cat?.color ?? '#94a3b8',
      qty: 0,
      revenue: 0,
      cost: 0,
      profit: 0,
      margin: 0,
    })
  }

  for (const o of orders) {
    const f = lineFactor(o)
    for (const l of o.lines) {
      let row = rows.get(l.itemId)
      if (!row) {
        const menuItem = menuMap.get(l.itemId)
        const categoryId = menuItem?.categoryId ?? 'other'
        const cat = cats.get(categoryId)
        row = {
          itemId: l.itemId,
          name: l.name || menuItem?.name || l.itemId,
          categoryId,
          categoryName: cat?.name ?? CATEGORY_NAMES[categoryId] ?? 'Other',
          color: cat?.color ?? CATEGORY_COLORS[categoryId] ?? '#94a3b8',
          qty: 0,
          revenue: 0,
          cost: 0,
          profit: 0,
          margin: 0,
        }
        rows.set(l.itemId, row)
      }
      const revenue = l.price * l.qty * f
      const cost = l.cost * l.qty
      row.qty += l.qty
      row.revenue += revenue
      row.cost += cost
      row.profit += revenue - cost
    }
  }

  const list = Array.from(rows.values())
  for (const r of list) r.margin = r.revenue > 0 ? (r.profit / r.revenue) * 100 : 0
  return list
}

export function categorySlices(rows: ItemRow[]): Slice[] {
  const map = new Map<string, Slice>()
  for (const r of rows) {
    let s = map.get(r.categoryId)
    if (!s) {
      s = { key: r.categoryId, name: r.categoryName, value: 0, color: r.color, pct: 0, qty: 0 }
      map.set(r.categoryId, s)
    }
    s.value += r.revenue
    s.qty = (s.qty ?? 0) + r.qty
  }
  const list = Array.from(map.values()).filter((s) => s.value > 0)
  const total = list.reduce((acc, s) => acc + s.value, 0)
  for (const s of list) s.pct = total > 0 ? (s.value / total) * 100 : 0
  return list.sort((a, b) => b.value - a.value)
}

export function orderTypeSlices(orders: AnalyticsOrder[]): Slice[] {
  const map = new Map<string, Slice>()
  for (const o of orders) {
    const meta = ORDER_TYPE_META[o.type] ?? { name: o.type, color: '#94a3b8' }
    let s = map.get(o.type)
    if (!s) {
      s = { key: o.type, name: meta.name, value: 0, color: meta.color, pct: 0, orders: 0 }
      map.set(o.type, s)
    }
    s.value += o.total || 0
    s.orders = (s.orders ?? 0) + 1
  }
  const list = Array.from(map.values())
  const total = list.reduce((acc, s) => acc + s.value, 0)
  for (const s of list) s.pct = total > 0 ? (s.value / total) * 100 : 0
  return list.sort((a, b) => b.value - a.value)
}

export function paymentSlices(orders: AnalyticsOrder[]): Slice[] {
  const map = new Map<string, Slice>()
  for (const o of orders) {
    const payments = o.payments ?? []
    for (const p of payments) {
      const meta = PAYMENT_META[p.method] ?? { name: p.method, color: '#94a3b8' }
      let s = map.get(p.method)
      if (!s) {
        s = { key: p.method, name: meta.name, value: 0, color: meta.color, pct: 0 }
        map.set(p.method, s)
      }
      s.value += p.amount || 0
    }
  }
  const list = Array.from(map.values()).filter((s) => s.value > 0)
  const total = list.reduce((acc, s) => acc + s.value, 0)
  for (const s of list) s.pct = total > 0 ? (s.value / total) * 100 : 0
  return list.sort((a, b) => b.value - a.value)
}

export interface SeriesPoint {
  key: string
  label: string
  sales: number
  profit: number
  orders: number
}

export function seriesFor(
  orders: AnalyticsOrder[],
  period: Period,
  from: Date,
  to: Date,
): SeriesPoint[] {
  if (period === 'daily') {
    const points: SeriesPoint[] = []
    for (let h = 10; h <= 23; h += 1) {
      points.push({
        key: String(h),
        label: `${h > 12 ? h - 12 : h}${h >= 12 ? 'p' : 'a'}`,
        sales: 0,
        profit: 0,
        orders: 0,
      })
    }
    for (const o of orders) {
      const h = orderTime(o).getHours()
      if (h < 10 || h > 23) continue
      const p = points[h - 10]
      const f = lineFactor(o)
      for (const l of o.lines) {
        p.sales += l.price * l.qty * f
        p.profit += (l.price * f - l.cost) * l.qty
      }
      p.orders += 1
    }
    return points
  }

  if (period === 'weekly') {
    const points: SeriesPoint[] = []
    for (let i = 0; i < 7; i += 1) {
      const d = addDays(startOfDay(from), i)
      points.push({
        key: dayKey(d),
        label: `${WEEKDAYS[d.getDay()]} ${d.getDate()}`,
        sales: 0,
        profit: 0,
        orders: 0,
      })
    }
    const index = new Map(points.map((p, i) => [p.key, i]))
    for (const o of orders) {
      const idx = index.get(dayKey(orderTime(o)))
      if (idx === undefined) continue
      const p = points[idx]
      const f = lineFactor(o)
      for (const l of o.lines) {
        p.sales += l.price * l.qty * f
        p.profit += (l.price * f - l.cost) * l.qty
      }
      p.orders += 1
    }
    return points
  }

  const points: SeriesPoint[] = []
  const last = to.getDate()
  for (let day = 1; day <= last; day += 1) {
    const d = new Date(from.getFullYear(), from.getMonth(), day)
    points.push({
      key: dayKey(d),
      label: String(day),
      sales: 0,
      profit: 0,
      orders: 0,
    })
  }
  const index = new Map(points.map((p, i) => [p.key, i]))
  for (const o of orders) {
    const idx = index.get(dayKey(orderTime(o)))
    if (idx === undefined) continue
    const p = points[idx]
    const f = lineFactor(o)
    for (const l of o.lines) {
      p.sales += l.price * l.qty * f
      p.profit += (l.price * f - l.cost) * l.qty
    }
    p.orders += 1
  }
  return points
}

export interface HeatDay {
  key: string
  label: string
  date: Date
}

export interface HeatCell {
  dayIndex: number
  hour: number
  orders: number
  sales: number
}

export interface Heatmap {
  days: HeatDay[]
  hours: number[]
  cells: HeatCell[]
  max: number
}

export function heatmapFor(orders: AnalyticsOrder[], from: Date, to: Date): Heatmap {
  const start = startOfDay(from)
  const end = startOfDay(to)
  const dayCount = Math.min(14, Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1))
  const first = addDays(end, -(dayCount - 1))
  const days: HeatDay[] = []
  for (let i = 0; i < dayCount; i += 1) {
    const d = addDays(first, i)
    days.push({ key: dayKey(d), label: `${WEEKDAYS[d.getDay()]} ${d.getDate()}`, date: d })
  }
  const hours: number[] = []
  for (let h = 11; h <= 23; h += 1) hours.push(h)

  const index = new Map(days.map((d, i) => [d.key, i]))
  const buckets = new Map<string, HeatCell>()
  for (const day of days) {
    for (const hour of hours) {
      buckets.set(`${day.key}:${hour}`, { dayIndex: index.get(day.key) ?? 0, hour, orders: 0, sales: 0 })
    }
  }
  for (const o of orders) {
    const t = orderTime(o)
    const dk = dayKey(t)
    const hour = t.getHours()
    const cell = buckets.get(`${dk}:${hour}`)
    if (!cell) continue
    cell.orders += 1
    cell.sales += o.total || 0
  }
  const cells = Array.from(buckets.values())
  const max = cells.reduce((m, c) => Math.max(m, c.orders), 0)
  return { days, hours, cells, max }
}

export function bestSellers(rows: ItemRow[], n = 10): ItemRow[] {
  return [...rows]
    .filter((r) => r.qty > 0)
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, n)
}

export function slowMovers(data: AnalyticsData, rows: ItemRow[], n = 6): ItemRow[] {
  const byId = new Map(rows.map((r) => [r.itemId, r]))
  const activeMenu = data.menu.filter((m) => m.active !== false)
  const list = activeMenu.map((m) => byId.get(m.id)).filter((r): r is ItemRow => Boolean(r))
  const pool = list.length ? list : rows
  return [...pool]
    .sort((a, b) => a.qty - b.qty || a.revenue - b.revenue)
    .slice(0, n)
}

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

export function rowsToCsv(rows: ItemRow[]): string {
  const header = ['Item', 'Category', 'Qty sold', 'Revenue (PKR)', 'Cost (PKR)', 'Net profit (PKR)', 'Margin %']
  const escape = (v: string | number) => {
    const s = String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const lines = [header.join(',')]
  for (const r of rows) {
    lines.push(
      [
        escape(r.name),
        escape(r.categoryName),
        r.qty,
        Math.round(r.revenue),
        Math.round(r.cost),
        Math.round(r.profit),
        r.margin.toFixed(1),
      ].join(','),
    )
  }
  return lines.join('\n')
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/* ------------------------------------------------------------------ */
/* Loading (with deterministic fallback so the page is never empty)    */
/* ------------------------------------------------------------------ */

export const STORAGE_KEY = 'tikkapos-v1'

function num(v: unknown, fallback = 0): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

function normalize(raw: unknown): AnalyticsData | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const orders = Array.isArray(r.orders) ? (r.orders as AnalyticsOrder[]) : null
  const menu = Array.isArray(r.menu) ? (r.menu as AnalyticsMenuItem[]) : null
  if (!orders || !menu) return null
  const categories = Array.isArray(r.categories) ? (r.categories as AnalyticsCategory[]) : []
  return {
    categories: categories.map((c) => ({
      id: String(c.id),
      name: String(c.name ?? CATEGORY_NAMES[c.id] ?? c.id),
      nameUr: c.nameUr,
      color: c.color || CATEGORY_COLORS[c.id] || '#94a3b8',
    })),
    menu: menu.map((m) => ({
      id: String(m.id),
      name: String(m.name ?? m.id),
      categoryId: String(m.categoryId ?? 'other'),
      price: num(m.price),
      cost: num(m.cost),
      active: m.active !== false,
    })),
    orders: orders.map((o) => ({
      ...o,
      lines: Array.isArray(o.lines)
        ? o.lines.map((l) => ({
            id: l.id,
            itemId: String(l.itemId),
            name: String(l.name ?? ''),
            qty: num(l.qty),
            price: num(l.price),
            cost: num(l.cost),
          }))
        : [],
      discount: num(o.discount),
      subtotal: num(o.subtotal),
      total: num(o.total),
      payments: Array.isArray(o.payments)
        ? o.payments.map((p) => ({ method: String(p.method), amount: num(p.amount) }))
        : [],
    })),
    settings: r.settings as AnalyticsData['settings'],
  }
}

/**
 * Live analytics snapshot from the shared store.
 *
 * Narrow selectors keep the page independent of session/action churn, and the
 * memoised object keeps slice identities stable so every `useMemo` below only
 * recomputes when orders (or the menu) actually change.
 */
export function useAnalyticsData(): AnalyticsData {
  const categories = useStore((s) => s.categories)
  const menu = useStore((s) => s.menu)
  const orders = useStore((s) => s.orders)
  const settings = useStore((s) => s.settings)

  return useMemo<AnalyticsData>(() => {
    if (!Array.isArray(orders) || orders.length === 0) {
      // Store still hydrating — deterministic demo set, built once per change.
      return buildFallbackData()
    }
    return {
      categories,
      menu,
      orders,
      settings,
    }
  }, [categories, menu, orders, settings])
}

export function loadAnalyticsData(): AnalyticsData {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, unknown>
        const state = (parsed.state ?? parsed) as Record<string, unknown>
        const data = normalize(state)
        if (data && data.orders.length > 0) return data
        if (data) return data
      }
    } catch {
      /* corrupt / unavailable storage — fall through to demo fallback */
    }
  }
  return buildFallbackData()
}

/* ------------------------------------------------------------------ */
/* Fallback demo data (only used when the shared seed isn't there yet) */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FALLBACK_MENU: Array<[string, string, string, number, number, number]> = [
  ['m-leg-fry', 'Leg Fry', 'fry', 600, 360, 8],
  ['m-seena-fry', 'Seena Fry', 'fry', 700, 430, 7],
  ['m-chicken-kabab-fry', 'Chicken Kabab Fry', 'fry', 600, 370, 6],
  ['m-beef-kabab-fry', 'Beef Kabab Fry', 'fry', 600, 380, 6],
  ['m-tikka-fry', 'Tikka Fry', 'fry', 650, 400, 6],
  ['m-malai-boti-fry', 'Malai Boti Fry', 'fry', 850, 520, 4],
  ['m-jalfrezi', 'Jalfrezi', 'fry', 900, 560, 3],
  ['m-fish', 'Fish', 'fry', 1400, 900, 1],
  ['m-raita', 'Raita', 'fry', 20, 8, 10],
  ['m-salad', 'Salad', 'fry', 10, 4, 9],
  ['m-leg-piece', 'Leg Piece', 'bbq', 350, 210, 9],
  ['m-seena-piece', 'Seena Piece', 'bbq', 400, 250, 8],
  ['m-chicken-kabab', 'Chicken Kabab', 'bbq', 170, 100, 10],
  ['m-beef-kabab', 'Beef Kabab', 'bbq', 170, 105, 9],
  ['m-tikka-boti', 'Tikka Boti', 'bbq', 180, 110, 10],
  ['m-green-boti', 'Green Boti', 'bbq', 230, 145, 7],
  ['m-malai-boti', 'Malai Boti', 'bbq', 250, 155, 8],
  ['m-chatkhara-boti', 'Chatkhara Boti', 'bbq', 230, 140, 6],
  ['m-malai-leg', 'Malai Leg', 'bbq', 430, 270, 5],
  ['m-malai-seena', 'Malai Seena', 'bbq', 480, 300, 4],
  ['m-chicken-karahi', 'Chicken Karahi', 'karahi', 1600, 980, 8],
  ['m-beef-karahi', 'Beef Karahi', 'karahi', 2000, 1250, 6],
  ['m-chicken-achari', 'Chicken Achari Karahi', 'karahi', 1900, 1180, 5],
  ['m-beef-achari', 'Beef Achari Karahi', 'karahi', 2100, 1320, 3],
  ['m-creamy-chicken', 'Creamy Chicken Karahi', 'karahi', 1800, 1120, 4],
  ['m-creamy-beef', 'Creamy Beef Karahi', 'karahi', 2100, 1330, 2],
  ['m-wp-chicken', 'White Pepper Chicken Karahi', 'karahi', 1800, 1100, 3],
  ['m-wp-beef', 'White Pepper Beef Karahi', 'karahi', 2100, 1310, 2],
  ['m-sada-naan', 'Sada Naan', 'tandoor', 30, 12, 12],
  ['m-roghni', 'Special Roghni Naan', 'tandoor', 50, 20, 10],
  ['m-khameeri', 'Khameeri Roti', 'tandoor', 25, 10, 10],
  ['m-special-khameeri', 'Special Khameeri Roti', 'tandoor', 30, 12, 9],
  ['m-paratha', 'Tandoori Paratha', 'tandoor', 60, 25, 6],
  ['m-sada-roti', 'Sada Roti', 'tandoor', 20, 8, 8],
  ['m-chapati', 'Chapati', 'tandoor', 20, 8, 8],
]

function buildFallbackData(): AnalyticsData {
  const rand = mulberry32(0x7a11_2026)
  const now = new Date()
  const categories: AnalyticsCategory[] = ['fry', 'bbq', 'karahi', 'tandoor'].map((id) => ({
    id,
    name: CATEGORY_NAMES[id],
    color: CATEGORY_COLORS[id],
  }))
  const menu: AnalyticsMenuItem[] = FALLBACK_MENU.map(([id, name, categoryId, price, cost]) => ({
    id,
    name,
    categoryId,
    price,
    cost,
    active: true,
  }))
  const weighted: string[] = []
  for (const [id, , , , , weight] of FALLBACK_MENU) {
    for (let i = 0; i < weight; i += 1) weighted.push(id)
  }
  const menuById = new Map(menu.map((m) => [m.id, m]))
  const types = ['dine-in', 'dine-in', 'dine-in', 'takeaway', 'takeaway', 'delivery']
  const methods = ['cash', 'cash', 'cash', 'card', 'easypaisa', 'jazzcash']
  const orders: AnalyticsOrder[] = []
  let seq = 0

  for (let offset = 34; offset >= 0; offset -= 1) {
    const date = addDays(startOfDay(now), -offset)
    const weekend = date.getDay() === 0 || date.getDay() === 6
    const count = 45 + Math.floor(rand() * 40) + (weekend ? 22 : 0)
    for (let i = 0; i < count; i += 1) {
      const hourRoll = rand()
      const hour =
        hourRoll < 0.1 ? 12 : hourRoll < 0.3 ? 13 : hourRoll < 0.42 ? 14 : hourRoll < 0.5 ? 16 : hourRoll < 0.68 ? 19 : hourRoll < 0.88 ? 20 : 21
      const minute = Math.floor(rand() * 60)
      const created = new Date(date)
      created.setHours(hour, minute, Math.floor(rand() * 60), 0)
      if (offset === 0 && created.getTime() > now.getTime()) continue
      const type = types[Math.floor(rand() * types.length)]
      const lineCount = 1 + Math.floor(rand() * 3)
      const chosen = new Set<string>()
      let guard = 0
      while (chosen.size < lineCount && guard < 20) {
        chosen.add(weighted[Math.floor(rand() * weighted.length)])
        guard += 1
      }
      const lines: AnalyticsLine[] = Array.from(chosen).map((id) => {
        const m = menuById.get(id)!
        const qty = m.price < 100 ? 1 + Math.floor(rand() * 3) : 1
        return {
          id: `l-${seq}-${id}`,
          itemId: id,
          name: m.name,
          qty,
          price: m.price,
          cost: m.cost,
        }
      })
      const subtotal = lines.reduce((acc, l) => acc + l.price * l.qty, 0)
      const discount = rand() < 0.08 ? Math.round((subtotal * 0.05) / 10) * 10 : 0
      const delivery = type === 'delivery' ? 150 : 0
      const total = subtotal - discount + delivery
      const method = methods[Math.floor(rand() * methods.length)]
      seq += 1
      orders.push({
        id: `fallback-${seq}`,
        orderNo: `NP-${String(10000 + seq).slice(-5)}`,
        createdAt: created.toISOString(),
        paidAt: created.toISOString(),
        type,
        status: 'paid',
        lines,
        discount,
        subtotal,
        total,
        deliveryCharge: delivery,
        payments: [{ method, amount: total }],
      })
    }
  }

  return { categories, menu, orders }
}
