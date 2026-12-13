/**
 * TikkaPOS — single zustand store, persisted to localStorage as "tikkapos-v1".
 * Owned by Agent 1. All domain actions from the shared contract live here.
 */

import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { useShallow } from 'zustand/react/shallow'
import type {
  AuditLog,
  Customer,
  DeliveryStatus,
  DemoData,
  DrawerEvent,
  Kot,
  MenuItem,
  Order,
  OrderLine,
  OrderType,
  Payment,
  Role,
  Settings,
  Shift,
  StockItem,
  StockMovement,
  User,
  VoidEntry,
} from './types'
import { buildSeed } from './seed'
import { dayKey, formatPKR, uid } from './format'

export interface Session {
  role: Role
  userId: string
}

export interface CreateOrderInput {
  type: OrderType
  tableId?: string
  guests?: number
  customer?: Customer
  riderId?: string
}

export interface LineInput {
  itemId: string
  qty: number
  note?: string
}

export interface QuickSaleInput extends CreateOrderInput {
  lines: LineInput[]
  payments: Payment[]
  discount?: number
}

export interface StoreState extends DemoData {
  session: Session

  switchRole(role: Role): void
  currentUser(): User
  openShiftFor(userId?: string): Shift | undefined

  createOrder(input: CreateOrderInput): Order
  addLines(orderId: string, lines: LineInput[]): void
  setLineQty(orderId: string, lineId: string, qty: number): void
  sendKot(orderId: string): Kot | null
  updateOrder(orderId: string, patch: Partial<Order>): void
  settleOrder(orderId: string, payments: Payment[], discount?: number): Order
  quickSale(input: QuickSaleInput): Order
  setDeliveryStatus(orderId: string, status: DeliveryStatus, riderId?: string): void
  setKotStatus(orderId: string, kotNo: number, status: 'pending' | 'ready'): void
  voidOrder(orderId: string, ownerPin: string, reason: string): boolean

  openDrawer(note?: string): void
  openShift(openingCash: number): Shift
  closeShift(closingCash: number): Shift

  restockItem(stockId: string, qty: number, note?: string): void
  adjustStock(stockId: string, qty: number, type: 'adjust' | 'wastage', note?: string): void
  addStockItem(s: Omit<StockItem, 'id'>): void
  updateStockItem(id: string, patch: Partial<StockItem>): void

  updateMenuItem(id: string, patch: Partial<MenuItem>): void
  addMenuItem(m: Omit<MenuItem, 'id'>): void

  updateSettings(patch: Partial<Settings>): void
  resetDemo(): void
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

function totalsFor(
  lines: OrderLine[],
  discount: number,
  deliveryCharge: number,
  taxRate: number,
): { subtotal: number; tax: number; total: number } {
  const subtotal = roundMoney(lines.reduce((sum, line) => sum + line.price * line.qty, 0))
  const taxable = Math.max(0, subtotal - (discount || 0))
  const tax = roundMoney(taxable * ((taxRate || 0) / 100))
  return {
    subtotal,
    tax,
    total: roundMoney(taxable + (deliveryCharge || 0) + tax),
  }
}

function nextOrderNo(orders: Order[]): string {
  const highest = orders.reduce((max, order) => {
    const n = Number.parseInt(order.orderNo.replace(/\D/g, ''), 10)
    return Number.isFinite(n) && n > max ? n : max
  }, 10000)
  return `NP-${String(highest + 1).padStart(5, '0')}`
}

function nextKotNo(orders: Order[]): number {
  return orders.reduce((max, order) => {
    return order.kots.reduce((inner, kot) => (kot.no > inner ? kot.no : inner), max)
  }, 0) + 1
}

function auditEntry(userId: string, action: string, details: string): AuditLog {
  return { id: uid('aud'), createdAt: new Date().toISOString(), userId, action, details }
}

function isStale(data: Partial<DemoData>): boolean {
  const orders = data.orders
  if (!Array.isArray(orders) || orders.length === 0) return true
  const newest = orders.reduce((max, order) => {
    const t = new Date(order.createdAt).getTime()
    return t > max ? t : max
  }, 0)
  if (!newest) return true
  return dayKey(new Date(newest)) !== dayKey(new Date())
}

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

/**
 * localStorage-backed storage for zustand/persist that batches writes.
 * POS actions can fire several `set()` calls per tap (order + KOT + stock…);
 * serialising the whole demo (~2 MB) on every one of those was the main
 * source of jank. Writes are coalesced to at most one per 800 ms, and run
 * inside requestIdleCallback when the browser supports it, so they never
 * compete with a route transition. Pending data is flushed on page hide.
 */
function createDebouncedStorage(delay = 800): StateStorage {
  let timer: ReturnType<typeof setTimeout> | null = null
  let idleHandle: number | null = null
  let pendingName: string | null = null
  let pendingValue: string | null = null
  let lastWrite = 0

  const cancelScheduled = () => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    if (idleHandle !== null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
      window.cancelIdleCallback(idleHandle)
      idleHandle = null
    }
  }

