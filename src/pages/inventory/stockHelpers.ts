/**
 * Inventory domain helpers (Agent 5).
 * Local, dependency-free types + formatting so the page keeps compiling
 * even while the shared lib files are still being written by other agents.
 */

export type Unit = 'kg' | 'ltr' | 'pcs' | 'pack'

export interface StockItem {
  id: string
  name: string
  unit: Unit
  qty: number
  lowThreshold: number
  costPerUnit: number
  supplier?: string
}

export interface MenuItem {
  id: string
  name: string
  categoryId: string
  price: number
  cost: number
  active: boolean
  recipe: { stockId: string; qty: number }[]
}

export type MovementType = 'sale' | 'restock' | 'adjust' | 'void-return' | 'wastage'

export interface StockMovement {
  id: string
  createdAt: string
  stockId: string
  qty: number
  type: MovementType
  refId?: string
  note?: string
}

export interface InventoryStore {
  stock: StockItem[]
  menu: MenuItem[]
  stockMovements: StockMovement[]
  session?: { role: 'owner' | 'cashier'; userId: string }
  restockItem: (stockId: string, qty: number, note?: string) => void
  adjustStock: (stockId: string, qty: number, type: 'adjust' | 'wastage', note?: string) => void
  addStockItem: (s: Omit<StockItem, 'id'>) => void
  updateStockItem: (id: string, patch: Partial<StockItem>) => void
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

const moneyFmt = new Intl.NumberFormat('en-PK', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})
const numFmt = new Intl.NumberFormat('en-PK', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function money(value: number): string {
  const n = Number.isFinite(value) ? value : 0
  return `Rs ${moneyFmt.format(n)}`
}

export function num(value: number): string {
  const n = Number.isFinite(value) ? value : 0
  return numFmt.format(n)
}

/** Quantity with up to 2 decimals, no trailing zeros. */
export function qtyText(value: number): string {
  const n = Number.isFinite(value) ? value : 0
  return numFmt.format(Math.round(n * 100) / 100)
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

export function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

export function formatDateShort(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return `${d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}, ${formatTime(iso)}`
}

export function timeAgo(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const mins = Math.round((Date.now() - d.getTime()) / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  return formatDateShort(d)
}

export function dayKeyLocal(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/* ------------------------------------------------------------------ */
/* Stock maths                                                         */
/* ------------------------------------------------------------------ */

export type StockStatus = 'out' | 'low' | 'ok'

export function statusOf(item: Pick<StockItem, 'qty' | 'lowThreshold'>): StockStatus {
  if (item.qty <= 0) return 'out'
  if (item.qty <= item.lowThreshold) return 'low'
  return 'ok'
}

export const statusMeta: Record<
  StockStatus,
  { label: string; badge: 'red' | 'amber' | 'green'; bar: string; text: string; dot: string }
> = {
  out: {
    label: 'Out of stock',
    badge: 'red',
    bar: 'from-rose-500 to-red-400',
    text: 'text-rose-400',
    dot: 'bg-rose-500',
  },
  low: {
    label: 'Low stock',
    badge: 'amber',
    bar: 'from-amber-500 to-orange-400',
    text: 'text-amber-400',
    dot: 'bg-amber-500',
  },
  ok: {
    label: 'Healthy',
    badge: 'green',
    bar: 'from-emerald-500 to-teal-400',
    text: 'text-emerald-400',
    dot: 'bg-emerald-500',
  },
}

/** Fill level relative to a healthy target of 2x the low threshold. */
export function levelPercent(item: Pick<StockItem, 'qty' | 'lowThreshold'>): number {
  const target = Math.max(item.lowThreshold * 2, 1)
  const pct = (Math.max(item.qty, 0) / target) * 100
  return Math.max(3, Math.min(100, pct))
}

export function stockValue(item: Pick<StockItem, 'qty' | 'costPerUnit'>): number {
  return Math.max(item.qty, 0) * (Number.isFinite(item.costPerUnit) ? item.costPerUnit : 0)
}

export function movementTone(type: MovementType): { label: string; color: string; sign: string } {
  switch (type) {
    case 'sale':
      return { label: 'Sale (recipe)', color: 'text-rose-400', sign: '-' }
    case 'restock':
      return { label: 'Restock', color: 'text-emerald-400', sign: '+' }
    case 'wastage':
      return { label: 'Wastage', color: 'text-rose-400', sign: '-' }
    case 'void-return':
      return { label: 'Void return', color: 'text-sky-400', sign: '+' }
    case 'adjust':
    default:
      return { label: 'Adjustment', color: 'text-amber-400', sign: '' }
  }
}

/** Quantity change as displayed (always signed for adjust). */
export function signedQty(m: StockMovement): string {
  if (m.type === 'sale' || m.type === 'wastage') return `-${qtyText(Math.abs(m.qty))}`
  if (m.type === 'restock' || m.type === 'void-return') return `+${qtyText(Math.abs(m.qty))}`
  return `${m.qty >= 0 ? '+' : '−'}${qtyText(Math.abs(m.qty))}`
}

export interface LevelPoint {
  key: string
  label: string
  level: number
  threshold: number
}

/**
 * Reconstruct the closing stock level for the last `days` days by walking
 * backwards from the current quantity through recorded movements.
 */
export function levelSeries(
  item: StockItem,
  movements: StockMovement[],
  days = 14,
  now = new Date(),
): LevelPoint[] {
  const mine = movements.filter((m) => m.stockId === item.id)
  const points: LevelPoint[] = []

  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999)
    let after = 0
    for (const m of mine) {
      const t = new Date(m.createdAt).getTime()
      if (Number.isFinite(t) && t > end.getTime()) after += m.qty
    }
    points.push({
      key: dayKeyLocal(day),
      label: day.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      level: Math.max(0, Math.round((item.qty - after) * 100) / 100),
      threshold: item.lowThreshold,
    })
  }

  return points
}

export interface RecipeUse {
  menuItem: MenuItem
  qty: number
  servings: number
}

export function recipeUsage(stockId: string, menu: MenuItem[], stockQty: number): RecipeUse[] {
  const uses: RecipeUse[] = []
  for (const m of menu) {
    if (!m.recipe || m.recipe.length === 0) continue
    const line = m.recipe.find((r) => r.stockId === stockId)
    if (!line || line.qty <= 0) continue
    uses.push({
      menuItem: m,
      qty: line.qty,
      servings: Math.max(0, Math.floor(stockQty / line.qty)),
    })
  }
  return uses.sort((a, b) => a.servings - b.servings)
}

/** Movement totals over the last `days` days. */
export function movementTotals(movements: StockMovement[], days = 14) {
  const cutoff = Date.now() - days * 86_400_000
  let inflow = 0
  let outflow = 0
  for (const m of movements) {
    const t = new Date(m.createdAt).getTime()
    if (!Number.isFinite(t) || t < cutoff) continue
    if (m.qty >= 0) inflow += m.qty
    else outflow += Math.abs(m.qty)
  }
  return { inflow, outflow }
}
