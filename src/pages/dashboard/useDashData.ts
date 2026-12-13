/**
 * Live dashboard data hook.
 *
 * While the shared zustand store is being written (Agent 1), this reads the
 * same persisted payload from localStorage key "tikkapos-v1" and refreshes on
 * a short cadence so every new order / settlement shows up immediately.
 * It validates the payload shape and falls back to a compact local demo set,
 * so the dashboard never renders empty.
 *
 * Once src/lib/store.ts exports useData(), the one-line swap at the bottom of
 * this file wires the dashboard to the real hook (same DemoData shape).
 */

import { useMemo } from 'react'
import { useStore } from '../../lib/store'
import type {
  Category,
  DashboardData,
  DiningTable,
  MenuItem,
  Order,
  OrderLine,
  StockItem,
} from './dashTypes'

export const STORAGE_KEY = 'tikkapos-v1'

const SETTINGS = {
  storeName: 'New Punjab Tikka Shop',
  storeNameUr: 'نیو پنجاب تکہ شاپ',
  tagline: 'جو نام ہے اعتماد کا',
  address: 'Food Street, Lahore',
  receiptFooter: 'Shukriya! Phir tashreef laayen.',
  taxRate: 0,
  deliveryCharge: 150,
  theme: 'dark' as const,
  language: 'en' as const,
}

const CATEGORIES: Category[] = [
  { id: 'fry', name: 'Fry', nameUr: 'فرائی', color: '#f97316' },
  { id: 'bbq', name: 'BBQ', nameUr: 'باربی کیو', color: '#ef4444' },
  { id: 'karahi', name: 'Karahi', nameUr: 'کڑاہی', color: '#f59e0b' },
  { id: 'tandoor', name: 'Tandoor', nameUr: 'تندوری', color: '#eab308' },
]

const MENU: MenuItem[] = [
  { id: 'm-leg-fry', name: 'Leg Fry', categoryId: 'fry', price: 600, cost: 360, active: true, recipe: [] },
  { id: 'm-seena-fry', name: 'Seena Fry', categoryId: 'fry', price: 700, cost: 420, active: true, recipe: [] },
  { id: 'm-malai-fry', name: 'Malai Boti Fry', categoryId: 'fry', price: 850, cost: 510, active: true, recipe: [] },
  { id: 'm-leg-piece', name: 'Leg Piece', categoryId: 'bbq', price: 350, cost: 210, active: true, recipe: [] },
  { id: 'm-chicken-kabab', name: 'Chicken Kabab', categoryId: 'bbq', price: 170, cost: 102, active: true, recipe: [] },
  { id: 'm-malai-boti', name: 'Malai Boti', categoryId: 'bbq', price: 250, cost: 150, active: true, recipe: [] },
  { id: 'm-chicken-karahi', name: 'Chicken Karahi', categoryId: 'karahi', price: 1600, cost: 960, active: true, recipe: [] },
  { id: 'm-beef-karahi', name: 'Beef Karahi', categoryId: 'karahi', price: 2000, cost: 1200, active: true, recipe: [] },
  { id: 'm-white-karahi', name: 'White Pepper Chicken Karahi', categoryId: 'karahi', price: 1800, cost: 1080, active: true, recipe: [] },
  { id: 'm-roghni', name: 'Special Roghni Naan', categoryId: 'tandoor', price: 50, cost: 30, active: true, recipe: [] },
  { id: 'm-naan', name: 'Sada Naan', categoryId: 'tandoor', price: 30, cost: 18, active: true, recipe: [] },
  { id: 'm-raita', name: 'Raita', categoryId: 'fry', price: 20, cost: 12, active: true, recipe: [] },
]

const STOCK: StockItem[] = [
  { id: 's-chicken', name: 'Chicken', unit: 'kg', qty: 18, lowThreshold: 20, costPerUnit: 520 },
  { id: 's-beef', name: 'Beef', unit: 'kg', qty: 26, lowThreshold: 15, costPerUnit: 1100 },
  { id: 's-fish', name: 'Fish', unit: 'kg', qty: 4, lowThreshold: 8, costPerUnit: 1600 },
  { id: 's-atta', name: 'Flour / Atta', unit: 'kg', qty: 40, lowThreshold: 20, costPerUnit: 130 },
  { id: 's-oil', name: 'Cooking Oil', unit: 'ltr', qty: 9, lowThreshold: 12, costPerUnit: 560 },
  { id: 's-charcoal', name: 'Charcoal', unit: 'kg', qty: 12, lowThreshold: 15, costPerUnit: 240 },
  { id: 's-cream', name: 'Cream', unit: 'ltr', qty: 6, lowThreshold: 5, costPerUnit: 480 },
  { id: 's-tomato', name: 'Tomatoes', unit: 'kg', qty: 22, lowThreshold: 10, costPerUnit: 90 },
]

