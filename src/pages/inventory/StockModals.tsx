import { useEffect, useMemo, useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  History,
  PackagePlus,
  Pencil,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  Truck,
} from 'lucide-react'
import { Badge, Button, Modal, Sheet, toast } from '../../components/ui'
import {
  type InventoryStore,
  type MenuItem,
  type StockItem,
  type StockMovement,
  type Unit,
  formatDateShort,
  formatDateTime,
  formatTime,
  levelSeries,
  money,
  movementTone,
  movementTotals,
  num,
  qtyText,
  recipeUsage,
  signedQty,
  statusMeta,
  statusOf,
  stockValue,
  unitLabel,
} from './stockHelpers'

type Actions = Pick<
  InventoryStore,
  'restockItem' | 'adjustStock' | 'addStockItem' | 'updateStockItem'
>

const fieldClass =
  'w-full rounded-xl border border-line/80 bg-elevated/70 px-3 py-2.5 text-sm text-fg placeholder:text-muted/60 outline-none transition focus:border-amber-400/60 focus:ring-2 focus:ring-amber-400/15'

function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-xs font-medium text-muted">
        <span>{label}</span>
        {hint ? <span className="text-[10px] text-muted/70">{hint}</span> : null}
      </span>
      {children}
    </label>
  )
}

/* ------------------------------------------------------------------ */
/* Restock                                                             */
/* ------------------------------------------------------------------ */

export function RestockModal({
  open,
  item,
  actions,
  onClose,
}: {
  open: boolean
  item: StockItem | null
  actions: Actions
  onClose: () => void
}) {
  return (
    <Modal open={open && !!item} onClose={onClose} title="Restock item" size="sm">
      {item ? <RestockBody key={item.id} item={item} actions={actions} onClose={onClose} /> : null}
    </Modal>
  )
}

