/**
 * Menu data access — Agent 16.
 *
 * Thin, typed adapter over the shared zustand store (Agent 1). The Menu page
 * reads the live demo data from here and writes through the contract actions
 * `updateMenuItem` / `addMenuItem`.
 */

import { useCallback, useMemo } from 'react'
import { useStore } from '../../lib/store'
import type { Category, MenuItem, StockItem } from '../../lib/types'

export type { MenuItem }
export type CategoryId = MenuItem['categoryId']
export type MenuCategory = Category

export interface RecipeRow {
  stockId: string
  qty: number
}

export interface StockItemLite {
  id: string
  name: string
  unit: StockItem['unit']
  costPerUnit: number
  qty: number
}

export interface MenuSettings {
  storeName: string
  storeNameUr: string
  tagline: string
}

export interface MenuSnapshot {
  categories: MenuCategory[]
  menu: MenuItem[]
  stock: StockItemLite[]
  soldToday: Record<string, number>
  role: 'owner' | 'cashier'
  isOwner: boolean
  settings: MenuSettings
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function startOfToday(now = new Date()): number {
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** Units sold today per menu item, from paid orders (all paid today). */
export function soldTodayFromOrders(orders: unknown, now = new Date()): Record<string, number> {
  const out: Record<string, number> = {}
  if (!Array.isArray(orders)) return out
  const from = startOfToday(now)
  for (const raw of orders) {
    const order = raw as {
      status?: string
      paidAt?: string
      createdAt?: string
      lines?: { itemId?: string; qty?: number }[]
    }
    if (!order || order.status !== 'paid') continue
    const ts = new Date(order.paidAt || order.createdAt || 0).getTime()
    if (!Number.isFinite(ts) || ts < from) continue
    for (const line of order.lines || []) {
      if (!line?.itemId) continue
      out[line.itemId] = (out[line.itemId] || 0) + (Number(line.qty) || 0)
    }
  }
  return out
}

export function marginPct(price: number, cost: number): number {
  if (!price || price <= 0) return 0
  return ((price - cost) / price) * 100
}

export interface MarginTone {
  bar: string
  text: string
  bg: string
  label: string
}

export function marginTone(pct: number): MarginTone {
  if (pct >= 45) {
    return {
      bar: 'from-emerald-500 to-emerald-400',
      text: 'text-emerald-500 dark:text-emerald-400',
      bg: 'bg-emerald-500/12',
      label: 'Healthy',
    }
  }
  if (pct >= 30) {
    return {
      bar: 'from-amber-500 to-amber-400',
      text: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-500/12',
      label: 'Watch',
    }
  }
  return {
    bar: 'from-rose-500 to-rose-400',
    text: 'text-rose-500 dark:text-rose-400',
    bg: 'bg-rose-500/12',
    label: 'Low',
  }
}

export function urduFor(item: Pick<MenuItem, 'nameUr'>): string {
  return item.nameUr?.trim() || ''
}

export function categoryOf(categories: MenuCategory[], id: string): MenuCategory {
  return (
    categories.find((c) => c.id === id) || {
      id: (id as CategoryId) || 'fry',
      name: id,
      nameUr: '',
      color: '#f97316',
    }
  )
}

/** Cost implied by the recipe rows, using current stock cost-per-unit. */
export function recipeCost(recipe: RecipeRow[], stock: StockItemLite[]): number {
  const byId = new Map(stock.map((s) => [s.id, s]))
  return recipe.reduce((sum, row) => {
    const s = byId.get(row.stockId)
    if (!s) return sum
    return sum + (Number(row.qty) || 0) * s.costPerUnit
  }, 0)
}

export function stockName(stock: StockItemLite[], id: string): StockItemLite | undefined {
  return stock.find((s) => s.id === id)
}

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */

export interface MenuData extends MenuSnapshot {
  toggleActive: (id: string, next: boolean) => void
  updateMenuItem: (id: string, patch: Partial<MenuItem>) => void
  addMenuItem: (m: Omit<MenuItem, 'id'>) => void
}

export function useMenuData(): MenuData {
  const categories = useStore((s) => s.categories)
  const menu = useStore((s) => s.menu)
  const stock = useStore((s) => s.stock)
  const orders = useStore((s) => s.orders)
  const role = useStore((s) => s.session.role)
  const settings = useStore((s) => s.settings)
  const updateMenuItemAction = useStore((s) => s.updateMenuItem)
  const addMenuItemAction = useStore((s) => s.addMenuItem)

  const soldToday = useMemo(() => soldTodayFromOrders(orders), [orders])

  const stockLite = useMemo<StockItemLite[]>(
    () =>
      stock.map((s) => ({
        id: s.id,
        name: s.name,
        unit: s.unit,
        costPerUnit: s.costPerUnit,
        qty: s.qty,
      })),
    [stock],
  )

  const toggleActive = useCallback(
    (id: string, next: boolean) => {
      useStore.getState().updateMenuItem(id, { active: next })
    },
    [],
  )

  return {
    categories,
    menu,
    stock: stockLite,
    soldToday,
    role,
    isOwner: role === 'owner',
    settings: {
      storeName: settings.storeName,
      storeNameUr: settings.storeNameUr,
      tagline: settings.tagline,
    },
    toggleActive,
    updateMenuItem: updateMenuItemAction,
    addMenuItem: addMenuItemAction,
  }
}