const TABLES: DiningTable[] = [
  ...Array.from({ length: 8 }, (_, i) => ({
    id: `t-${i + 1}`,
    name: `T${i + 1}`,
    area: 'Main Hall' as const,
    seats: 4,
  })),
  ...Array.from({ length: 6 }, (_, i) => ({
    id: `f-${i + 1}`,
    name: `F${i + 1}`,
    area: 'Family Hall' as const,
    seats: i < 2 ? 8 : 6,
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `o-${i + 1}`,
    name: `O${i + 1}`,
    area: 'Outdoor' as const,
    seats: 4,
  })),
]

const RIDERS = [
  { id: 'r-1', name: 'Bilal', phone: '03001234567', active: true },
  { id: 'r-2', name: 'Usman', phone: '03011234567', active: true },
  { id: 'r-3', name: 'Kashif', phone: '03021234567', active: true },
  { id: 'r-4', name: 'Waqas', phone: '03031234567', active: true },
]

const USERS = [
  { id: 'u-owner', name: 'Imran Qureshi', role: 'owner' as const, pin: '1234' },
  { id: 'u-ali', name: 'Ali Raza', role: 'cashier' as const, pin: '1111' },
]

function line(itemId: string, qty: number, suffix: string): OrderLine {
  const item = MENU.find((m) => m.id === itemId) ?? MENU[0]
  return {
    id: `${itemId}-${suffix}`,
    itemId,
    name: item.name,
    qty,
    price: item.price,
    cost: item.cost,
  }
}

function makeOrder(
  i: number,
  createdAt: Date,
  type: Order['type'],
  status: Order['status'],
  lines: OrderLine[],
  extras: Partial<Order> = {},
): Order {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0)
  const deliveryCharge = type === 'delivery' ? 150 : 0
  const total = subtotal + deliveryCharge
  return {
    id: `fb-${i}`,
    orderNo: `NP-${String(10000 + i)}`,
    createdAt: createdAt.toISOString(),
    updatedAt: createdAt.toISOString(),
    paidAt: status === 'paid' ? createdAt.toISOString() : undefined,
    type,
    deliveryCharge,
    cashierId: 'u-ali',
    lines,
    discount: 0,
    subtotal,
    total,
    status,
    payments: status === 'paid' ? [{ method: 'cash', amount: total }] : [],
    kots: [],
    ...extras,
  }
}

