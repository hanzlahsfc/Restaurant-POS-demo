/**
 * Pure helpers for the shift / cash-drawer page (Agent 14).
 * Everything here is derived from the shared domain types so the page works
 * with seeded data and with anything the POS writes while the demo is live.
 */

import { useEffect, useState } from 'react'
import type { DemoData, DrawerEvent, Order, Shift } from '../../lib/types'

/** Notes offered as one-tap quick buttons when opening a shift. */
export const QUICK_NOTES = [500, 1000, 5000] as const

/** Every note in circulation, highest first — used by the close-shift counter. */
export const CASH_DENOMS = [5000, 1000, 500, 100, 50, 20, 10] as const

export type NoteCounts = Record<number, number>

export interface ShiftMetrics {
  orders: number
  cash: number
  card: number
  wallet: number
  collected: number
  gross: number
  discounts: number
  drawerOpens: number
  expectedCash: number
  avgBill: number
}

export interface PaymentSplitRow {
  method: 'cash' | 'card' | 'easypaisa' | 'jazzcash'
  label: string
  amount: number
}

const round2 = (n: number): number => Math.round(n * 100) / 100

function timeOf(iso?: string): number {
  if (!iso) return Number.NaN
  const t = new Date(iso).getTime()
  return Number.isNaN(t) ? Number.NaN : t
}

function within(iso: string | undefined, from: number, to: number): boolean {
  const t = timeOf(iso)
  return !Number.isNaN(t) && t >= from && t <= to
}

export function shiftWindow(shift: Shift): { from: number; to: number } {
  const from = timeOf(shift.openedAt)
  const to = shift.closedAt ? timeOf(shift.closedAt) : Date.now()
  return {
    from: Number.isNaN(from) ? 0 : from,
    to: Number.isNaN(to) ? Date.now() : to,
  }
}

/**
 * Paid orders for a shift. Prefers the explicit shiftId stamp; falls back to
 * the shift time-window for legacy orders that were written before stamping.
 */
export function ordersForShift(orders: Order[], shift: Shift): Order[] {
  const tagged = orders.filter((o) => o.status === 'paid' && o.shiftId === shift.id)
  if (tagged.length > 0) return tagged
  const { from, to } = shiftWindow(shift)
  return orders.filter(
    (o) =>
      o.status === 'paid' &&
      !o.shiftId &&
      within(o.createdAt, from, to) &&
      (!o.cashierId || o.cashierId === shift.cashierId),
  )
}

export function eventsForShift(events: DrawerEvent[], shift: Shift): DrawerEvent[] {
  const tagged = events.filter((e) => e.shiftId === shift.id)
  if (tagged.length > 0) return tagged
  const { from, to } = shiftWindow(shift)
  return events.filter(
    (e) =>
      !e.shiftId &&
      within(e.createdAt, from, to) &&
      (!e.userId || e.userId === shift.cashierId),
  )
}

export function paymentSplit(orders: Order[]): PaymentSplitRow[] {
  const sum = (method: string): number =>
    orders.reduce(
      (total, order) =>
        total +
        (order.payments ?? [])
          .filter((p) => p.method === method)
          .reduce((s, p) => s + (Number(p.amount) || 0), 0),
      0,
    )

  return [
    { method: 'cash', label: 'Cash', amount: round2(sum('cash')) },
    { method: 'card', label: 'Card', amount: round2(sum('card')) },
    { method: 'easypaisa', label: 'Easypaisa', amount: round2(sum('easypaisa')) },
    { method: 'jazzcash', label: 'JazzCash', amount: round2(sum('jazzcash')) },
  ]
}

