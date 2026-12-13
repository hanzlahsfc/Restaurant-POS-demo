/**
 * Tiny formatting helpers used by printed documents.
 * Kept local so the print layer has no runtime dependency on other agents'
 * files. Currency follows the app-wide "Rs 1,600" convention.
 */

import type { PrintData, PrintOrder } from './types'

const intFmt = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 })
const decFmt = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 })

function toNumber(value: number | null | undefined): number {
  return Number.isFinite(Number(value)) ? Number(value) : 0
}

export function money(value: number | null | undefined): string {
  return `Rs ${intFmt.format(Math.round(toNumber(value)))}`
}

export function moneyDecimal(value: number | null | undefined): string {
  return `Rs ${decFmt.format(toNumber(value))}`
}

/** Currency with an explicit sign, e.g. "-Rs 500". */
export function signedMoney(value: number | null | undefined): string {
  const n = toNumber(value)
  return n < 0 ? `-${money(Math.abs(n))}` : money(n)
}

export function num(value: number | null | undefined): string {
  return intFmt.format(toNumber(value))
}

function asDate(iso?: string | Date | null): Date | null {
  if (!iso) return null
  const d = iso instanceof Date ? iso : new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

export function timeStr(iso?: string | Date | null): string {
  const d = asDate(iso)
  if (!d) return '—'
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

export function dateStr(iso?: string | Date | null): string {
  const d = asDate(iso)
  if (!d) return '—'
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function dateTimeStr(iso?: string | Date | null): string {
  const d = asDate(iso)
  if (!d) return '—'
  return `${dateStr(d)}, ${timeStr(d)}`
}

export function paymentLabel(method: string): string {
  switch (method) {
    case 'cash':
      return 'Cash'
    case 'card':
      return 'Card'
    case 'easypaisa':
      return 'Easypaisa'
    case 'jazzcash':
      return 'JazzCash'
    default:
      return method ? method.charAt(0).toUpperCase() + method.slice(1) : 'Payment'
  }
}

export function orderTypeLabel(type: PrintOrder['type']): string {
  switch (type) {
    case 'dine-in':
      return 'Dine-in'
    case 'delivery':
      return 'Delivery'
    case 'takeaway':
      return 'Takeaway'
    default:
      return 'Order'
  }
}

export function tableName(order: PrintOrder, data?: PrintData): string {
  if (!order.tableId) return ''
  const table = data?.tables?.find((t) => t.id === order.tableId)
  return table?.name ?? order.tableId
}

/** "Dine-in · Table F2" / "Takeaway" / "Delivery". */
export function orderTypeLine(order: PrintOrder, data?: PrintData): string {
  const label = orderTypeLabel(order.type)
  if (order.type !== 'dine-in') return label
  const table = tableName(order, data)
  return table ? `${label} · Table ${table}` : label
}

export function cashierName(order: PrintOrder, data?: PrintData): string {
  if (!order.cashierId) return ''
  return data?.users?.find((u) => u.id === order.cashierId)?.name ?? ''
}

export function riderName(order: PrintOrder, data?: PrintData): string {
  if (!order.riderId) return ''
  return data?.riders?.find((r) => r.id === order.riderId)?.name ?? ''
}

export function shortShiftId(id?: string): string {
  if (!id) return '—'
  return id.length > 12 ? id.slice(-8).toUpperCase() : id.toUpperCase()
}
