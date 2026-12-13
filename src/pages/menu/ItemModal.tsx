/**
 * Add / edit menu item modal — Agent 16.
 * Price, cost, Urdu name, availability and a recipe editor (stock item + qty).
 */

import { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import { AlertTriangle, Check, Plus, Sparkles, Trash2 } from 'lucide-react'
import { formatPKR } from '../../lib/format'
import type { CategoryId, MenuCategory, MenuItem, RecipeRow, StockItemLite } from './menuApi'
import { marginPct, marginTone, recipeCost } from './menuApi'
import { Badge, Button, Field, Input, Modal, Select, Toggle } from './ui'

export interface MenuItemDraft {
  name: string
  nameUr: string
  categoryId: CategoryId
  price: number
  cost: number
  active: boolean
  recipe: RecipeRow[]
}

interface RowState {
  key: string
  stockId: string
  qty: string
}

let rowSeq = 0
function nextKey(): string {
  rowSeq += 1
  return `r${rowSeq}`
}

function draftToRows(recipe: RecipeRow[]): RowState[] {
  return recipe.map((r) => ({ key: nextKey(), stockId: r.stockId, qty: String(r.qty) }))
}

export function ItemModal({
  open,
  onClose,
  item,
  categories,
  stock,
  defaultCategory,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  /** null = add mode */
  item: MenuItem | null
  categories: MenuCategory[]
  stock: StockItemLite[]
  defaultCategory?: CategoryId
  onSubmit: (draft: MenuItemDraft, id?: string) => void
}) {
  const editing = Boolean(item)

  const [name, setName] = useState('')
  const [nameUr, setNameUr] = useState('')
  const [categoryId, setCategoryId] = useState<CategoryId>('fry')
  const [price, setPrice] = useState('')
  const [cost, setCost] = useState('')
  const [active, setActive] = useState(true)
  const [rows, setRows] = useState<RowState[]>([])
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (!open) return
    setTouched(false)
    if (item) {
      setName(item.name)
      setNameUr(item.nameUr || '')
      setCategoryId(item.categoryId)
      setPrice(String(item.price))
      setCost(String(item.cost))
      setActive(item.active)
      setRows(draftToRows(item.recipe))
    } else {
      setName('')
      setNameUr('')
      setCategoryId(defaultCategory || categories[0]?.id || 'fry')
      setPrice('')
      setCost('')
      setActive(true)
      setRows([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, item?.id, defaultCategory])

  const priceNum = Number(price) || 0
  const costNum = Number(cost) || 0
  const margin = marginPct(priceNum, costNum)
  const tone = marginTone(margin)

  const recipe = useMemo<RecipeRow[]>(
    () =>
      rows
        .filter((r) => r.stockId && Number(r.qty) > 0)
        .map((r) => ({ stockId: r.stockId, qty: Number(r.qty) })),
    [rows],
  )
  const suggestedCost = useMemo(() => recipeCost(recipe, stock), [recipe, stock])

  const nameError = !name.trim() ? 'English name is required' : ''
  const priceError = !(priceNum > 0) ? 'Price must be greater than 0' : ''
  const costError = cost === '' || costNum < 0 ? 'Cost must be 0 or more' : ''
  const invalid = Boolean(nameError || priceError || costError)

  function addRow() {
    const used = new Set(rows.map((r) => r.stockId))
    const firstFree = stock.find((s) => !used.has(s.id))
    setRows((current) => [...current, { key: nextKey(), stockId: firstFree?.id || '', qty: '1' }])
  }

  function updateRow(key: string, patch: Partial<RowState>) {
    setRows((current) => current.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  }

  function removeRow(key: string) {
    setRows((current) => current.filter((r) => r.key !== key))
  }

  function submit() {
    setTouched(true)
    if (invalid) return
    onSubmit(
      {
        name: name.trim(),
        nameUr: nameUr.trim(),
        categoryId,
        price: Math.round(priceNum),
        cost: Math.round(costNum),
        active,
        recipe,
      },
      item?.id,
    )
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit menu item' : 'Add menu item'}
      urdu={editing ? 'آئٹم میں تبدیلی' : 'نیا آئٹم'}
      subtitle={
        editing
          ? 'Owner edits update the live menu and POS immediately.'
          : 'New dishes appear on the POS and printed menu card.'
      }
      size="lg"
      footer={
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted">Margin</span>
            <span className={clsx('font-semibold tabular-nums', tone.text)}>{margin.toFixed(1)}%</span>
            {priceNum > 0 ? <Badge tone={margin >= 30 ? 'green' : 'red'}>{tone.label}</Badge> : null}
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={invalid} className="min-w-[120px]">
              <Check size={16} /> {editing ? 'Save changes' : 'Add item'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Item name" hint={touched && nameError ? <span className="text-rose-400">{nameError}</span> : undefined}>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Chicken Karahi"
              autoFocus
            />
          </Field>
          <Field label="Urdu name" urdu="اردو نام">
            <Input
              value={nameUr}
              onChange={(e) => setNameUr(e.target.value)}
              placeholder="مثلاً چکن کڑاہی"
              dir="rtl"
              className="font-urdu text-base"
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Category">
            <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value as CategoryId)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} · {c.nameUr}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Price (Rs)"
            hint={touched && priceError ? <span className="text-rose-400">{priceError}</span> : undefined}
          >
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="1600"
              className="tabular-nums"
            />
          </Field>
          <Field
            label="Cost (Rs)"
            hint={touched && costError ? <span className="text-rose-400">{costError}</span> : undefined}
          >
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="980"
              className="tabular-nums"
            />
          </Field>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-line/80 bg-canvas/50 px-3.5 py-3">
          <div>
            <p className="text-sm font-medium text-fg">Available on menu</p>
            <p className="text-[11px] text-muted">Turn off to hide from POS and the printed menu.</p>
          </div>
          <Toggle checked={active} onChange={setActive} label="Item availability" />
        </div>

        {/* Recipe / costing */}
        <div className="rounded-xl border border-line/80 bg-canvas/40 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                Recipe <Sparkles size={13} className="text-orange-500 dark:text-orange-400" />
              </p>
              <p className="text-[11px] text-muted">Raw stock consumed per portion — used for costing and deductions.</p>
            </div>
            <Badge tone={suggestedCost > 0 ? 'amber' : 'gray'}>
              Recipe cost: {formatPKR(suggestedCost)}
            </Badge>
          </div>

          <div className="mt-3 space-y-2">
            {rows.length === 0 ? (
              <div className="rounded-lg border border-dashed border-line/80 px-3 py-4 text-center text-xs text-muted">
                No recipe rows yet. Add ingredients to auto-calculate cost.
              </div>
            ) : (
              rows.map((row) => {
                const used = new Set(rows.filter((r) => r.key !== row.key).map((r) => r.stockId))
                const selected = stock.find((s) => s.id === row.stockId)
                return (
                  <div key={row.key} className="flex items-center gap-2">
                    <Select
                      value={row.stockId}
                      onChange={(e) => updateRow(row.key, { stockId: e.target.value })}
                      className="h-9 flex-1 text-xs"
                    >
                      <option value="">Select stock item…</option>
                      {stock.map((s) => (
                        <option key={s.id} value={s.id} disabled={used.has(s.id)}>
                          {s.name} ({s.unit})
                        </option>
                      ))}
                    </Select>
                    <div className="relative w-24 shrink-0">
                      <Input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        value={row.qty}
                        onChange={(e) => updateRow(row.key, { qty: e.target.value })}
                        className="h-9 pr-8 text-right text-xs tabular-nums"
                      />
                      <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-[10px] text-muted">
                        {selected?.unit || 'qty'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRow(row.key)}
                      aria-label="Remove recipe row"
                      className="rounded-lg p-2 text-muted transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              })
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline" size="sm" onClick={addRow} disabled={rows.length >= stock.length}>
              <Plus size={14} /> Add ingredient
            </Button>
            {suggestedCost > 0 ? (
              <button
                type="button"
                onClick={() => setCost(String(Math.round(suggestedCost)))}
                className="text-[11px] font-semibold text-orange-600 transition-colors hover:text-orange-500 dark:text-orange-400"
              >
                Use {formatPKR(Math.round(suggestedCost))} as cost
              </button>
            ) : null}
          </div>

          {costNum > 0 && suggestedCost > 0 && Math.abs(costNum - suggestedCost) > suggestedCost * 0.15 ? (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
              <AlertTriangle size={12} className="mt-0.5 shrink-0" />
              Entered cost differs from recipe cost by more than 15%. Check portion quantities or stock rates.
            </p>
          ) : null}
        </div>
      </div>
    </Modal>
  )
}
