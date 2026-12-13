/**
 * Central registry of lazy route modules.
 *
 * App.tsx builds its `lazy()` pages from here, and the shell prefetches the
 * chunks ahead of time (after first paint + on nav hover/focus/touch). Because
 * both paths share the same dynamic `import()` expression, the browser only
 * ever downloads each chunk once.
 */
import type { ComponentType } from 'react'

type RouteLoader = () => Promise<{ default: ComponentType }>

export const ROUTE_LOADERS: Record<string, RouteLoader> = {
  '/dashboard': () => import('../../pages/dashboard/DashboardPage'),
  '/pos': () => import('../../pages/pos/PosPage'),
  '/tables': () => import('../../pages/tables/TablesPage'),
  '/delivery': () => import('../../pages/delivery/DeliveryPage'),
  '/kitchen': () => import('../../pages/kitchen/KitchenPage'),
  '/orders': () => import('../../pages/orders/OrdersPage'),
  '/menu': () => import('../../pages/menu/MenuPage'),
  '/analytics': () => import('../../pages/analytics/AnalyticsPage'),
  '/inventory': () => import('../../pages/inventory/InventoryPage'),
  '/reports': () => import('../../pages/reports/ReportsPage'),
  '/shift': () => import('../../pages/shift/ShiftPage'),
  '/customers': () => import('../../pages/customers/CustomersPage'),
  '/settings': () => import('../../pages/settings/SettingsPage'),
}

const prefetched = new Set<string>()
let allPrefetched = false

/** Strip query/hash noise from a router pathname. */
function normalisePath(to: string): string {
  const clean = to.split('?')[0].split('#')[0]
  return clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean
}

/** Warm a single route chunk (safe to call repeatedly). */
export function prefetchRoute(to: string): void {
  const path = normalisePath(to)
  const loader = ROUTE_LOADERS[path]
  if (!loader || prefetched.has(path)) return
  prefetched.add(path)
  void loader().catch(() => {
    // A failed prefetch should never affect navigation; let the real
    // `lazy()` import surface the error with a retry if needed.
    prefetched.delete(path)
  })
}

/** Import every route chunk once, when the main thread is idle. */
export function prefetchAllRoutes(): void {
  if (allPrefetched) return
  allPrefetched = true
  const run = () => {
    Object.keys(ROUTE_LOADERS).forEach(prefetchRoute)
  }
  if (typeof window === 'undefined') return
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(run, { timeout: 2000 })
  } else {
    setTimeout(run, 200)
  }
}