function RestockBody({
  item,
  actions,
  onClose,
}: {
  item: StockItem
  actions: Actions
  onClose: () => void
}) {
  const [qty, setQty] = useState('')
  const [supplier, setSupplier] = useState(item.supplier ?? '')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const parsed = Number(qty)
  const valid = Number.isFinite(parsed) && parsed > 0
  const nextQty = item.qty + (valid ? parsed : 0)
  const cost = valid ? parsed * item.costPerUnit : 0

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid) {
      setError('Enter a quantity greater than zero.')
      return
    }
    actions.restockItem(item.id, parsed, note.trim() || undefined)
    if (supplier.trim() !== (item.supplier ?? '')) {
      actions.updateStockItem(item.id, { supplier: supplier.trim() || undefined })
    }
    toast(`Restocked ${qtyText(parsed)} ${unitLabel(item.unit)} ${item.name}`)
    onClose()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex items-center justify-between rounded-xl border border-line/70 bg-elevated/50 px-3.5 py-3">
        <div>
          <p className="text-sm font-semibold text-fg">{item.name}</p>
          <p className="text-xs text-muted">
            In stock: {qtyText(item.qty)} {unitLabel(item.unit)}
          </p>
        </div>
        <Badge tone={statusMeta[statusOf(item)].badge}>{statusMeta[statusOf(item)].label}</Badge>
      </div>

      <Field label="Quantity received" hint={unitLabel(item.unit)}>
        <input
          autoFocus
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={qty}
          onChange={(e) => {
            setQty(e.target.value)
            setError('')
          }}
          placeholder="0"
          className={fieldClass}
        />
      </Field>

      <Field label="Supplier" hint="optional">
        <input
          value={supplier}
          onChange={(e) => setSupplier(e.target.value)}
          placeholder="e.g. Al-Madina Wholesale"
          className={fieldClass}
        />
      </Field>

      <Field label="Note" hint="optional">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Invoice #, delivery time…"
          className={fieldClass}
        />
      </Field>

      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-3.5 py-3 text-xs">
        <div className="flex items-center justify-between text-muted">
          <span>New stock level</span>
          <span className="font-semibold text-fg">
            {qtyText(nextQty)} {unitLabel(item.unit)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between text-muted">
          <span>Stock cost added</span>
          <span className="font-semibold text-emerald-400">{money(cost)}</span>
        </div>
      </div>

      {error ? <p className="text-xs font-medium text-rose-400">{error}</p> : null}

      <div className="flex gap-2 pt-1">
        <Button type="button" variant="ghost" size="md" className="flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" size="md" className="flex-1">
          <ArrowDownToLine className="mr-1.5 h-4 w-4" /> Restock
        </Button>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Adjust / Wastage                                                    */
/* ------------------------------------------------------------------ */

export function AdjustModal({
  open,
  item,
  actions,
  onClose,
}: {
  open: boolean
  item: StockItem | null
  actions: Actions
  onClose: () => void
}) {
  return (
    <Modal open={open && !!item} onClose={onClose} title="Adjust stock" size="sm">
      {item ? <AdjustBody key={item.id} item={item} actions={actions} onClose={onClose} /> : null}
    </Modal>
  )
}

function AdjustBody({
  item,
  actions,
  onClose,
}: {
  item: StockItem
  actions: Actions
  onClose: () => void
}) {
  const [mode, setMode] = useState<'wastage' | 'adjust'>('wastage')
  const [direction, setDirection] = useState<'out' | 'in'>('out')
  const [qty, setQty] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')

  const parsed = Number(qty)
  const valid = Number.isFinite(parsed) && parsed > 0
  const signed = mode === 'wastage' ? -parsed : direction === 'in' ? parsed : -parsed
  const nextQty = item.qty + (valid ? signed : 0)

  useEffect(() => {
    setError('')
  }, [mode, direction])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid) {
      setError('Enter a quantity greater than zero.')
      return
    }
    if (nextQty < 0) {
      setError('That is more than the stock on hand.')
      return
    }
    actions.adjustStock(item.id, signed, mode, note.trim() || undefined)
    toast(
      mode === 'wastage'
        ? `Logged ${qtyText(parsed)} ${unitLabel(item.unit)} wastage`
        : `Stock adjusted by ${signed > 0 ? '+' : '−'}${qtyText(parsed)} ${unitLabel(item.unit)}`,
    )
    onClose()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex items-center justify-between rounded-xl border border-line/70 bg-elevated/50 px-3.5 py-3">
        <div>
          <p className="text-sm font-semibold text-fg">{item.name}</p>
          <p className="text-xs text-muted">
            On hand: {qtyText(item.qty)} {unitLabel(item.unit)}
          </p>
        </div>
        <Badge tone={statusMeta[statusOf(item)].badge}>{statusMeta[statusOf(item)].label}</Badge>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-xl border border-line/70 bg-elevated/40 p-1">
        {(['wastage', 'adjust'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={
              'rounded-lg px-3 py-2 text-xs font-semibold transition ' +
              (mode === m
                ? 'bg-rose-500/15 text-rose-300 shadow-soft ring-1 ring-rose-400/30'
                : 'text-muted hover:text-fg')
            }
          >
            {m === 'wastage' ? 'Wastage / spoilage' : 'Stock adjustment'}
          </button>
        ))}
      </div>

      {mode === 'adjust' ? (
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-line/70 bg-elevated/40 p-1">
          {(
            [
              { id: 'out', label: 'Remove' },
              { id: 'in', label: 'Add' },
            ] as const
          ).map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDirection(d.id)}
              className={
                'rounded-lg px-3 py-2 text-xs font-semibold transition ' +
                (direction === d.id
                  ? 'bg-elevated text-fg shadow-soft ring-1 ring-line'
                  : 'text-muted hover:text-fg')
              }
            >
              {d.label}
            </button>
          ))}
        </div>
      ) : null}

      <Field label={mode === 'wastage' ? 'Wasted quantity' : 'Adjustment quantity'} hint={unitLabel(item.unit)}>
        <input
          autoFocus
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={qty}
          onChange={(e) => {
            setQty(e.target.value)
            setError('')
          }}
          placeholder="0"
          className={fieldClass}
        />
      </Field>

      <Field label="Reason / note" hint="optional">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={mode === 'wastage' ? 'e.g. spoilt in walk-in' : 'e.g. count correction'}
          className={fieldClass}
        />
      </Field>

      <div className="rounded-xl border border-line/70 bg-elevated/50 px-3.5 py-3 text-xs">
        <div className="flex items-center justify-between text-muted">
          <span>New stock level</span>
          <span className={nextQty < 0 ? 'font-semibold text-rose-400' : 'font-semibold text-fg'}>
            {qtyText(Math.max(0, nextQty))} {unitLabel(item.unit)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between text-muted">
          <span>Value impact</span>
          <span className="font-semibold text-rose-400">
            {valid ? money(Math.abs(signed) * item.costPerUnit) : money(0)}
          </span>
        </div>
      </div>

      {error ? <p className="text-xs font-medium text-rose-400">{error}</p> : null}

      <div className="flex gap-2 pt-1">
        <Button type="button" variant="ghost" size="md" className="flex-1" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" size="md" className="flex-1">
          <SlidersHorizontal className="mr-1.5 h-4 w-4" />
          {mode === 'wastage' ? 'Log wastage' : 'Apply'}
        </Button>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Add stock item                                                      */
/* ------------------------------------------------------------------ */

const units: Unit[] = ['kg', 'ltr', 'pcs', 'pack']

export function AddStockModal({
  open,
  actions,
  onClose,
}: {
  open: boolean
  actions: Actions
  onClose: () => void
}) {
  const [name, setName] = useState('')
  const [unit, setUnit] = useState<Unit>('kg')
  const [qty, setQty] = useState('')
  const [threshold, setThreshold] = useState('')
  const [cost, setCost] = useState('')
  const [supplier, setSupplier] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setName('')
      setUnit('kg')
      setQty('')
      setThreshold('')
      setCost('')
      setSupplier('')
      setError('')
    }
  }, [open])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('Give the stock item a name.')
      return
    }
    const q = Number(qty)
    const t = Number(threshold)
    const c = Number(cost)
    if (!Number.isFinite(q) || q < 0) {
      setError('Quantity must be zero or more.')
      return
    }
    if (!Number.isFinite(t) || t < 0) {
      setError('Low-stock threshold must be zero or more.')
      return
    }
    if (!Number.isFinite(c) || c < 0) {
      setError('Cost per unit must be zero or more.')
      return
    }
    actions.addStockItem({
      name: name.trim(),
      unit,
      qty: q,
      lowThreshold: t,
      costPerUnit: c,
      supplier: supplier.trim() || undefined,
    })
    toast(`Added ${name.trim()} to stock`)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Add stock item" size="md">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Item name">
          <input
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
            placeholder="e.g. Chicken"
            className={fieldClass}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Unit">
            <select value={unit} onChange={(e) => setUnit(e.target.value as Unit)} className={fieldClass}>
              {units.map((u) => (
                <option key={u} value={u}>
                  {u === 'ltr' ? 'Litre (L)' : u}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Cost per unit" hint="PKR">
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={cost}
              onChange={(e) => {
                setCost(e.target.value)
                setError('')
              }}
              placeholder="0"
              className={fieldClass}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Opening quantity" hint={unitLabel(unit)}>
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={qty}
              onChange={(e) => {
                setQty(e.target.value)
                setError('')
              }}
              placeholder="0"
              className={fieldClass}
            />
          </Field>
          <Field label="Low-stock threshold" hint={unitLabel(unit)}>
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={threshold}
              onChange={(e) => {
                setThreshold(e.target.value)
                setError('')
              }}
              placeholder="0"
              className={fieldClass}
            />
          </Field>
        </div>

        <Field label="Supplier" hint="optional">
          <input
            value={supplier}
            onChange={(e) => setSupplier(e.target.value)}
            placeholder="e.g. Al-Madina Wholesale"
            className={fieldClass}
          />
        </Field>

        {error ? <p className="text-xs font-medium text-rose-400">{error}</p> : null}

        <div className="flex gap-2 pt-1">
          <Button type="button" variant="ghost" size="md" className="flex-1" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" className="flex-1">
            <PackagePlus className="mr-1.5 h-4 w-4" /> Add item
          </Button>
        </div>
      </form>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Movement history sheet                                              */
/* ------------------------------------------------------------------ */

const movementIcon = {
  sale: ShoppingBag,
  restock: ArrowDownToLine,
  adjust: SlidersHorizontal,
  wastage: Trash2,
  'void-return': RotateCcw,
} as const

export function MovementSheet({
  open,
  item,
  movements,
  menu,
  isOwner,
  actions,
  onClose,
  onRestock,
  onAdjust,
}: {
  open: boolean
  item: StockItem | null
  movements: StockMovement[]
  menu: MenuItem[]
  isOwner: boolean
  actions: Actions
  onClose: () => void
  onRestock: (item: StockItem) => void
  onAdjust: (item: StockItem) => void
}) {
  return (
    <Sheet open={open && !!item} onClose={onClose} side="right" title="Stock history">
      {item ? (
        <MovementSheetBody
          key={item.id}
          item={item}
          movements={movements}
          menu={menu}
          isOwner={isOwner}
          actions={actions}
          onRestock={onRestock}
          onAdjust={onAdjust}
        />
      ) : null}
    </Sheet>
  )
}

function MovementSheetBody({
  item,
  movements,
  menu,
  isOwner,
  actions,
  onRestock,
  onAdjust,
}: {
  item: StockItem
  movements: StockMovement[]
  menu: MenuItem[]
  isOwner: boolean
  actions: Actions
  onRestock: (item: StockItem) => void
  onAdjust: (item: StockItem) => void
}) {
  const [threshold, setThreshold] = useState(String(item.lowThreshold))
  const status = statusOf(item)

  const itemMovements = useMemo(
    () =>
      movements
        .filter((m) => m.stockId === item.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [movements, item.id],
  )

  const chartData = useMemo(() => levelSeries(item, movements, 14), [item, movements])
  const totals = useMemo(() => movementTotals(itemMovements, 14), [itemMovements])
  const uses = useMemo(() => recipeUsage(item.id, menu, item.qty), [item.id, item.qty, menu])

  const unit = unitLabel(item.unit)
  const thresholdValid = Number.isFinite(Number(threshold)) && Number(threshold) >= 0

  function saveThreshold() {
    if (!thresholdValid) return
    actions.updateStockItem(item.id, { lowThreshold: Number(threshold) })
    toast(`Low-stock threshold set to ${qtyText(Number(threshold))} ${unit}`)
  }

  return (
    <div className="space-y-5 pb-6">
      {/* Headline */}
      <div className="rounded-2xl border border-line/70 bg-elevated/50 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-lg font-semibold tracking-tight text-fg">{item.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
              <Truck className="h-3.5 w-3.5" /> {item.supplier || 'No supplier set'}
            </p>
          </div>
          <Badge tone={statusMeta[status].badge}>{statusMeta[status].label}</Badge>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-surface/70 px-2 py-2">
            <p className="text-[10px] uppercase tracking-wide text-muted">On hand</p>
            <p className="mt-0.5 text-sm font-semibold text-fg">
              {qtyText(item.qty)} <span className="text-[10px] text-muted">{unit}</span>
            </p>
          </div>
          <div className="rounded-xl bg-surface/70 px-2 py-2">
            <p className="text-[10px] uppercase tracking-wide text-muted">Value</p>
            <p className="mt-0.5 text-sm font-semibold text-fg">{money(stockValue(item))}</p>
          </div>
          <div className="rounded-xl bg-surface/70 px-2 py-2">
            <p className="text-[10px] uppercase tracking-wide text-muted">Cost / unit</p>
            <p className="mt-0.5 text-sm font-semibold text-fg">{money(item.costPerUnit)}</p>
          </div>
        </div>

        {isOwner ? (
          <div className="mt-3 flex gap-2">
            <Button variant="primary" size="sm" className="flex-1" onClick={() => onRestock(item)}>
              <ArrowDownToLine className="mr-1.5 h-3.5 w-3.5" /> Restock
            </Button>
            <Button variant="outline" size="sm" className="flex-1" onClick={() => onAdjust(item)}>
              <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" /> Adjust
            </Button>
          </div>
        ) : (
          <p className="mt-3 rounded-lg bg-surface/60 px-3 py-2 text-[11px] text-muted">
            Read-only — switch to Owner to edit stock.
          </p>
        )}
      </div>

      {/* Level chart */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-fg">
            <History className="h-3.5 w-3.5 text-amber-400" /> Level · last 14 days
          </p>
          <span className="text-[10px] text-muted">dashed = low threshold</span>
        </div>
        <div className="h-40 w-full rounded-xl border border-line/60 bg-surface/50 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id={`lvl-${item.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="#f97316" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgb(148 163 184 / 0.15)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 9, fill: 'rgb(148 163 184)' }}
                tickLine={false}
                axisLine={false}
                interval={2}
              />
              <YAxis
                tick={{ fontSize: 9, fill: 'rgb(148 163 184)' }}
                tickLine={false}
                axisLine={false}
                width={40}
              />
              <Tooltip
                content={({ active, payload, label }: any) => {
                  if (!active || !payload || !payload.length) return null
                  return (
                    <div className="rounded-xl border border-line bg-elevated/95 px-3 py-2 text-xs shadow-lift">
                      <p className="text-[10px] text-muted">{label}</p>
                      <p className="font-semibold text-fg">
                        {qtyText(Number(payload[0]?.value ?? 0))} {unit}
                      </p>
                    </div>
                  )
                }}
              />
              <ReferenceLine
                y={item.lowThreshold}
                stroke="#f43f5e"
                strokeDasharray="4 4"
                strokeOpacity={0.7}
              />
              <Area
                type="monotone"
                dataKey="level"
                stroke="#f59e0b"
                strokeWidth={2}
                fill={`url(#lvl-${item.id})`}
                dot={false}
                activeDot={{ r: 3, fill: '#f97316', stroke: '#fff', strokeWidth: 1 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 flex gap-2 text-[11px]">
          <span className="rounded-lg bg-emerald-500/10 px-2 py-1 text-emerald-400">
            In 14d: +{qtyText(totals.inflow)} {unit}
          </span>
          <span className="rounded-lg bg-rose-500/10 px-2 py-1 text-rose-400">
            Out 14d: −{qtyText(totals.outflow)} {unit}
          </span>
        </div>
      </div>

      {/* Threshold */}
      <div className="rounded-xl border border-line/70 bg-elevated/40 p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-fg">
              <Pencil className="h-3.5 w-3.5 text-amber-400" /> Low-stock threshold
            </p>
            <p className="mt-0.5 text-[10px] text-muted">Alert when stock falls to this level.</p>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min="0"
              step="0.01"
              value={threshold}
              disabled={!isOwner}
              onChange={(e) => setThreshold(e.target.value)}
              className="w-20 rounded-lg border border-line/80 bg-surface/70 px-2 py-1.5 text-right text-xs text-fg outline-none focus:border-amber-400/60 disabled:opacity-60"
            />
            <span className="text-[10px] text-muted">{unit}</span>
            {isOwner ? (
              <button
                type="button"
                onClick={saveThreshold}
                disabled={!thresholdValid}
                className="rounded-lg bg-emerald-500/15 p-1.5 text-emerald-400 transition hover:bg-emerald-500/25 disabled:opacity-40"
                title="Save threshold"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Recipe usage */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-fg">Recipe usage</p>
          <span className="text-[10px] text-muted">{uses.length} dishes</span>
        </div>
        {uses.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line/70 px-3 py-4 text-center text-xs text-muted">
            Not used in any menu recipe.
          </p>
        ) : (
          <div className="space-y-1.5">
            {uses.map(({ menuItem, qty, servings }) => (
              <div
                key={menuItem.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-line/60 bg-surface/50 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-fg">{menuItem.name}</p>
                  <p className="text-[10px] text-muted">
                    {qtyText(qty)} {unit} per serving
                  </p>
                </div>
                <span
                  className={
                    'shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ' +
                    (servings === 0
                      ? 'bg-rose-500/10 text-rose-400'
                      : servings <= 5
                        ? 'bg-amber-500/10 text-amber-400'
                        : 'bg-emerald-500/10 text-emerald-400')
                  }
                >
                  {servings} left
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Movements */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-fg">Movement history</p>
          <span className="text-[10px] text-muted">latest {Math.min(itemMovements.length, 40)}</span>
        </div>
        {itemMovements.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line/70 px-3 py-6 text-center text-xs text-muted">
            No movements recorded yet.
          </p>
        ) : (
          <div className="space-y-1">
            {itemMovements.slice(0, 40).map((m) => {
              const tone = movementTone(m.type)
              const Icon = movementIcon[m.type] ?? SlidersHorizontal
              return (
                <div
                  key={m.id}
                  className="flex items-start gap-2.5 rounded-lg px-2 py-2 transition hover:bg-elevated/60"
                >
                  <span className="mt-0.5 rounded-md bg-elevated/80 p-1.5 text-muted">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-xs font-medium text-fg">{tone.label}</p>
                      <p className={'shrink-0 text-xs font-semibold tabular ' + tone.color}>
                        {signedQty(m)} <span className="text-[9px] text-muted">{unit}</span>
                      </p>
                    </div>
                    <p className="truncate text-[10px] text-muted">
                      {formatDateTime(m.createdAt)}
                      {m.note ? ` · ${m.note}` : ''}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <p className="flex items-center justify-center gap-1 text-[10px] text-muted">
        <ArrowUpRight className="h-3 w-3" /> Sales deduct stock automatically by recipe
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Small shared bits used by the page                                  */
/* ------------------------------------------------------------------ */

export function MovementTypePill({ type }: { type: StockMovement['type'] }) {
  const tone = movementTone(type)
  return <span className={'text-[10px] font-medium ' + tone.color}>{tone.label}</span>
}

export function SupplierLine({ supplier }: { supplier?: string }) {
  return (
    <span className="flex items-center gap-1 text-[11px] text-muted">
      <Truck className="h-3 w-3" /> {supplier || '—'}
    </span>
  )
}

export { formatDateShort, formatTime, num }
