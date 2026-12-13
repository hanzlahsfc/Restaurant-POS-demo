/**
 * Customer derivation for the Customers page (Agent 19).
 *
 * Customers are not stored separately — they are derived from delivery and
 * takeaway orders that carry customer info, grouped by normalised phone
 * number. Reads the persisted demo data from localStorage so the page is
 * resilient while the shared store is still being wired up by other agents.
 */

import { useEffect, useMemo, useState } from 'react'
import { useData } from '../../lib/store'

export type OrderTypeLite = 'dine-in' | 'takeaway' | 'delivery'
export type OrderStatusLite = 'open' | 'paid' | 'voided'

export interface OrderLineLite {
  id?: string
  name: string
  qty: number
  price: number
}

export interface CustomerRefLite {
  name: string
  phone: string
  address?: string
}

export interface OrderLite {
  id: string
  orderNo: string
  createdAt: string
  type: OrderTypeLite
  customer?: CustomerRefLite
  lines: OrderLineLite[]
  subtotal?: number
  discount?: number
  deliveryCharge?: number
  total: number
  status: OrderStatusLite
  riderId?: string
}

export type Tier = 'gold' | 'silver' | 'bronze'

export interface CustomerItem {
  name: string
  qty: number
  spend: number
}

export interface CustomerRecord {
  id: string
  name: string
  phone: string
  address?: string
  orders: number
  paidOrders: number
  openOrders: number
  totalSpent: number
  avgBill: number
  firstOrderAt: string
  lastOrderAt: string
  favouriteItem?: CustomerItem
  topItems: CustomerItem[]
  tier: Tier
  history: OrderLite[]
}

export const STORAGE_KEY = 'tikkapos-v1'

/* ------------------------------------------------------------------ */
/* Phone helpers                                                       */
/* ------------------------------------------------------------------ */

export function normalizePhone(raw: string | undefined | null): string {
  const digits = (raw ?? '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('92') && digits.length >= 12) return `0${digits.slice(2)}`
  if (digits.length === 10 && digits.startsWith('3')) return `0${digits}`
  return digits
}

/** "0300 1234567" for local mobile numbers, otherwise the raw value. */
export function displayPhone(raw: string | undefined | null): string {
  const digits = normalizePhone(raw)
  if (digits.length === 11) return `${digits.slice(0, 4)} ${digits.slice(4)}`
  return raw?.trim() || '—'
}

/* ------------------------------------------------------------------ */
/* Loyalty tiers                                                       */
/* ------------------------------------------------------------------ */

export const TIER_THRESHOLDS: Record<Exclude<Tier, 'bronze'>, number> = {
  gold: 12_000,
  silver: 5_000,
}

export function tierForSpend(totalSpent: number): Tier {
  if (totalSpent >= TIER_THRESHOLDS.gold) return 'gold'
  if (totalSpent >= TIER_THRESHOLDS.silver) return 'silver'
  return 'bronze'
}

export const TIER_META: Record<
  Tier,
  { label: string; ring: string; text: string; chip: string; dot: string }
> = {
  gold: {
    label: 'Gold',
    ring: 'ring-amber-500/60',
    text: 'text-amber-600 dark:text-amber-300',
    chip: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:border-amber-400/30 dark:text-amber-300',
    dot: 'bg-amber-400',
  },
  silver: {
    label: 'Silver',
    ring: 'ring-slate-400/50',
    text: 'text-slate-600 dark:text-slate-300',
    chip: 'border-slate-400/35 bg-slate-400/10 text-slate-600 dark:border-slate-300/25 dark:text-slate-200',
    dot: 'bg-slate-400 dark:bg-slate-300',
  },
  bronze: {
    label: 'Bronze',
    ring: 'ring-orange-500/50',
    text: 'text-orange-600 dark:text-orange-300',
    chip: 'border-orange-500/30 bg-orange-500/10 text-orange-700 dark:border-orange-500/25 dark:text-orange-300',
    dot: 'bg-orange-400',
  },
}

/* ------------------------------------------------------------------ */
/* Data loading                                                        */
/* ------------------------------------------------------------------ */

function extractOrders(raw: string | null): OrderLite[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return []
    const record = parsed as Record<string, unknown>
    const state =
      record.state && typeof record.state === 'object'
        ? (record.state as Record<string, unknown>)
        : record
    const orders = state.orders
    return Array.isArray(orders) ? (orders as OrderLite[]) : []
  } catch {
    return []
  }
}