export function shiftMetrics(shift: Shift, orders: Order[], events: DrawerEvent[]): ShiftMetrics {
  const scoped = ordersForShift(orders, shift)
  const split = paymentSplit(scoped)
  const cash = split.find((s) => s.method === 'cash')?.amount ?? 0
  const card = split.find((s) => s.method === 'card')?.amount ?? 0
  const wallet =
    (split.find((s) => s.method === 'easypaisa')?.amount ?? 0) +
    (split.find((s) => s.method === 'jazzcash')?.amount ?? 0)
  const collected = round2(cash + card + wallet)
  const gross = round2(scoped.reduce((sum, o) => sum + (Number(o.subtotal) || 0), 0))
  const discounts = round2(scoped.reduce((sum, o) => sum + (Number(o.discount) || 0), 0))
  const drawerOpens = eventsForShift(events, shift).filter((e) => e.reason === 'manual').length
  const expectedCash =
    typeof shift.expectedCash === 'number' && shift.status === 'closed'
      ? shift.expectedCash
      : round2(shift.openingCash + cash)

  return {
    orders: scoped.length,
    cash: round2(cash),
    card: round2(card),
    wallet: round2(wallet),
    collected,
    gross,
    discounts,
    drawerOpens,
    expectedCash,
    avgBill: scoped.length > 0 ? round2(collected / scoped.length) : 0,
  }
}

export function closedShifts(shifts: Shift[]): Shift[] {
  return shifts
    .filter((s) => s.status === 'closed' && s.closedAt)
    .sort((a, b) => new Date(b.closedAt as string).getTime() - new Date(a.closedAt as string).getTime())
}

export function shiftDuration(shift: Shift, now = Date.now()): number {
  const from = timeOf(shift.openedAt)
  const to = shift.closedAt ? timeOf(shift.closedAt) : now
  if (Number.isNaN(from) || Number.isNaN(to)) return 0
  return Math.max(0, to - from)
}

/** "2h 14m", "14m 08s", "38s" */
export function formatDuration(ms: number, withSeconds = false): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  if (h > 0) return withSeconds ? `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s` : `${h}h ${String(m).padStart(2, '0')}m`
  if (m > 0) return withSeconds ? `${m}m ${String(s).padStart(2, '0')}s` : `${m}m`
  return `${s}s`
}

export function noteTotal(counts: NoteCounts): number {
  return CASH_DENOMS.reduce((sum, note) => sum + note * (counts[note] ?? 0), 0)
}

export function notePieces(counts: NoteCounts): number {
  return CASH_DENOMS.reduce((sum, note) => sum + (counts[note] ?? 0), 0)
}

/** Greedy note breakdown so one tap can match the expected drawer total. */
export function greedyCounts(amount: number): NoteCounts {
  let left = Math.max(0, Math.round(amount / 10) * 10)
  const counts: NoteCounts = {}
  for (const note of CASH_DENOMS) {
    const n = Math.floor(left / note)
    counts[note] = n
    left -= n * note
  }
  return counts
}

export function signedPKR(amount: number): string {
  const rounded = Math.round(amount)
  if (rounded === 0) return 'Rs 0'
  return `${rounded > 0 ? '+' : '−'}Rs ${Math.abs(rounded).toLocaleString('en-PK')}`
}

export function shortShiftId(id?: string): string {
  if (!id) return '—'
  const tail = id.replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase()
  return `#${tail}`
}

export function userName(users: DemoData['users'], id?: string): string {
  if (!id) return '—'
  return users.find((u) => u.id === id)?.name ?? '—'
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

/** A 1s tick that only mounts while it is actually needed. */
export function useNow(interval = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(id)
  }, [interval])
  return now
}

export interface DrawerReasonMeta {
  label: string
  tone: 'orange' | 'green' | 'red' | 'gray' | 'blue' | 'amber' | 'violet'
  icon: 'sale' | 'manual' | 'open' | 'close'
}

export function drawerReasonMeta(reason: DrawerEvent['reason']): DrawerReasonMeta {
  switch (reason) {
    case 'sale':
      return { label: 'Cash sale', tone: 'green', icon: 'sale' }
    case 'manual':
      return { label: 'Manual open', tone: 'amber', icon: 'manual' }
    case 'shift-open':
      return { label: 'Shift opened', tone: 'blue', icon: 'open' }
    case 'shift-close':
    default:
      return { label: 'Shift closed', tone: 'violet', icon: 'close' }
  }
}