  const writePending = () => {
    if (pendingName === null) return
    const name = pendingName
    const value = pendingValue
    pendingName = null
    pendingValue = null
    lastWrite = Date.now()
    try {
      localStorage.setItem(name, value ?? '')
    } catch {
      /* quota / private mode — keep the app usable */
    }
  }

  const flush = () => {
    cancelScheduled()
    writePending()
  }

  const schedule = () => {
    if (timer !== null || idleHandle !== null) return
    const wait = Math.max(0, delay - (Date.now() - lastWrite))
    const run = () => {
      timer = null
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        idleHandle = window.requestIdleCallback(
          () => {
            idleHandle = null
            writePending()
          },
          { timeout: delay },
        )
      } else {
        writePending()
      }
    }
    if (wait > 0) timer = setTimeout(run, wait)
    else run()
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', flush)
    window.addEventListener('beforeunload', flush)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush()
    })
  }

  return {
    getItem: (name) => {
      // Read the freshest value even if a write is still queued.
      if (pendingName === name) return pendingValue
      try {
        return localStorage.getItem(name)
      } catch {
        return null
      }
    },
    setItem: (name, value) => {
      pendingName = name
      pendingValue = value
      schedule()
    },
    removeItem: (name) => {
      if (pendingName === name) {
        pendingName = null
        pendingValue = null
      }
      cancelScheduled()
      try {
        localStorage.removeItem(name)
      } catch {
        /* storage unavailable */
      }
    },
  }
}

const persistentStorage = createDebouncedStorage()

/* ------------------------------------------------------------------ */
/* Store                                                               */
/* ------------------------------------------------------------------ */