export function readOrders(): OrderLite[] {
  if (typeof window === 'undefined') return []
  return extractOrders(window.localStorage.getItem(STORAGE_KEY))
}

type LocalStorageWindow = Window & { __tikkaposDataPatched?: boolean }

/**
 * Subscribes to persisted store changes. Zustand persist rewrites the
 * localStorage entry on every action; we hook setItem (plus the native
 * storage event for other tabs) and keep a slow poll as a safety net.
 */
export function useLiveOrders(): OrderLite[] {
  const [orders, setOrders] = useState<OrderLite[]>(() => readOrders())

  useEffect(() => {
    const win = window as LocalStorageWindow
    const sync = () => setOrders(readOrders())

    if (!win.__tikkaposDataPatched) {
      win.__tikkaposDataPatched = true
      const original = Storage.prototype.setItem
      Storage.prototype.setItem = function patchedSetItem(key: string, value: string) {
        original.call(this, key, value)
        if (key === STORAGE_KEY) window.dispatchEvent(new Event('tikkapos:data'))
      }
    }

    window.addEventListener('storage', sync)
    window.addEventListener('tikkapos:data', sync)
    const timer = window.setInterval(sync, 2500)
    sync()

    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('tikkapos:data', sync)
      window.clearInterval(timer)
    }
  }, [])

  return orders
}

/* ------------------------------------------------------------------ */
/* Derivation                                                          */
/* ------------------------------------------------------------------ */

function isCustomerOrder(order: OrderLite): boolean {
  if (order.type !== 'delivery' && order.type !== 'takeaway') return false
  if (order.status === 'voided') return false
  return Boolean(order.customer?.phone && normalizePhone(order.customer.phone))
}

/** Per-orders-array cache so an un-changed orders slice is only derived once,
 *  even when the page remounts on a route switch. */
const customerCache = new WeakMap<OrderLite[], CustomerRecord[]>()

export function deriveCustomers(orders: OrderLite[]): CustomerRecord[] {
  const hit = customerCache.get(orders)
  if (hit) return hit
  const derived = deriveCustomersUncached(orders)
  customerCache.set(orders, derived)
  return derived
}

function deriveCustomersUncached(orders: OrderLite[]): CustomerRecord[] {
  const groups = new Map<string, OrderLite[]>()

  for (const order of orders) {
    if (!isCustomerOrder(order)) continue
    const key = normalizePhone(order.customer?.phone)
    if (!key) continue
    const bucket = groups.get(key)
    if (bucket) bucket.push(order)
    else groups.set(key, [order])
  }

  const customers: CustomerRecord[] = []

  groups.forEach((group, key) => {
    const history = [...group].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    const paid = history.filter((order) => order.status === 'paid')
    const totalSpent = paid.reduce((sum, order) => sum + (Number(order.total) || 0), 0)
    const itemMap = new Map<string, CustomerItem>()

    for (const order of history) {
      for (const line of order.lines ?? []) {
        const name = (line.name ?? '').trim()
        if (!name) continue
        const qty = Number(line.qty) || 0
        const existing = itemMap.get(name)
        if (existing) {
          existing.qty += qty
          existing.spend += qty * (Number(line.price) || 0)
        } else {
          itemMap.set(name, { name, qty, spend: qty * (Number(line.price) || 0) })
        }
      }
    }

    const topItems = [...itemMap.values()]
      .sort((a, b) => b.qty - a.qty || b.spend - a.spend)
      .slice(0, 5)

    // Newest order wins for the display name / address, but skip blanks.
    const latest = history[0]
    const name =
      latest?.customer?.name?.trim() ||
      history.find((order) => order.customer?.name?.trim())?.customer?.name?.trim() ||
      'Guest'
    const address =
      latest?.customer?.address?.trim() ||
      history.find((order) => order.customer?.address?.trim())?.customer?.address?.trim() ||
      undefined

    const oldest = history[history.length - 1]

    customers.push({
      id: key,
      name,
      phone: latest?.customer?.phone?.trim() || key,
      address,
      orders: history.length,
      paidOrders: paid.length,
      openOrders: history.filter((order) => order.status === 'open').length,
      totalSpent,
      avgBill: paid.length ? totalSpent / paid.length : 0,
      firstOrderAt: oldest?.createdAt ?? latest?.createdAt ?? new Date().toISOString(),
      lastOrderAt: latest?.createdAt ?? new Date().toISOString(),
      favouriteItem: topItems[0],
      topItems,
      tier: tierForSpend(totalSpent),
      history,
    })
  })

  return customers.sort(
    (a, b) => b.totalSpent - a.totalSpent || b.orders - a.orders || a.name.localeCompare(b.name),
  )
}

