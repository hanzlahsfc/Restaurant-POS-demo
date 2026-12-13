/**
 * Reports — shared data helpers (Agent 6).
 *
 * Pure functions over DemoData. Analytics owns the headline maths; this file
 * adds report-specific bucketing (order types per period), shift drawer maths,
 * log filtering and a tiny CSV writer.
 */

import type {
  AuditLog,
  DemoData,
  DrawerEvent,
  Order,
  Shift,
  VoidEntry,
} from '../../lib/types'
import type { Period } from '../../lib/analytics'

/* ------------------------------------------------------------------ */
/* Periods                                                             */
/* ------------------------------------------------------------------ */

export const PERIOD_COUNTS: Record<Period, number> = {
  daily: 14,
  weekly: 8,
  monthly: 6,
}

export const PERIOD_LABELS: Record<Period, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
}

export interface Bucket {
  key: string
  label: string
  from: Date
  to: Date
}

const startOfDay = (input: Date): Date => {
  const d = new Date(input)
  d.setHours(0, 0, 0, 0)
  return d
}

const endOfDay = (input: Date): Date => {
  const d = new Date(input)
  d.setHours(23, 59, 59, 999)
  return d
}

const addDays = (input: Date, days: number): Date => {
  const d = new Date(input)
  d.setDate(d.getDate() + days)
  return d
}

const startOfWeek = (input: Date): Date => {
  const d = startOfDay(input)
  const offset = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - offset)
  return d
}

const startOfMonth = (input: Date): Date => {
  const d = startOfDay(input)
  d.setDate(1)
  return d
}

const endOfMonth = (input: Date): Date => {
  const d = startOfMonth(input)
  d.setMonth(d.getMonth() + 1)
  d.setDate(0)
  d.setHours(23, 59, 59, 999)
  return d
}

const addMonths = (input: Date, months: number): Date => {
  const d = new Date(input)
  d.setMonth(d.getMonth() + months)
  return d
}

const pad = (n: number): string => String(n).padStart(2, '0')

export function dayKey(input: Date): string {
  return `${input.getFullYear()}-${pad(input.getMonth() + 1)}-${pad(input.getDate())}`
}

const monthKey = (input: Date): string => `${input.getFullYear()}-${pad(input.getMonth() + 1)}`

export function shortDate(input: Date): string {
  return input.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

const monthLabel = (input: Date): string =>
  input.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })

const rangeLabel = (from: Date, to: Date): string => `${shortDate(from)} – ${shortDate(to)}`

/** Same buckets Agent 20's periodTable uses — last `count` periods, oldest first. */
export function periodBuckets(period: Period, count: number, now = new Date()): Bucket[] {
  const today = startOfDay(now)
  const size = Math.max(1, Math.floor(count) || 1)
  const buckets: Bucket[] = []

  if (period === 'weekly') {
    const current = startOfWeek(today)
    for (let i = size - 1; i >= 0; i--) {
      const from = addDays(current, -7 * i)
      const natural = endOfDay(addDays(from, 6))
      const to = natural.getTime() > endOfDay(today).getTime() ? endOfDay(today) : natural
      buckets.push({ key: dayKey(from), label: rangeLabel(from, to), from, to })
    }
    return buckets
  }

  if (period === 'monthly') {
    const current = startOfMonth(today)
    for (let i = size - 1; i >= 0; i--) {
      const from = startOfMonth(addMonths(current, -i))
      const natural = endOfMonth(from)
      const to = natural.getTime() > endOfDay(today).getTime() ? endOfDay(today) : natural
      buckets.push({ key: monthKey(from), label: monthLabel(from), from, to })
    }
    return buckets
  }

  for (let i = size - 1; i >= 0; i--) {
    const from = addDays(today, -i)
    buckets.push({ key: dayKey(from), label: shortDate(from), from, to: endOfDay(from) })
  }
  return buckets
}