export const useStore = create<StoreState>()(
  persist(
    (set, get) => {
      const initial = buildSeed() as unknown as DemoData

      return {
        ...initial,
        session: { role: 'owner', userId: 'u-owner' },

        /* ---------------- session ---------------- */

        switchRole: (role) => {
          set({
            session: {
              role,
              userId: role === 'owner' ? 'u-owner' : 'u-ali',
            },
          })
        },

        currentUser: () => {
          const state = get()
          return (
            state.users.find((u) => u.id === state.session.userId) ??
            state.users.find((u) => u.role === state.session.role) ??
            state.users[0] ?? {
              id: 'u-owner',
              name: 'Imran Qureshi',
              role: 'owner',
              pin: '1234',
            }
          )
        },

        openShiftFor: (userId) => {
          const state = get()
          const who = userId ?? state.session.userId
          const open = state.shifts
            .filter((s) => s.status === 'open' && s.cashierId === who)
            .sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime())
          return open[0]
        },

        /* ---------------- orders ---------------- */

        createOrder: (input) => {
          const state = get()
          const now = new Date().toISOString()
          const shift = state.openShiftFor()
          const isDelivery = input.type === 'delivery'
          const deliveryCharge = isDelivery ? state.settings.deliveryCharge : 0
          const order: Order = {
            id: uid('ord'),
            orderNo: nextOrderNo(state.orders),
            createdAt: now,
            updatedAt: now,
            type: input.type,
            tableId: input.tableId,
            guests: input.guests,
            customer: input.customer,
            riderId: input.riderId,
            deliveryStatus: isDelivery ? 'preparing' : undefined,
            deliveryCharge,
            cashierId: state.session.userId,
            shiftId: shift?.id,
            lines: [],
            discount: 0,
            subtotal: 0,
            total: deliveryCharge,
            status: 'open',
            payments: [],
            kots: [],
          }
          set({ orders: [order, ...state.orders] })
          return order
        },

        addLines: (orderId, lines) => {
          const state = get()
          const order = state.orders.find((o) => o.id === orderId)
          if (!order) return
          const nextLines = [...order.lines]

          for (const input of lines) {
            const item = state.menu.find((m) => m.id === input.itemId)
            if (!item) continue
            const qty = Math.max(1, Math.floor(input.qty))
            const existing = nextLines.find(
              (line) =>
                line.itemId === input.itemId &&
                line.kotNo == null &&
                (line.note ?? '') === (input.note ?? ''),
            )
            if (existing) {
              existing.qty += qty
            } else {
              nextLines.push({
                id: uid('ln'),
                itemId: item.id,
                name: item.name,
                qty,
                price: item.price,
                cost: item.cost,
                note: input.note,
              })
            }
          }

          const totals = totalsFor(
            nextLines,
            order.discount,
            order.deliveryCharge,
            state.settings.taxRate,
          )
          const updated: Order = {
            ...order,
            lines: nextLines,
            subtotal: totals.subtotal,
            total: totals.total,
            updatedAt: new Date().toISOString(),
          }
          set({ orders: state.orders.map((o) => (o.id === orderId ? updated : o)) })
        },

        setLineQty: (orderId, lineId, qty) => {
          const state = get()
          const order = state.orders.find((o) => o.id === orderId)
          if (!order) return
          const line = order.lines.find((l) => l.id === lineId)
          if (!line) return

          let nextQty = Math.max(0, Math.floor(qty))
          if (line.kotNo != null) {
            // Already fired to the kitchen — can add, but never remove.
            nextQty = Math.max(line.qty, nextQty)
          }

          const nextLines = nextQty === 0
            ? order.lines.filter((l) => l.id !== lineId)
            : order.lines.map((l) => (l.id === lineId ? { ...l, qty: nextQty } : l))

          const totals = totalsFor(
            nextLines,
            order.discount,
            order.deliveryCharge,
            state.settings.taxRate,
          )
          const updated: Order = {
            ...order,
            lines: nextLines,
            subtotal: totals.subtotal,
            total: totals.total,
            updatedAt: new Date().toISOString(),
          }
          set({ orders: state.orders.map((o) => (o.id === orderId ? updated : o)) })
        },

        sendKot: (orderId) => {
          const state = get()
          const order = state.orders.find((o) => o.id === orderId)
          if (!order) return null
          const pending = order.lines.filter((l) => l.kotNo == null && l.qty > 0)
          if (pending.length === 0) return null

          const no = nextKotNo(state.orders)
          const kot: Kot = {
            no,
            createdAt: new Date().toISOString(),
            lines: pending.map((l) => ({ name: l.name, qty: l.qty, note: l.note })),
            status: 'pending',
          }
          const nextLines = order.lines.map((l) =>
            l.kotNo == null && l.qty > 0 ? { ...l, kotNo: no } : l,
          )
          const updated: Order = {
            ...order,
            lines: nextLines,
            kots: [...order.kots, kot],
            updatedAt: kot.createdAt,
          }
          set({ orders: state.orders.map((o) => (o.id === orderId ? updated : o)) })
          return kot
        },

        updateOrder: (orderId, patch) => {
          const state = get()
          const order = state.orders.find((o) => o.id === orderId)
          if (!order) return
          const merged: Order = { ...order, ...patch }
          const totals = totalsFor(
            merged.lines,
            merged.discount,
            merged.deliveryCharge,
            state.settings.taxRate,
          )
          const updated: Order = {
            ...merged,
            subtotal: totals.subtotal,
            total: totals.total,
            updatedAt: new Date().toISOString(),
          }
          set({ orders: state.orders.map((o) => (o.id === orderId ? updated : o)) })
        },

        settleOrder: (orderId, payments, discount) => {
          const state = get()
          const order = state.orders.find((o) => o.id === orderId)
          if (!order) throw new Error(`Order ${orderId} not found`)
          if (order.status !== 'open') return order

          const now = new Date().toISOString()
          const finalDiscount = discount ?? order.discount
          const totals = totalsFor(
            order.lines,
            finalDiscount,
            order.deliveryCharge,
            state.settings.taxRate,
          )
          const paid: Order = {
            ...order,
            discount: finalDiscount,
            subtotal: totals.subtotal,
            total: totals.total,
            payments,
            status: 'paid',
            paidAt: now,
            updatedAt: now,
          }

          // Deduct ingredients from stock.
          const deductions = new Map<string, number>()
          for (const line of order.lines) {
            const item = state.menu.find((m) => m.id === line.itemId)
            if (!item) continue
            for (const part of item.recipe) {
              deductions.set(part.stockId, (deductions.get(part.stockId) ?? 0) + part.qty * line.qty)
            }
          }
          const movements: StockMovement[] = []
          const stock = state.stock.map((item) => {
            const used = deductions.get(item.id)
            if (!used) return item
            movements.push({
              id: uid('mv'),
              createdAt: now,
              stockId: item.id,
              qty: -Math.round(used * 1000) / 1000,
              type: 'sale',
              refId: order.id,
            })
            return { ...item, qty: Math.round((item.qty - used) * 1000) / 1000 }
          })

          const hasCash = payments.some((p) => p.method === 'cash' && p.amount > 0)
          const drawer: DrawerEvent[] = hasCash
            ? [
                {
                  id: uid('dw'),
                  createdAt: now,
                  userId: state.session.userId,
                  shiftId: order.shiftId ?? state.openShiftFor()?.id,
                  reason: 'sale',
                  orderId: order.id,
                },
              ]
            : []

          set({
            orders: state.orders.map((o) => (o.id === orderId ? paid : o)),
            stock,
            stockMovements: [...movements, ...state.stockMovements],
            drawerEvents: [...drawer, ...state.drawerEvents],
            auditLog: [
              auditEntry(
                state.session.userId,
                'order.settle',
                `Settled ${order.orderNo} — ${formatPKR(totals.total)}`,
              ),
              ...state.auditLog,
            ],
          })
          return paid
        },

        quickSale: (input) => {
          const { lines, payments, discount, ...orderInput } = input
          const order = get().createOrder(orderInput)
          get().addLines(order.id, lines)
          get().sendKot(order.id)
          return get().settleOrder(order.id, payments, discount)
        },

        setDeliveryStatus: (orderId, status, riderId) => {
          const state = get()
          set({
            orders: state.orders.map((order) => {
              if (order.id !== orderId) return order
              return {
                ...order,
                deliveryStatus: status,
                riderId: riderId ?? order.riderId,
                updatedAt: new Date().toISOString(),
              }
            }),
          })
        },

        setKotStatus: (orderId, kotNo, status) => {
          const state = get()
          set({
            orders: state.orders.map((order) => {
              if (order.id !== orderId) return order
              return {
                ...order,
                kots: order.kots.map((kot) => (kot.no === kotNo ? { ...kot, status } : kot)),
                updatedAt: new Date().toISOString(),
              }
            }),
          })
        },

        voidOrder: (orderId, ownerPin, reason) => {
          const state = get()
          const order = state.orders.find((o) => o.id === orderId)
          if (!order || order.status === 'voided') return false

          const owner = state.users.find((u) => u.role === 'owner')
          if (!owner || owner.pin !== ownerPin) return false

          const now = new Date().toISOString()
          const wasPaid = order.status === 'paid'

          // Put ingredients back only if they were deducted at settle time.
          const returns = new Map<string, number>()
          if (wasPaid) {
            for (const line of order.lines) {
              const item = state.menu.find((m) => m.id === line.itemId)
              if (!item) continue
              for (const part of item.recipe) {
                returns.set(part.stockId, (returns.get(part.stockId) ?? 0) + part.qty * line.qty)
              }
            }
          }
          const movements: StockMovement[] = []
          const stock = state.stock.map((item) => {
            const back = returns.get(item.id)
            if (!back) return item
            movements.push({
              id: uid('mv'),
              createdAt: now,
              stockId: item.id,
              qty: Math.round(back * 1000) / 1000,
              type: 'void-return',
              refId: order.id,
            })
            return { ...item, qty: Math.round((item.qty + back) * 1000) / 1000 }
          })

          const entry: VoidEntry = {
            id: uid('void'),
            orderId: order.id,
            orderNo: order.orderNo,
            createdAt: now,
            requestedBy: state.session.userId,
            approvedBy: owner.id,
            reason,
            amount: order.total,
          }

          set({
            orders: state.orders.map((o) =>
              o.id === orderId ? { ...o, status: 'voided', updatedAt: now } : o,
            ),
            voids: [entry, ...state.voids],
            stock,
            stockMovements: [...movements, ...state.stockMovements],
            auditLog: [
              auditEntry(owner.id, 'order.void', `Voided ${order.orderNo} — ${reason}`),
              ...state.auditLog,
            ],
          })
          return true
        },

        /* ---------------- drawer & shifts ---------------- */

        openDrawer: (note) => {
          const state = get()
          const event: DrawerEvent = {
            id: uid('dw'),
            createdAt: new Date().toISOString(),
            userId: state.session.userId,
            shiftId: state.openShiftFor()?.id,
            reason: 'manual',
            note,
          }
          set({ drawerEvents: [event, ...state.drawerEvents] })
        },

        openShift: (openingCash) => {
          const state = get()
          const existing = state.openShiftFor()
          if (existing) return existing

          const shift: Shift = {
            id: uid('sh'),
            cashierId: state.session.userId,
            openedAt: new Date().toISOString(),
            openingCash,
            status: 'open',
          }
          const event: DrawerEvent = {
            id: uid('dw'),
            createdAt: shift.openedAt,
            userId: state.session.userId,
            shiftId: shift.id,
            reason: 'shift-open',
            note: `Opening cash ${formatPKR(openingCash)}`,
          }
          set({
            shifts: [shift, ...state.shifts],
            drawerEvents: [event, ...state.drawerEvents],
            auditLog: [
              auditEntry(state.session.userId, 'shift.open', `Opened shift with ${formatPKR(openingCash)}`),
              ...state.auditLog,
            ],
          })
          return shift
        },

        closeShift: (closingCash) => {
          const state = get()
          const openShifts = state.shifts
            .filter((s) => s.status === 'open')
            .sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime())
          const shift = openShifts[0]
          if (!shift) throw new Error('No open shift to close')

          const cashSales = state.orders
            .filter((o) => o.status === 'paid' && o.shiftId === shift.id)
            .reduce(
              (sum, o) =>
                sum + o.payments.filter((p) => p.method === 'cash').reduce((s, p) => s + p.amount, 0),
              0,
            )
          const expectedCash = roundMoney(shift.openingCash + cashSales)
          const closed: Shift = {
            ...shift,
            closedAt: new Date().toISOString(),
            closingCash,
            expectedCash,
            status: 'closed',
          }
          const event: DrawerEvent = {
            id: uid('dw'),
            createdAt: closed.closedAt!,
            userId: state.session.userId,
            shiftId: shift.id,
            reason: 'shift-close',
            note: `Closing cash ${formatPKR(closingCash)}`,
          }
          set({
            shifts: state.shifts.map((s) => (s.id === shift.id ? closed : s)),
            drawerEvents: [event, ...state.drawerEvents],
            auditLog: [
              auditEntry(
                state.session.userId,
                'shift.close',
                `Closed shift — expected ${formatPKR(expectedCash)}, counted ${formatPKR(closingCash)}`,
              ),
              ...state.auditLog,
            ],
          })
          return closed
        },

        /* ---------------- stock ---------------- */

        restockItem: (stockId, qty, note) => {
          const state = get()
          const now = new Date().toISOString()
          const movement: StockMovement = {
            id: uid('mv'),
            createdAt: now,
            stockId,
            qty,
            type: 'restock',
            note,
          }
          set({
            stock: state.stock.map((item) =>
              item.id === stockId
                ? { ...item, qty: Math.round((item.qty + qty) * 1000) / 1000 }
                : item,
            ),
            stockMovements: [movement, ...state.stockMovements],
            auditLog: [
              auditEntry(state.session.userId, 'stock.restock', `Restocked ${stockId} by ${qty}`),
              ...state.auditLog,
            ],
          })
        },

        adjustStock: (stockId, qty, type, note) => {
          const state = get()
          const now = new Date().toISOString()
          const movement: StockMovement = {
            id: uid('mv'),
            createdAt: now,
            stockId,
            qty,
            type,
            note,
          }
          set({
            stock: state.stock.map((item) =>
              item.id === stockId
                ? { ...item, qty: Math.round((item.qty + qty) * 1000) / 1000 }
                : item,
            ),
            stockMovements: [movement, ...state.stockMovements],
            auditLog: [
              auditEntry(state.session.userId, `stock.${type}`, `${type} ${stockId} by ${qty}`),
              ...state.auditLog,
            ],
          })
        },

        addStockItem: (input) => {
          const state = get()
          const item: StockItem = { ...input, id: uid('stk') }
          set({
            stock: [...state.stock, item],
            auditLog: [
              auditEntry(state.session.userId, 'stock.add', `Added stock item ${item.name}`),
              ...state.auditLog,
            ],
          })
        },

        updateStockItem: (id, patch) => {
          const state = get()
          set({
            stock: state.stock.map((item) => (item.id === id ? { ...item, ...patch } : item)),
          })
        },

        /* ---------------- menu ---------------- */

        updateMenuItem: (id, patch) => {
          const state = get()
          set({
            menu: state.menu.map((item) => (item.id === id ? { ...item, ...patch } : item)),
          })
        },

        addMenuItem: (input) => {
          const state = get()
          const item: MenuItem = { ...input, id: uid('menu') }
          set({
            menu: [...state.menu, item],
            auditLog: [
              auditEntry(state.session.userId, 'menu.add', `Added menu item ${item.name}`),
              ...state.auditLog,
            ],
          })
        },

        /* ---------------- settings ---------------- */

        updateSettings: (patch) => {
          const state = get()
          set({ settings: { ...state.settings, ...patch } })
        },

        resetDemo: () => {
          const session = get().session
          const fresh = buildSeed(new Date()) as unknown as DemoData
          const userId =
            fresh.users.find((u) => u.id === session.userId)?.id ??
            fresh.users.find((u) => u.role === session.role)?.id ??
            fresh.users[0]?.id ??
            'u-owner'
          set({ ...fresh, session: { ...session, userId } })
        },
      }
    },
    {
      name: 'tikkapos-v1',
      version: 1,
      storage: createJSONStorage(() => persistentStorage),
      merge: (persisted, current) => {
        const saved = persisted as Partial<StoreState> | undefined
        if (!saved || !Array.isArray(saved.orders)) return current
        if (isStale(saved)) {
          const fresh = buildSeed(new Date()) as unknown as DemoData
          return {
            ...current,
            ...fresh,
            session: saved.session ?? current.session,
          }
        }
        return {
          ...current,
          ...saved,
          session: saved.session ?? current.session,
        }
      },
    },
  ),
)

/** Memo-friendly selector returning just the demo data fields. */
export function useData(): DemoData {
  return useStore(
    useShallow((state) => ({
      categories: state.categories,
      menu: state.menu,
      stock: state.stock,
      tables: state.tables,
      riders: state.riders,
      users: state.users,
      orders: state.orders,
      voids: state.voids,
      drawerEvents: state.drawerEvents,
      shifts: state.shifts,
      stockMovements: state.stockMovements,
      settings: state.settings,
      auditLog: state.auditLog,
    })),
  )
}