export type CustomerSort = 'spend' | 'recent' | 'orders' | 'name'
export type CustomerFilter = 'all' | 'gold' | 'silver' | 'repeat'

export function filterCustomers(
  customers: CustomerRecord[],
  query: string,
  filter: CustomerFilter,
  sort: CustomerSort,
): CustomerRecord[] {
  const q = query.trim().toLowerCase()
  const digits = q.replace(/\D/g, '')

  let result = customers.filter((customer) => {
    if (filter === 'gold' && customer.tier !== 'gold') return false
    if (filter === 'silver' && customer.tier !== 'silver') return false
    if (filter === 'repeat' && customer.orders < 2) return false
    if (!q) return true
    const phone = normalizePhone(customer.phone)
    return (
      customer.name.toLowerCase().includes(q) ||
      (digits.length > 0 && phone.includes(digits)) ||
      (customer.address ?? '').toLowerCase().includes(q) ||
      (customer.favouriteItem?.name ?? '').toLowerCase().includes(q)
    )
  })

  result = [...result]
  switch (sort) {
    case 'recent':
      result.sort(
        (a, b) => new Date(b.lastOrderAt).getTime() - new Date(a.lastOrderAt).getTime(),
      )
      break
    case 'orders':
      result.sort((a, b) => b.orders - a.orders || b.totalSpent - a.totalSpent)
      break
    case 'name':
      result.sort((a, b) => a.name.localeCompare(b.name))
      break
    case 'spend':
    default:
      result.sort((a, b) => b.totalSpent - a.totalSpent || b.orders - a.orders)
      break
  }

  return result
}

export function customerStats(customers: CustomerRecord[]) {
  const total = customers.length
  const repeat = customers.filter((customer) => customer.orders > 1).length
  const spend = customers.reduce((sum, customer) => sum + customer.totalSpent, 0)
  const orders = customers.reduce((sum, customer) => sum + customer.paidOrders, 0)
  const top = customers.reduce<CustomerRecord | undefined>(
    (best, customer) => (!best || customer.totalSpent > best.totalSpent ? customer : best),
    undefined,
  )
  return {
    total,
    repeat,
    avgSpend: total ? spend / total : 0,
    avgBill: orders ? spend / orders : 0,
    top,
  }
}

/* ------------------------------------------------------------------ */
/* Small presentation helpers                                          */
/* ------------------------------------------------------------------ */

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function relativeDay(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const diffDays = Math.floor((startOfToday - new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) / 86_400_000)
  if (diffDays <= 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

/** Store-backed data (live, no polling). Falls back to persisted data only
 *  when the shared store has not hydrated any orders yet. */
export function useCustomerData() {
  const data = useData()
  const fallback = useLiveOrders()
  const orders = (data.orders.length > 0 ? data.orders : fallback) as unknown as OrderLite[]
  const customers = useMemo(() => deriveCustomers(orders), [orders])
  return { orders, customers }
}
