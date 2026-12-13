/**
 * Formatting helpers — PKR currency, numbers, dates and ids.
 * Owned by Agent 1. Keep the contract names stable, extras are safe to use.
 */

const moneyFormatter = new Intl.NumberFormat('en-PK', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const decimalFormatter = new Intl.NumberFormat('en-PK', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

function safeNumber(value: number | null | undefined): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** "Rs 1,600" — canonical currency format for the whole app. */
export function formatPKR(value: number | null | undefined): string {
  return `Rs ${moneyFormatter.format(Math.round(safeNumber(value)))}`
}

/** Alias kept for older call-sites. */
export const formatMoney = formatPKR

/** Plain grouped number: 1,250 */
export function formatNum(value: number | null | undefined): string {
  return decimalFormatter.format(safeNumber(value))
}

/** Alias kept for older call-sites. */
export const formatNumber = formatNum

/** Integer only: 1,250 */
export function formatInt(value: number | null | undefined): string {
  return moneyFormatter.format(Math.round(safeNumber(value)))
}

/** 1_250 -> "1.3k", 1_250_000 -> "1.3M" */
export function formatCompact(value: number | null | undefined): string {
  const n = safeNumber(value)
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M`
  if (abs >= 10_000) return `${(n / 1_000).toFixed(0)}k`
  if (abs >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return formatInt(n)
}

/** 23.456 -> "23.5%" */
export function formatPercent(value: number | null | undefined, decimals = 1): string {
  return `${safeNumber(value).toFixed(decimals)}%`
}

function toDate(input: string | number | Date): Date {
  return input instanceof Date ? input : new Date(input)
}

export type DateStyle = 'short' | 'medium' | 'long' | 'weekday'

/** Header clock: "3:42 PM" */
export function formatTime(input: string | number | Date): string {
  const d = toDate(input)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

/** "08 Dec 2026" (default medium) */
export function formatDate(input: string | number | Date, style: DateStyle = 'medium'): string {
  const d = toDate(input)
  if (Number.isNaN(d.getTime())) return '—'
  switch (style) {
    case 'short':
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
    case 'long':
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
    case 'weekday':
      return d.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })
    case 'medium':
    default:
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  }
}

/** "8 Dec, 3:42 PM" */
export function formatDateTime(input: string | number | Date): string {
  const d = toDate(input)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${formatTime(d)}`
}

/** "2h ago", "3d ago" — handy for audit feeds. */
export function timeAgo(input: string | number | Date): string {
  const d = toDate(input)
  if (Number.isNaN(d.getTime())) return '—'
  const diff = Date.now() - d.getTime()
  const mins = Math.round(diff / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  return formatDate(d, 'medium')
}

/** Alias kept for older call-sites. */
export const formatRelative = timeAgo

/** Local YYYY-MM-DD key (never UTC-shifted). */
export function dayKey(input: string | number | Date = new Date()): string {
  const d = toDate(input)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** "Mon", "Tue" ... */
export function weekdayShort(input: string | number | Date): string {
  return toDate(input).toLocaleDateString('en-GB', { weekday: 'short' })
}

/** Unique-enough client id: uid('ord') -> "ord-lq3k9f-8x2a" */
export function uid(prefix = 'id'): string {
  const stamp = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}-${stamp}-${rand}`
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function titleCase(value: string): string {
  return value.replace(/\b\w/g, (c) => c.toUpperCase())
}

export const paymentLabels: Record<string, string> = {
  cash: 'Cash',
  card: 'Card',
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
}

export function paymentLabel(method: string): string {
  return paymentLabels[method] ?? titleCase(method)
}

export function unitLabel(unit: string): string {
  switch (unit) {
    case 'kg':
      return 'kg'
    case 'ltr':
      return 'L'
    case 'pack':
      return 'pack'
    default:
      return 'pcs'
  }
}
