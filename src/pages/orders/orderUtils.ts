import type { Order, OrderType, PaymentMethod } from '../../lib/types'

export type StatusFilter = 'all' | 'open' | 'paid' | 'voided'
export type TypeFilter = 'all' | OrderType
export type DatePreset = 'today' | 'yesterday' | 'week' | 'month' | 'all' | 'custom'

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  card: 'Card',
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
}

export const PAYMENT_COLORS: Record<PaymentMethod, string> = {
  cash: 'text-emerald-400',
  card: 'text-sky-400',
  easypaisa: 'text-lime-400',
  jazzcash: 'text-rose-400',
}

export const TYPE_LABELS: Record<OrderType, string> = {
  'dine-in': 'Dine-in',
  takeaway: 'Takeaway',
  delivery: 'Delivery',
}

export const STATUS_LABELS: Record<Order['status'], string> = {
  open: 'Open',
  paid: 'Paid',
  voided: 'Voided',
}

export function paymentLabel(method: string): string {
  return PAYMENT_LABELS[method as PaymentMethod] ?? method
}

export function orderPaymentLabel(order: Order): string {
  if (!order.payments || order.payments.length === 0) return '—'
  const unique = Array.from(new Set(order.payments.map((p) => p.method)))
  if (unique.length === 1) return PAYMENT_LABELS[unique[0]] ?? unique[0]
  return 'Split'
}

export function paymentSummary(order: Order): string {
  if (!order.payments || order.payments.length === 0) return 'Unpaid'
  return order.payments
    .map((p) => `${PAYMENT_LABELS[p.method] ?? p.method}`)
    .join(' + ')
}

export function itemCount(order: Order): number {
  return order.lines.reduce((sum, line) => sum + line.qty, 0)
}

export function lineTotal(order: Order): number {
  return order.lines.reduce((sum, line) => sum + line.price * line.qty, 0)
}

export function shortItemSummary(order: Order): string {
  if (!order.lines.length) return 'No items'
  const first = order.lines[0]
  if (order.lines.length === 1) return `${first.qty}× ${first.name}`
  return `${first.qty}× ${first.name} +${order.lines.length - 1}`
}

/** Local YYYY-MM-DD key (never UTC-shifted). */
export function dayKey(input: string | number | Date): string {
  const d = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function shiftDay(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, (m ?? 1) - 1, d ?? 1)
  date.setDate(date.getDate() + days)
  return dayKey(date)
}

export interface DateRange {
  /** inclusive YYYY-MM-DD */
  from?: string
  /** inclusive YYYY-MM-DD */
  to?: string
}

export function rangeForPreset(preset: DatePreset, customDate: string): DateRange {
  const today = dayKey(new Date())
  switch (preset) {
    case 'today':
      return { from: today, to: today }
    case 'yesterday': {
      const y = shiftDay(today, -1)
      return { from: y, to: y }
    }
    case 'week':
      return { from: shiftDay(today, -6), to: today }
    case 'month':
      return { from: `${today.slice(0, 7)}-01`, to: today }
    case 'custom':
      return { from: customDate || today, to: customDate || today }
    case 'all':
    default:
      return {}
  }
}

export function inRange(iso: string, range: DateRange): boolean {
  if (!range.from && !range.to) return true
  const key = dayKey(iso)
  if (!key) return false
  if (range.from && key < range.from) return false
  if (range.to && key > range.to) return false
  return true
}

export interface OrderFilters {
  query: string
  range: DateRange
  type: TypeFilter
  status: StatusFilter
}

export function filterOrders(
  orders: Order[],
  filters: OrderFilters,
  context: {
    tableName?: (id: string) => string
    cashierName?: (id: string) => string
  } = {},
): Order[] {
  const q = filters.query.trim().toLowerCase()
  return orders.filter((order) => {
    if (!inRange(order.createdAt, filters.range)) return false
    if (filters.type !== 'all' && order.type !== filters.type) return false
    if (filters.status !== 'all' && order.status !== filters.status) return false
    if (!q) return true
    const table = order.tableId ? context.tableName?.(order.tableId) ?? '' : ''
    const cashier = context.cashierName?.(order.cashierId) ?? ''
    const haystack = [
      order.orderNo,
      order.customer?.name,
      order.customer?.phone,
      order.customer?.address,
      table,
      cashier,
      order.type,
      ...order.lines.map((l) => l.name),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}

export function sortNewestFirst(orders: Order[]): Order[] {
  return [...orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )
}

export interface OrderStats {
  orders: number
  sales: number
  open: number
  voided: number
  avg: number
}

export function statsFor(orders: Order[]): OrderStats {
  let sales = 0
  let open = 0
  let voided = 0
  for (const order of orders) {
    if (order.status === 'paid') sales += order.total
    else if (order.status === 'open') open += 1
    else voided += 1
  }
  const paidCount = orders.filter((o) => o.status === 'paid').length
  return {
    orders: orders.length,
    sales,
    open,
    voided,
    avg: paidCount ? sales / paidCount : 0,
  }
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}