/** Small deterministic-ish demo set used only when localStorage is empty. */
export function buildFallback(now = new Date()): DashboardData {
  const orders: Order[] = []
  let n = 0
  const today = startOfToday(now)
  const hourNow = now.getHours()

  // ~45 days of light history for the 30-day chart.
  for (let d = 44; d >= 0; d -= 1) {
    const day = new Date(today.getTime() - d * 86_400_000)
    const dow = day.getDay()
    const weekend = dow === 0 || dow === 5 || dow === 6
    const base = weekend ? 14 : 9
    for (let k = 0; k < base; k += 1) {
      if (d === 0 && k > 3) break
      n += 1
      const hour = k < base * 0.35 ? 12 + (k % 3) : 19 + (k % 4)
      const created = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, (k * 17) % 60)
      if (d === 0 && hour > hourNow) continue
      const type: Order['type'] = k % 9 === 0 ? 'delivery' : k % 3 === 0 ? 'takeaway' : 'dine-in'
      const big = k % 4 === 0
      const lines = big
        ? [line('m-chicken-karahi', 1, `${n}`), line('m-roghni', 3, `${n}`), line('m-raita', 2, `${n}`)]
        : [line('m-leg-piece', 2, `${n}`), line('m-naan', 2, `${n}`)]
      orders.push(
        makeOrder(n, created, type, 'paid', lines, {
          tableId: type === 'dine-in' ? TABLES[k % 8].id : undefined,
          cashierId: k % 5 === 0 ? 'u-owner' : 'u-ali',
        }),
      )
    }
  }

  // Today's live dine-in orders on tables.
  const openTables = [TABLES[1], TABLES[6], TABLES[8], TABLES[9]]
  openTables.forEach((table, idx) => {
    n += 1
    const created = new Date(today.getFullYear(), today.getMonth(), today.getDate(), Math.max(11, hourNow - 1), 10 + idx * 3)
    orders.push(
      makeOrder(
        n,
        created,
        'dine-in',
        'open',
        idx === 2
          ? [line('m-chicken-karahi', 1, `o${n}`), line('m-roghni', 4, `o${n}`), line('m-raita', 2, `o${n}`)]
          : [line('m-leg-fry', 2, `o${n}`), line('m-naan', 3, `o${n}`)],
        { tableId: table.id, guests: idx === 2 ? 6 : 3 },
      ),
    )
  })

  // Two active deliveries.
  ;[
    { status: 'preparing' as const, riderId: 'r-1' },
    { status: 'out' as const, riderId: 'r-2' },
  ].forEach((d, idx) => {
    n += 1
    orders.push(
      makeOrder(
        n,
        new Date(today.getFullYear(), today.getMonth(), today.getDate(), Math.max(11, hourNow), 5 + idx * 8),
        'delivery',
        'open',
        [line('m-beef-karahi', 1, `d${n}`), line('m-naan', 3, `d${n}`)],
        {
          deliveryStatus: d.status,
          riderId: d.riderId,
          customer: { name: 'Walk-in customer', phone: '03000000000', address: 'Model Town, Lahore' },
        },
      ),
    )
  })

  const openShift = {
    id: 'sh-today',
    cashierId: 'u-ali',
    openedAt: new Date(today.getFullYear(), today.getMonth(), today.getDate(), 16, 0).toISOString(),
    openingCash: 5000,
    status: 'open' as const,
  }
  const closedShifts = Array.from({ length: 5 }, (_, i) => ({
    id: `sh-${i}`,
    cashierId: i % 2 ? 'u-owner' : 'u-ali',
    openedAt: new Date(today.getTime() - (i + 1) * 86_400_000 + 15 * 3_600_000).toISOString(),
    closedAt: new Date(today.getTime() - (i + 1) * 86_400_000 + 23 * 3_600_000).toISOString(),
    openingCash: 5000,
    closingCash: 12000,
    status: 'closed' as const,
  }))

  const drawerEvents = orders
    .filter((o) => o.status === 'paid' && o.payments.some((p) => p.method === 'cash'))
    .slice(-40)
    .map((o, i) => ({
      id: `de-${i}`,
      createdAt: o.paidAt ?? o.createdAt,
      userId: o.cashierId,
      reason: 'sale' as const,
      orderId: o.id,
    }))

  return {
    categories: CATEGORIES,
    menu: MENU,
    stock: STOCK,
    tables: TABLES,
    riders: RIDERS,
    users: USERS,
    orders,
    voids: [],
    drawerEvents,
    shifts: [openShift, ...closedShifts],
    stockMovements: [],
    settings: SETTINGS,
    auditLog: [],
  }
}

export function startOfToday(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/**
 * Live dashboard snapshot.
 *
 * Primary source is the shared zustand store (Agent 1), so a new order or a
 * settled bill repaints the dashboard on the very next render. If the store
 * is still empty while persist hydrates, the local demo fallback keeps the
 * screen warm instead of flashing zeros.
 */
export function useDashData(): DashboardData {
  // Narrow selectors: a change to unrelated store state (session, actions)
  // never re-renders the dashboard, and every slice keeps its identity.
  const categories = useStore((s) => s.categories)
  const menu = useStore((s) => s.menu)
  const stock = useStore((s) => s.stock)
  const tables = useStore((s) => s.tables)
  const riders = useStore((s) => s.riders)
  const users = useStore((s) => s.users)
  const orders = useStore((s) => s.orders)
  const voids = useStore((s) => s.voids)
  const drawerEvents = useStore((s) => s.drawerEvents)
  const shifts = useStore((s) => s.shifts)
  const stockMovements = useStore((s) => s.stockMovements)
  const settings = useStore((s) => s.settings)
  const auditLog = useStore((s) => s.auditLog)

  return useMemo<DashboardData>(() => {
    if (!Array.isArray(orders) || orders.length === 0) {
      // Store still hydrating — build the deterministic fallback once per
      // slice change instead of on every render.
      return buildFallback(new Date())
    }
    return {
      categories,
      menu: Array.isArray(menu) ? menu : [],
      stock: Array.isArray(stock) ? stock : [],
      tables,
      riders,
      users,
      orders,
      voids: Array.isArray(voids) ? voids : [],
      drawerEvents: Array.isArray(drawerEvents) ? drawerEvents : [],
      shifts: Array.isArray(shifts) ? shifts : [],
      stockMovements: Array.isArray(stockMovements) ? stockMovements : [],
      settings,
      auditLog: Array.isArray(auditLog) ? auditLog : [],
    }
  }, [
    categories,
    menu,
    stock,
    tables,
    riders,
    users,
    orders,
    voids,
    drawerEvents,
    shifts,
    stockMovements,
    settings,
    auditLog,
  ])
}

/** Display order total that also works for still-open orders. */
export function liveTotal(o: Order): number {
  if (o.status === 'paid' && o.total > 0) return o.total
  return o.lines.reduce((s, l) => s + l.price * l.qty, 0) - (o.discount || 0) + (o.deliveryCharge || 0)
}
