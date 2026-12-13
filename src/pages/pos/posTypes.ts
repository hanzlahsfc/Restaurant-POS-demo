/**
 * Local helpers + types for the POS screen (Agent 2).
 * Pure functions only — no React, no store access.
 */

import type { Customer, Order, OrderType, Payment, PaymentMethod } from '../../lib/types'

export interface PosSetup {
  type: OrderType
  tableId?: string
  guests: number
  customer: Customer
  riderId?: string
}

export interface PaymentRow {
  id: string
  method: PaymentMethod
  amount: number
  tendered?: number
}

export const EMPTY_CUSTOMER: Customer = { name: '', phone: '', address: '' }

export function setupFromOrder(order: Order): PosSetup {
  return {
    type: order.type,
    tableId: order.tableId,
    guests: order.guests ?? 2,
    customer: order.customer ?? { ...EMPTY_CUSTOMER },
    riderId: order.riderId,
  }
}

export function defaultSetup(type: OrderType = 'dine-in'): PosSetup {
  return { type, guests: 2, customer: { ...EMPTY_CUSTOMER } }
}

export type OrderWithTotals = Order

export interface Totals {
  subtotal: number
  discount: number
  delivery: number
  tax: number
  total: number
  itemCount: number
}

/** Mirror of the store's totals maths so the ticket always matches settleOrder. */
export function billTotals(
  order: Order | null | undefined,
  taxRate = 0,
): Totals {
  if (!order) {
    return { subtotal: 0, discount: 0, delivery: 0, tax: 0, total: 0, itemCount: 0 }
  }
  const subtotal = round(order.lines.reduce((sum, line) => sum + line.price * line.qty, 0))
  const discount = Math.max(0, order.discount || 0)
  const delivery = order.type === 'delivery' ? order.deliveryCharge || 0 : 0
  const taxable = Math.max(0, subtotal - discount)
  const tax = round(taxable * ((taxRate || 0) / 100))
  return {
    subtotal,
    discount,
    delivery,
    tax,
    total: round(taxable + delivery + tax),
    itemCount: order.lines.reduce((sum, line) => sum + line.qty, 0),
  }
}

export function round(value: number): number {
  return Math.round((Number.isFinite(value) ? value : 0) * 100) / 100
}

/** Split a bill into `people` equal shares; the last share absorbs rounding. */
export function splitEqually(total: number, people: number): number[] {
  const n = Math.max(1, Math.floor(people))
  const cents = Math.round(Math.max(0, total) * 100)
  const base = Math.floor(cents / n)
  const shares = Array.from({ length: n }, () => base / 100)
  shares[n - 1] = round((cents - base * (n - 1)) / 100)
  return shares
}

export function changeFor(row: PaymentRow): number {
  if (row.method !== 'cash') return 0
  if (typeof row.tendered !== 'number') return 0
  return Math.max(0, round(row.tendered - row.amount))
}

export function toPayments(rows: PaymentRow[]): Payment[] {
  return rows
    .filter((row) => row.amount > 0)
    .map((row) => {
      const change = changeFor(row)
      return {
        method: row.method,
        amount: round(row.amount),
        ...(row.method === 'cash' && typeof row.tendered === 'number'
          ? { tendered: round(row.tendered), change }
          : {}),
      }
    })
}

export const METHOD_META: Record<
  PaymentMethod,
  { label: string; tone: string; ring: string; soft: string }
> = {
  cash: {
    label: 'Cash',
    tone: 'text-emerald-600 dark:text-emerald-300',
    ring: 'border-emerald-500/60 bg-emerald-500/10',
    soft: 'hover:border-emerald-500/40',
  },
  card: {
    label: 'Card',
    tone: 'text-sky-600 dark:text-sky-300',
    ring: 'border-sky-500/60 bg-sky-500/10',
    soft: 'hover:border-sky-500/40',
  },
  easypaisa: {
    label: 'EasyPaisa',
    tone: 'text-lime-600 dark:text-lime-300',
    ring: 'border-lime-500/60 bg-lime-500/10',
    soft: 'hover:border-lime-500/40',
  },
  jazzcash: {
    label: 'JazzCash',
    tone: 'text-rose-600 dark:text-rose-300',
    ring: 'border-rose-500/60 bg-rose-500/10',
    soft: 'hover:border-rose-500/40',
  },
}

export const PAYMENT_METHODS: PaymentMethod[] = ['cash', 'card', 'easypaisa', 'jazzcash']

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  'dine-in': 'Dine-in',
  takeaway: 'Takeaway',
  delivery: 'Home Delivery',
}