/** Window covering the whole report table (first bucket start → now). */
export function spanFor(period: Period, count: number, now = new Date()): { from: Date; to: Date } {
  const buckets = periodBuckets(period, count, now)
  return {
    from: buckets[0]?.from ?? startOfDay(now),
    to: endOfDay(now),
  }
}

/* ------------------------------------------------------------------ */
/* Order types per period                                              */
/* ------------------------------------------------------------------ */

export interface TypeCell {
  orders: number
  sales: number
}

export interface TypeBucket extends Bucket {
  dineIn: TypeCell
  takeaway: TypeCell
  delivery: TypeCell
  orders: number
  sales: number
}

const emptyCell = (): TypeCell => ({ orders: 0, sales: 0 })

const orderTime = (order: Order): number => {
  const t = new Date(order.paidAt || order.createdAt).getTime()
  return Number.isFinite(t) ? t : NaN
}

export function orderTypesByPeriod(
  data: DemoData,
  period: Period,
  count: number,
  now = new Date(),
): TypeBucket[] {
  const buckets = periodBuckets(period, count, now).map((bucket) => ({
    ...bucket,
    dineIn: emptyCell(),
    takeaway: emptyCell(),
    delivery: emptyCell(),
    orders: 0,
    sales: 0,
  }))

  const index = new Map<string, TypeBucket>()
  buckets.forEach((bucket) => index.set(bucket.key, bucket))

  for (const order of data.orders) {
    if (order.status !== 'paid') continue
    const t = orderTime(order)
    if (!Number.isFinite(t)) continue
    const when = new Date(t)
    const key =
      period === 'weekly'
        ? dayKey(startOfWeek(when))
        : period === 'monthly'
          ? monthKey(when)
          : dayKey(when)
    const bucket = index.get(key)
    if (!bucket) continue

    const cell =
      order.type === 'dine-in' ? bucket.dineIn : order.type === 'takeaway' ? bucket.takeaway : bucket.delivery
    cell.orders += 1
    cell.sales += order.total
    bucket.orders += 1
    bucket.sales += order.total
  }

  for (const bucket of buckets) {
    bucket.sales = Math.round(bucket.sales * 100) / 100
    bucket.dineIn.sales = Math.round(bucket.dineIn.sales * 100) / 100
    bucket.takeaway.sales = Math.round(bucket.takeaway.sales * 100) / 100
    bucket.delivery.sales = Math.round(bucket.delivery.sales * 100) / 100
  }
  return buckets
}

/* ------------------------------------------------------------------ */
/* Shifts                                                              */
/* ------------------------------------------------------------------ */

export interface ShiftMetrics {
  shift: Shift
  cashierName: string
  orders: number
  cashSales: number
  expected: number
  counted?: number
  /** counted − expected. Positive = over, negative = short. */
  difference?: number
}

export function userName(data: DemoData, userId: string | undefined): string {
  if (!userId) return '—'
  return data.users.find((u) => u.id === userId)?.name ?? userId
}

export function shiftMetrics(data: DemoData, shift: Shift): ShiftMetrics {
  let orders = 0
  let cashSales = 0
  for (const order of data.orders) {
    if (order.status !== 'paid' || order.shiftId !== shift.id) continue
    orders += 1
    for (const payment of order.payments) {
      if (payment.method === 'cash') cashSales += payment.amount || 0
    }
  }
  cashSales = Math.round(cashSales * 100) / 100
  const expected =
    typeof shift.expectedCash === 'number'
      ? shift.expectedCash
      : Math.round((shift.openingCash + cashSales) * 100) / 100
  const counted = typeof shift.closingCash === 'number' ? shift.closingCash : undefined
  const difference = typeof counted === 'number' ? Math.round((counted - expected) * 100) / 100 : undefined
  return {
    shift,
    cashierName: userName(data, shift.cashierId),
    orders,
    cashSales,
    expected,
    counted,
    difference,
  }
}

export function allShiftMetrics(data: DemoData): ShiftMetrics[] {
  return [...data.shifts]
    .sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime())
    .map((shift) => shiftMetrics(data, shift))
}

