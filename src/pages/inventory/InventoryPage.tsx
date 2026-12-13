import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowDownToLine,
  Boxes,
  ChevronDown,
  ChefHat,
  History,
  PackagePlus,
  PackageX,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Truck,
  Wallet,
} from 'lucide-react'
import { Badge, Button, Card, EmptyState, KpiCard, PageHeader, cn } from '../../components/ui'
import { useStore } from '../../lib/store'
import { AddStockModal, AdjustModal, MovementSheet, RestockModal } from './StockModals'
import {
  levelPercent,
  money,
  qtyText,
  recipeUsage,
  statusMeta,
  statusOf,
  stockValue,
  unitLabel,
  type StockItem,
  type StockStatus,
} from './stockHelpers'

type Filter = 'all' | 'low' | 'out'

const filters: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All items' },
  { id: 'low', label: 'Low stock' },
  { id: 'out', label: 'Out of stock' },
]

export default function InventoryPage() {
  const stock = useStore((s) => s.stock)
  const menu = useStore((s) => s.menu)
  const movements = useStore((s) => s.stockMovements)
  const role = useStore((s) => s.session.role)
  const restockItem = useStore((s) => s.restockItem)
  const adjustStock = useStore((s) => s.adjustStock)
  const addStockItem = useStore((s) => s.addStockItem)
  const updateStockItem = useStore((s) => s.updateStockItem)

  const isOwner = role === 'owner'

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [restockId, setRestockId] = useState<string | null>(null)
  const [adjustId, setAdjustId] = useState<string | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [sheetId, setSheetId] = useState<string | null>(null)
  const [showAllRecipes, setShowAllRecipes] = useState(false)

  const actions = useMemo(
    () => ({ restockItem, adjustStock, addStockItem, updateStockItem }),
    [restockItem, adjustStock, addStockItem, updateStockItem],
  )

  const stats = useMemo(() => {
    let value = 0
    let low = 0
    let out = 0
    for (const item of stock) {
      value += stockValue(item)
      const s = statusOf(item)
      if (s === 'low') low += 1
      if (s === 'out') out += 1
    }
    return { value, low, out }
  }, [stock])

  /** Items at or under threshold, most urgent first (out of stock first). */
  const alertItems = useMemo(
    () =>
      stock
        .filter((item) => item.qty <= item.lowThreshold)
        .sort((a, b) => {
          const sa = a.qty <= 0 ? 0 : 1
          const sb = b.qty <= 0 ? 0 : 1
          if (sa !== sb) return sa - sb
          return a.qty / Math.max(a.lowThreshold, 0.001) - b.qty / Math.max(b.lowThreshold, 0.001)
        }),
    [stock],
  )

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const rows = stock.filter((item) => {
      const status = statusOf(item)
      if (filter === 'low' && status !== 'low') return false
      if (filter === 'out' && status !== 'out') return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        (item.supplier ?? '').toLowerCase().includes(q)
      )
    })
    const rank: Record<StockStatus, number> = { out: 0, low: 1, ok: 2 }
    return rows.sort((a, b) => {
      const ra = rank[statusOf(a)]
      const rb = rank[statusOf(b)]
      if (ra !== rb) return ra - rb
      return a.name.localeCompare(b.name)
    })
  }, [stock, query, filter])

  const recipeGroups = useMemo(
    () =>
      stock
        .map((item) => ({ item, uses: recipeUsage(item.id, menu, item.qty) }))
        .filter((g) => g.uses.length > 0)
        .sort((a, b) => b.uses.length - a.uses.length),
    [stock, menu],
  )
  const recipeShown = showAllRecipes ? recipeGroups : recipeGroups.slice(0, 6)

  const restockTarget = stock.find((s) => s.id === restockId) ?? null
  const adjustTarget = stock.find((s) => s.id === adjustId) ?? null
  const sheetTarget = stock.find((s) => s.id === sheetId) ?? null

  function openRestock(item: StockItem) {
    setSheetId(null)
    setRestockId(item.id)
  }
  function openAdjust(item: StockItem) {
    setSheetId(null)
    setAdjustId(item.id)
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-5 sm:px-6 sm:py-6">
      <PageHeader
        eyebrow="Raw stock"
        title="Inventory"
        subtitle="Track raw ingredients, catch shortages early, and see what every dish consumes."
        actions={
          <>
            <span className="hidden items-center gap-1.5 rounded-full border border-line/80 bg-surface/60 px-2.5 py-1 text-[11px] font-medium text-muted sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              {isOwner ? 'Owner · can edit' : 'Cashier · read-only'}
            </span>
            {isOwner ? (
              <Button size="md" onClick={() => setAddOpen(true)}>
                <Plus className="mr-1.5 h-4 w-4" /> Add item
              </Button>
            ) : null}
          </>
        }
      />

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Stock items"
          value={stock.length}
          format="num"
          icon={Boxes}
          accent="orange"
          hint="Raw ingredients tracked"
        />
        <KpiCard
          label="Stock value"
          value={stats.value}
          format="pkr"
          icon={Wallet}
          accent="green"
          hint="At current cost / unit"
        />
        <KpiCard
          label="Low stock"
          value={stats.low}
          format="num"
          icon={AlertTriangle}
          accent="amber"
          hint="At or under threshold"
        />
        <KpiCard
          label="Out of stock"
          value={stats.out}
          format="num"
          icon={PackageX}
          accent="red"
          hint="Needs restocking now"
        />
      </div>

      {/* Low-stock alert banner */}
      {alertItems.length > 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="mt-4 overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.09] via-orange-500/[0.05] to-transparent"
        >
          <div className="flex flex-col gap-3 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500 ring-1 ring-amber-500/25">
                <AlertTriangle className="h-[18px] w-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-fg">
                  {alertItems.length} item{alertItems.length === 1 ? '' : 's'} need restocking
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  These raw items are at or below their low-stock threshold. Sales keep deducting
                  them automatically by recipe.
                </p>
              </div>
              {!isOwner ? (
                <Badge tone="gray">Owner approval to restock</Badge>
              ) : null}
            </div>

            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {alertItems.map((item) => {
                const status = statusOf(item)
                const meta = statusMeta[status]
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line/70 bg-surface/70 px-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => setSheetId(item.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-semibold text-fg">{item.name}</p>
                      <p className={cn('mt-0.5 text-[11px] font-medium', meta.text)}>
                        {qtyText(item.qty)} / {qtyText(item.lowThreshold)} {unitLabel(item.unit)}
                        {status === 'out' ? ' · empty' : ' · low'}
                      </p>
                    </button>
                    {isOwner ? (
                      <Button size="sm" variant="outline" onClick={() => openRestock(item)}>
                        <ArrowDownToLine className="mr-1 h-3 w-3" /> Restock
                      </Button>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        </motion.div>
      ) : (
        <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-3 text-xs text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          Every stock item is above its low-stock threshold. Kitchen is covered.
        </div>
      )}

      {/* Toolbar */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search item or supplier…"
              className="w-full rounded-xl border border-line/80 bg-surface/70 py-2.5 pl-9 pr-3 text-sm text-fg outline-none transition placeholder:text-muted/60 focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/15"
            />
          </div>
          <div className="flex gap-1 overflow-x-auto rounded-xl border border-line/80 bg-surface/60 p-1">
            {filters.map((f) => {
              const count =
                f.id === 'all' ? stock.length : f.id === 'low' ? stats.low : stats.out
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    'whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition',
                    filter === f.id
                      ? 'bg-elevated text-fg shadow-soft ring-1 ring-line'
                      : 'text-muted hover:text-fg',
                  )}
                >
                  {f.label}
                  <span className="ml-1.5 text-[10px] text-muted">{count}</span>
                </button>
              )
            })}
          </div>
        </div>
        <p className="shrink-0 text-[11px] text-muted">
          {visible.length} of {stock.length} shown · sales deduct by recipe
        </p>
      </div>

      {/* Stock list */}
      {visible.length === 0 ? (
        <Card className="mt-4">
          <EmptyState
            icon={Boxes}
            title="No stock items match"
            text="Try a different search or status filter."
          />
        </Card>
      ) : (
        <>
          {/* Desktop table */}
          <Card flush className="mt-4 hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line/80 bg-fg/[0.025] text-left text-[11px] font-semibold uppercase tracking-[0.07em] text-muted">
                    <th className="px-4 py-3">Item</th>
                    <th className="px-3 py-3">Unit</th>
                    <th className="w-[26%] px-3 py-3">Quantity</th>
                    <th className="px-3 py-3 text-right">Cost / unit</th>
                    <th className="px-3 py-3 text-right">Value</th>
                    <th className="px-3 py-3">Supplier</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60">
                  {visible.map((item) => {
                    const status = statusOf(item)
                    const meta = statusMeta[status]
                    return (
                      <tr
                        key={item.id}
                        className="group transition-colors hover:bg-fg/[0.025] dark:hover:bg-white/[0.03]"
                      >
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSheetId(item.id)}
                            className="text-left font-medium text-fg transition hover:text-amber-500"
                          >
                            {item.name}
                          </button>
                        </td>
                        <td className="px-3 py-3 text-xs text-muted">{unitLabel(item.unit)}</td>
                        <td className="px-3 py-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="tabular text-sm font-semibold text-fg">
                              {qtyText(item.qty)}
                              <span className="ml-1 text-[10px] font-normal text-muted">
                                {unitLabel(item.unit)}
                              </span>
                            </span>
                            <span className="text-[10px] text-muted">
                              low {qtyText(item.lowThreshold)}
                            </span>
                          </div>
                          <LevelBar item={item} />
                        </td>
                        <td className="tabular px-3 py-3 text-right text-xs text-fg/85">
                          {money(item.costPerUnit)}
                        </td>
                        <td className="tabular px-3 py-3 text-right text-xs font-medium text-fg">
                          {money(stockValue(item))}
                        </td>
                        <td className="max-w-[150px] truncate px-3 py-3 text-xs text-muted">
                          {item.supplier || '—'}
                        </td>
                        <td className="px-3 py-3">
                          <Badge tone={meta.badge} dot>
                            {meta.label}
                          </Badge>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-end gap-1">
                            {isOwner ? (
                              <>
                                <IconAction
                                  title={`Restock ${item.name}`}
                                  onClick={() => openRestock(item)}
                                >
                                  <ArrowDownToLine className="h-3.5 w-3.5" />
                                </IconAction>
                                <IconAction
                                  title={`Adjust ${item.name}`}
                                  onClick={() => openAdjust(item)}
                                >
                                  <SlidersHorizontal className="h-3.5 w-3.5" />
                                </IconAction>
                              </>
                            ) : null}
                            <IconAction
                              title={`History, recipes & threshold for ${item.name}`}
                              onClick={() => setSheetId(item.id)}
                            >
                              <History className="h-3.5 w-3.5" />
                            </IconAction>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile cards */}
          <div className="mt-4 space-y-2.5 md:hidden">
            {visible.map((item) => {
              const status = statusOf(item)
              const meta = statusMeta[status]
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-line/80 bg-surface/70 p-3.5 shadow-soft"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSheetId(item.id)}
                      className="min-w-0 text-left"
                    >
                      <p className="truncate text-sm font-semibold text-fg">{item.name}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                        <Truck className="h-3 w-3" /> {item.supplier || 'No supplier'}
                      </p>
                    </button>
                    <Badge tone={meta.badge} dot>
                      {meta.label}
                    </Badge>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-baseline justify-between">
                      <p className="tabular text-lg font-semibold leading-none text-fg">
                        {qtyText(item.qty)}
                        <span className="ml-1 text-[10px] font-normal text-muted">
                          {unitLabel(item.unit)}
                        </span>
                      </p>
                      <p className="text-[10px] text-muted">
                        low at {qtyText(item.lowThreshold)} {unitLabel(item.unit)}
                      </p>
                    </div>
                    <LevelBar item={item} />
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-lg bg-elevated/50 px-2.5 py-1.5">
                      <p className="text-muted">Cost / unit</p>
                      <p className="tabular mt-0.5 font-semibold text-fg">
                        {money(item.costPerUnit)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-elevated/50 px-2.5 py-1.5">
                      <p className="text-muted">Stock value</p>
                      <p className="tabular mt-0.5 font-semibold text-fg">{money(stockValue(item))}</p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex gap-1.5">
                    {isOwner ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => openRestock(item)}
                        >
                          <ArrowDownToLine className="mr-1 h-3 w-3" /> Restock
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="flex-1"
                          onClick={() => openAdjust(item)}
                        >
                          <SlidersHorizontal className="mr-1 h-3 w-3" /> Adjust
                        </Button>
                      </>
                    ) : null}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="flex-1"
                      onClick={() => setSheetId(item.id)}
                    >
                      <History className="mr-1 h-3 w-3" /> History
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}

      {/* Recipe usage */}
      <section className="mt-7">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-fg">
              <ChefHat className="h-4 w-4 text-amber-500" /> Recipe usage
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Which menu items consume each raw stock item — and how many servings are left.
            </p>
          </div>
          {recipeGroups.length > 6 ? (
            <button
              type="button"
              onClick={() => setShowAllRecipes((v) => !v)}
              className="inline-flex items-center gap-1 self-start text-xs font-medium text-amber-500 transition hover:text-amber-400 sm:self-auto"
            >
              {showAllRecipes ? 'Show less' : `Show all ${recipeGroups.length}`}
              <ChevronDown
                className={cn('h-3.5 w-3.5 transition-transform', showAllRecipes && 'rotate-180')}
              />
            </button>
          ) : null}
        </div>

        {recipeGroups.length === 0 ? (
          <Card>
            <EmptyState
              icon={ChefHat}
              title="No recipes linked yet"
              text="Menu recipes will show here once they consume stock."
            />
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {recipeShown.map(({ item, uses }) => {
              const unit = unitLabel(item.unit)
              return (
                <Card key={item.id} flush className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-fg">{item.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {qtyText(item.qty)} {unit} on hand · {uses.length} dish
                        {uses.length === 1 ? '' : 'es'}
                      </p>
                    </div>
                    <Badge tone={statusMeta[statusOf(item)].badge}>
                      {statusMeta[statusOf(item)].label}
                    </Badge>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {uses.slice(0, 4).map((use) => (
                      <span
                        key={use.menuItem.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-line/70 bg-elevated/50 px-2 py-1 text-[10px] text-fg/85"
                        title={`${use.menuItem.name}: ${qtyText(use.qty)} ${unit} per serving`}
                      >
                        {use.menuItem.name}
                        <span
                          className={cn(
                            'font-semibold',
                            use.servings === 0
                              ? 'text-rose-400'
                              : use.servings <= 5
                                ? 'text-amber-400'
                                : 'text-emerald-500',
                          )}
                        >
                          {use.servings}
                        </span>
                      </span>
                    ))}
                    {uses.length > 4 ? (
                      <span className="rounded-lg px-1.5 py-1 text-[10px] text-muted">
                        +{uses.length - 4} more
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSheetId(item.id)}
                    className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-amber-500 transition hover:text-amber-400"
                  >
                    <PackagePlus className="h-3 w-3" /> View usage & history
                  </button>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      {/* Modals & sheet */}
      <RestockModal
        open={!!restockTarget}
        item={restockTarget}
        actions={actions}
        onClose={() => setRestockId(null)}
      />
      <AdjustModal
        open={!!adjustTarget}
        item={adjustTarget}
        actions={actions}
        onClose={() => setAdjustId(null)}
      />
      <AddStockModal open={addOpen} actions={actions} onClose={() => setAddOpen(false)} />
      <MovementSheet
        open={!!sheetTarget}
        item={sheetTarget}
        movements={movements}
        menu={menu}
        isOwner={isOwner}
        actions={actions}
        onClose={() => setSheetId(null)}
        onRestock={openRestock}
        onAdjust={openAdjust}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Bits                                                                */
/* ------------------------------------------------------------------ */

function LevelBar({ item }: { item: StockItem }) {
  const status = statusOf(item)
  const meta = statusMeta[status]
  const pct = levelPercent(item)
  return (
    <div
      role="progressbar"
      aria-label={`${item.name} stock level`}
      aria-valuemin={0}
      aria-valuemax={Math.max(item.lowThreshold * 2, 1)}
      aria-valuenow={Math.max(item.qty, 0)}
      aria-valuetext={`${qtyText(item.qty)} ${unitLabel(item.unit)}, ${meta.label.toLowerCase()}`}
      title={`${qtyText(item.qty)} ${unitLabel(item.unit)} · low at ${qtyText(item.lowThreshold)}`}
      className="relative mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-fg/[0.07] dark:bg-white/[0.07]"
    >
      <div
        className={cn('h-full rounded-full bg-gradient-to-r transition-all', meta.bar)}
        style={{ width: `${pct}%` }}
      />
      <span
        aria-hidden
        title="Low-stock threshold"
        className="absolute inset-y-0 left-1/2 w-px bg-fg/30 dark:bg-white/30"
      />
    </div>
  )
}

function IconAction({
  title,
  onClick,
  children,
}: {
  title: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-muted transition hover:border-line hover:bg-elevated hover:text-fg"
    >
      {children}
    </button>
  )
}
