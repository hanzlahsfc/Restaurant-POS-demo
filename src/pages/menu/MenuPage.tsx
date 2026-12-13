/**
 * Menu management — Agent 16.
 * Category tabs (English + Urdu), item cards or table, availability toggles,
 * units sold today, add/edit modals with recipe editor, and A4 menu printing.
 */

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChefHat,
  LayoutGrid,
  List,
  Lock,
  Plus,
  Printer,
  Search,
  SearchX,
  UtensilsCrossed,
} from 'lucide-react'
import clsx from 'clsx'
import type { CategoryId, MenuItem } from './menuApi'
import { categoryOf, useMenuData } from './menuApi'
import { ItemCard, ItemsTable, MenuStats } from './menuBits'
import { ItemModal, type MenuItemDraft } from './ItemModal'
import { MenuPrintPreview } from './MenuPrint'
import { Badge, Button, Input, ToastHost, toast } from './ui'

type Filter = 'all' | 'active' | 'inactive'
type View = 'grid' | 'table'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Available' },
  { id: 'inactive', label: 'Off menu' },
]

export default function MenuPage() {
  const data = useMenuData()
  const { menu, categories, stock, soldToday, isOwner, settings, toggleActive, updateMenuItem, addMenuItem } = data

  const [tab, setTab] = useState<'all' | CategoryId>('all')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [view, setView] = useState<View>('grid')
  const [editing, setEditing] = useState<MenuItem | null>(null)
  const [adding, setAdding] = useState(false)
  const [printing, setPrinting] = useState(false)

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: menu.length }
    for (const c of categories) map[c.id] = 0
    for (const item of menu) map[item.categoryId] = (map[item.categoryId] || 0) + 1
    return map
  }, [menu, categories])

  const items = useMemo(() => {
    const q = query.trim().toLowerCase()
    return menu.filter((item) => {
      if (tab !== 'all' && item.categoryId !== tab) return false
      if (filter === 'active' && !item.active) return false
      if (filter === 'inactive' && item.active) return false
      if (!q) return true
      return item.name.toLowerCase().includes(q) || (item.nameUr || '').includes(query.trim())
    })
  }, [menu, tab, filter, query])

  const units = useMemo(() => items.reduce((sum, i) => sum + (soldToday[i.id] || 0), 0), [items, soldToday])

  function handleToggle(item: MenuItem, next: boolean) {
    if (!isOwner) {
      toast('Read-only in cashier mode', 'error')
      return
    }
    toggleActive(item.id, next)
    toast(`${item.name} ${next ? 'is now available' : 'hidden from the menu'}`)
  }

  function handleEdit(item: MenuItem) {
    if (!isOwner) {
      toast('Only the owner can edit menu items', 'error')
      return
    }
    setEditing(item)
  }

  function handleSubmit(draft: MenuItemDraft, id?: string) {
    if (id) {
      updateMenuItem(id, draft)
      toast(`${draft.name} updated`)
    } else {
      addMenuItem(draft)
      toast(`${draft.name} added to the menu`)
    }
  }

  return (
    <div className="pb-2">
      {/* Header */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-orange-500 dark:text-orange-400">
            <ChefHat size={13} /> Menu management
            <span className="font-urdu text-xs normal-case tracking-normal text-muted" dir="rtl">
              مینو
            </span>
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">Menu &amp; pricing</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            {settings.storeName} <span className="font-urdu text-[13px]" dir="rtl">{settings.storeNameUr}</span>
            <span className="mx-1.5 text-muted/40">·</span>
            {menu.length} dishes across {categories.length} categories
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setPrinting(true)}>
            <Printer size={16} /> Menu card
          </Button>
          {isOwner ? (
            <Button onClick={() => setAdding(true)}>
              <Plus size={16} /> Add item
            </Button>
          ) : (
            <Badge tone="amber" className="h-8 px-3">
              <Lock size={12} /> Owner only editing
            </Badge>
          )}
        </div>
      </div>

      <MenuStats items={menu} soldToday={soldToday} />

      {!isOwner ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
          <Lock size={14} className="mt-0.5 shrink-0" />
          <p>
            You are viewing the menu as <strong>cashier</strong>. Prices, recipes and availability can only be changed
            by the owner. Switch to Owner in the header to edit.
          </p>
        </div>
      ) : null}

      {/* Category tabs */}
      <div className="no-scrollbar -mx-1 mt-4 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
        <CategoryTab
          active={tab === 'all'}
          onClick={() => setTab('all')}
          label="All"
          urdu="سب"
          color="#f97316"
          count={counts.all || 0}
        />
        {categories.map((c) => (
          <CategoryTab
            key={c.id}
            active={tab === c.id}
            onClick={() => setTab(c.id)}
            label={c.name}
            urdu={c.nameUr}
            color={c.color}
            count={counts[c.id] || 0}
          />
        ))}
      </div>

      {/* Toolbar */}
      <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes or اردو نام…"
            className="h-9 pl-9 text-sm"
            aria-label="Search menu"
          />
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <div className="flex rounded-lg border border-line/80 bg-surface/60 p-0.5">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={clsx(
                  'rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors',
                  filter === f.id
                    ? 'bg-orange-500/15 text-orange-600 dark:text-orange-300'
                    : 'text-muted hover:text-fg',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-line/80 bg-surface/60 p-0.5">
            <ViewButton active={view === 'grid'} onClick={() => setView('grid')} label="Card view">
              <LayoutGrid size={15} />
            </ViewButton>
            <ViewButton active={view === 'table'} onClick={() => setView('table')} label="Table view">
              <List size={15} />
            </ViewButton>
          </div>

          <span className="hidden text-[11px] tabular-nums text-muted sm:inline">
            {items.length} shown · {units} sold today
          </span>
        </div>
      </div>

      {/* Items */}
      <div className="mt-3">
        {items.length === 0 ? (
          <EmptyMenu
            onClear={() => {
              setQuery('')
              setFilter('all')
              setTab('all')
            }}
            onAdd={isOwner ? () => setAdding(true) : undefined}
          />
        ) : view === 'grid' ? (
          <motion.div layout className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {items.map((item, index) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  category={categoryOf(categories, item.categoryId)}
                  sold={soldToday[item.id] || 0}
                  index={index}
                  isOwner={isOwner}
                  onEdit={handleEdit}
                  onToggle={handleToggle}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <ItemsTable
            items={items}
            categories={categories}
            soldToday={soldToday}
            isOwner={isOwner}
            onEdit={handleEdit}
            onToggle={handleToggle}
          />
        )}

        <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted/60">
          <UtensilsCrossed size={11} /> {settings.tagline} · TikkaPOS menu control
        </p>
      </div>

      <ItemModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        item={editing}
        categories={categories}
        stock={stock}
        onSubmit={handleSubmit}
      />
      <ItemModal
        open={adding}
        onClose={() => setAdding(false)}
        item={null}
        categories={categories}
        stock={stock}
        defaultCategory={tab === 'all' ? undefined : tab}
        onSubmit={handleSubmit}
      />
      <MenuPrintPreview
        open={printing}
        onClose={() => setPrinting(false)}
        categories={categories}
        menu={menu}
        settings={settings}
      />
      <ToastHost />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Small local controls                                                */
/* ------------------------------------------------------------------ */

function CategoryTab({
  active,
  onClick,
  label,
  urdu,
  color,
  count,
}: {
  active: boolean
  onClick: () => void
  label: string
  urdu: string
  color: string
  count: number
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'group relative flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 transition-all',
        active
          ? 'border-orange-500/40 bg-orange-500/10 shadow-[0_8px_24px_-16px_rgba(249,115,22,0.9)]'
          : 'border-line/80 bg-surface/60 hover:border-line hover:bg-fg/[0.04]',
      )}
    >
      <span
        className="h-2 w-2 rounded-full transition-transform group-hover:scale-125"
        style={{ backgroundColor: color, boxShadow: active ? `0 0 10px -1px ${color}` : undefined }}
      />
      <span className={clsx('text-xs font-semibold', active ? 'text-fg' : 'text-muted group-hover:text-fg')}>
        {label}
      </span>
      <span className="font-urdu text-[13px] leading-relaxed text-muted" dir="rtl">
        {urdu}
      </span>
      <span
        className={clsx(
          'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
          active ? 'bg-orange-500/20 text-orange-600 dark:text-orange-300' : 'bg-fg/[0.07] text-muted',
        )}
      >
        {count}
      </span>
    </button>
  )
}

function ViewButton({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean
  onClick: () => void
  label: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={clsx(
        'rounded-md p-1.5 transition-colors',
        active ? 'bg-orange-500/15 text-orange-600 dark:text-orange-300' : 'text-muted hover:text-fg',
      )}
    >
      {children}
    </button>
  )
}

function EmptyMenu({ onClear, onAdd }: { onClear: () => void; onAdd?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line/80 bg-surface/40 px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-500/10 text-orange-500 dark:text-orange-400">
        <SearchX size={22} />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-fg">No dishes match</h3>
      <p className="mt-1 max-w-sm text-xs text-muted">
        Try another category, clear the search, or add a new dish to the menu.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <Button variant="outline" size="sm" onClick={onClear}>
          Clear filters
        </Button>
        {onAdd ? (
          <Button size="sm" onClick={onAdd}>
            <Plus size={14} /> Add item
          </Button>
        ) : null}
      </div>
    </div>
  )
}