/* ------------------------------------------------------------------ */
/* Logs                                                                */
/* ------------------------------------------------------------------ */

export type LogRange = 'today' | '7d' | '30d' | 'all'

export const LOG_RANGE_LABELS: Record<LogRange, string> = {
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  all: 'All time',
}

export function logBounds(range: LogRange, now = new Date()): { from: Date; to: Date } {
  const to = endOfDay(now)
  if (range === 'today') return { from: startOfDay(now), to }
  if (range === '7d') return { from: startOfDay(addDays(now, -6)), to }
  if (range === '30d') return { from: startOfDay(addDays(now, -29)), to }
  return { from: new Date(2000, 0, 1), to }
}

export function inBounds(iso: string | undefined, from: Date, to: Date): boolean {
  if (!iso) return false
  const t = new Date(iso).getTime()
  if (!Number.isFinite(t)) return false
  return t >= from.getTime() && t <= to.getTime()
}

export interface DrawerRow {
  event: DrawerEvent
  user: string
  orderNo: string
  shiftShort: string
}

export const DRAWER_REASON_LABELS: Record<DrawerEvent['reason'], string> = {
  sale: 'Sale',
  manual: 'Manual',
  'shift-open': 'Shift open',
  'shift-close': 'Shift close',
}

export function drawerRows(data: DemoData): DrawerRow[] {
  const orderNo = new Map(data.orders.map((order) => [order.id, order.orderNo]))
  return [...data.drawerEvents]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((event) => ({
      event,
      user: userName(data, event.userId),
      orderNo: event.orderId ? orderNo.get(event.orderId) ?? '—' : '—',
      shiftShort: event.shiftId ? shortId(event.shiftId) : '—',
    }))
}

export interface VoidRow {
  entry: VoidEntry
  requestedByName: string
  approvedByName: string
}

export function voidRows(data: DemoData): VoidRow[] {
  return [...data.voids]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((entry) => ({
      entry,
      requestedByName: userName(data, entry.requestedBy),
      approvedByName: userName(data, entry.approvedBy),
    }))
}

export interface AuditRow {
  entry: AuditLog
  user: string
  group: string
}

export const AUDIT_GROUP_LABELS: Record<string, string> = {
  order: 'Orders',
  shift: 'Shifts',
  stock: 'Stock',
  menu: 'Menu',
  drawer: 'Drawer',
  other: 'Other',
}

const ACTION_LABELS: Record<string, string> = {
  'order.settle': 'Order settled',
  'order.void': 'Order voided',
  'shift.open': 'Shift opened',
  'shift.close': 'Shift closed',
  'stock.restock': 'Stock restocked',
  'stock.adjust': 'Stock adjusted',
  'stock.wastage': 'Wastage logged',
  'menu.add': 'Menu item added',
}

export function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function auditGroup(action: string): string {
  const prefix = action.split('.')[0]
  return prefix in AUDIT_GROUP_LABELS ? prefix : 'other'
}

export function auditRows(data: DemoData): AuditRow[] {
  return [...data.auditLog]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((entry) => ({
      entry,
      user: userName(data, entry.userId),
      group: auditGroup(entry.action),
    }))
}

/* ------------------------------------------------------------------ */
/* Small formatting helpers                                            */
/* ------------------------------------------------------------------ */

export function shortId(id: string): string {
  const clean = id.replace(/[^a-zA-Z0-9]/g, '')
  return clean.slice(-6).toUpperCase()
}

export function pct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : 0
}

export function marginTone(margin: number): 'good' | 'warn' | 'bad' {
  if (margin >= 25) return 'good'
  if (margin >= 10) return 'warn'
  return 'bad'
}

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

export type CsvValue = string | number | null | undefined

function csvCell(value: CsvValue): string {
  const text = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

/** Download a CSV with an Excel-friendly BOM. */
export function downloadCsv(filename: string, rows: CsvValue[][]): void {
  if (typeof document === 'undefined') return
  const body = rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${body}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
