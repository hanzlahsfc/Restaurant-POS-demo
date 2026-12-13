/**
 * Left pane of the POS — categories, fast search and tappable item tiles.
 */

import { useDeferredValue, useMemo, useState, type RefObject } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Flame, Plus, Search, X } from 'lucide-react'
import type { Category, CategoryId, MenuItem } from '../../lib/types'
import { formatPKR } from '../../lib/format'
import { Input } from '../../components/ui'
import { cn } from '../../components/ui/cn'

const URDU = "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', serif"

interface MenuPanelProps {
  categories: Category[]
  menu: MenuItem[]
  activeCategory: CategoryId | 'all'
  onCategory: (id: CategoryId | 'all') => void
  query: string
  onQuery: (value: string) => void
  searchRef: RefObject<HTMLInputElement>
  onAdd: (item: MenuItem) => void
}

function MenuTile({
  item,
  accent,
  categoryName,
  onAdd,
}: {
  item: MenuItem
  accent: string
  categoryName: string
  onAdd: (item: MenuItem) => void
}) {
  const [bump, setBump] = useState(0)
  const disabled = !item.active

  return (
    <motion.button
      type="button"
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.955 }}
      onClick={() => {
        if (disabled) return
        setBump((n) => n + 1)
        onAdd(item)
      }}
      className={cn(
        'group relative flex min-h-[92px] flex-col justify-between overflow-hidden rounded-xl border border-line/70 bg-surface/70 p-3 text-left',
        'shadow-[0_8px_22px_-16px_rgba(2,6,23,0.55)] transition-colors duration-150',
        'hover:border-orange-500/35 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/50',
        'dark:bg-white/[0.035] dark:hover:bg-white/[0.06]',
        disabled && 'cursor-not-allowed opacity-45 saturate-0',
      )}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-[3px]"
        style={{ background: `linear-gradient(180deg, ${accent}, ${accent}55)` }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -right-5 -top-5 h-16 w-16 rounded-full opacity-[0.12] blur-md transition-opacity group-hover:opacity-[0.22]"
        style={{ background: accent }}
      />

      <div className="flex items-start justify-between gap-2 pl-1">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold leading-tight tracking-tight text-fg">
            {item.name}
          </p>
          {item.nameUr ? (
            <p
              dir="rtl"
              className="mt-0.5 truncate text-[13px] leading-6 text-muted"
              style={{ fontFamily: URDU }}
            >
              {item.nameUr}
            </p>
          ) : (
            <p className="mt-0.5 truncate text-[10px] uppercase tracking-wide text-muted/70">
              {categoryName}
            </p>
          )}
        </div>
        <span
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line/80 bg-canvas/60 text-muted transition group-hover:border-orange-500/40 group-hover:bg-orange-500 group-hover:text-white"
          aria-hidden
        >
          <Plus className="h-3.5 w-3.5" />
        </span>
      </div>

      <div className="flex items-end justify-between gap-2 pl-1">
        <span className="text-[13px] font-bold tabular-nums text-orange-600 dark:text-orange-300">
          {formatPKR(item.price)}
        </span>
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} aria-hidden />
      </div>

      <AnimatePresence>
        {bump > 0 && (
          <motion.span
            key={bump}
            initial={{ opacity: 0, y: 8, scale: 0.8 }}
            animate={{ opacity: 1, y: -22, scale: 1 }}
            exit={{ opacity: 0, y: -38, scale: 0.9 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="pointer-events-none absolute bottom-2 right-3 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-lg"
          >
            +1
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

export function MenuPanel({
  categories,
  menu,
  activeCategory,
  onCategory,
  query,
  onQuery,
  searchRef,
  onAdd,
}: MenuPanelProps) {
  // Typing stays instant; the (small) filter pass can trail a frame behind.
  const deferredQuery = useDeferredValue(query)
  const needle = deferredQuery.trim().toLowerCase()
  const searching = needle.length > 0

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of menu) map.set(item.categoryId, (map.get(item.categoryId) ?? 0) + 1)
    return map
  }, [menu])

  const visible = useMemo(() => {
    return menu.filter((item) => {
      if (searching) {
        return (
          item.name.toLowerCase().includes(needle) ||
          (item.nameUr ?? '').includes(needle) ||
          item.categoryId.includes(needle)
        )
      }
      return activeCategory === 'all' || item.categoryId === activeCategory
    })
  }, [menu, needle, searching, activeCategory])

  const activeColor =
    activeCategory === 'all'
      ? '#f97316'
      : categories.find((c) => c.id === activeCategory)?.color ?? '#f97316'

  const categoryName = (id: CategoryId) => categories.find((c) => c.id === id)?.name ?? id

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="rounded-2xl border border-line/70 bg-surface/75 p-3 shadow-soft backdrop-blur-xl dark:bg-surface/50 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-fg">
              <Flame className="h-4 w-4 text-orange-500" aria-hidden />
              Menu
              <span className="ml-1 rounded-full border border-line/80 px-1.5 py-px text-[10px] font-medium tabular-nums text-muted">
                {visible.length}
              </span>
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">
              Tap an item to add · <kbd className="font-sans text-[10px]">F2</kbd> to search
            </p>
          </div>
          <div className="w-full max-w-[230px]">
            <Input
              ref={searchRef}
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              placeholder="Search dish…"
              icon={<Search className="h-4 w-4" />}
              aria-label="Search menu"
              className="h-9"
              trailing={
                query ? (
                  <button
                    type="button"
                    onClick={() => onQuery('')}
                    aria-label="Clear search"
                    className="pointer-events-auto text-muted hover:text-fg"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <kbd className="rounded border border-line/80 px-1 text-[9px] text-muted">F2</kbd>
                )
              }
            />
          </div>
        </div>

        <div className="no-scrollbar -mx-1 mt-3 flex items-stretch gap-1.5 overflow-x-auto px-1 pb-0.5">
          <button
            type="button"
            onClick={() => onCategory('all')}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition',
              activeCategory === 'all'
                ? 'border-orange-500/50 bg-orange-500/10 text-orange-600 dark:text-orange-300'
                : 'border-line/70 text-muted hover:border-line hover:text-fg',
            )}
          >
            All
            <span className="text-[10px] font-normal tabular-nums opacity-70">{menu.length}</span>
          </button>
          {categories.map((category) => {
            const active = category.id === activeCategory
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onCategory(category.id)}
                className={cn(
                  'group flex shrink-0 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition',
                  active
                    ? 'bg-fg/[0.05] text-fg shadow-sm dark:bg-white/[0.07]'
                    : 'border-line/70 text-muted hover:border-line hover:text-fg',
                )}
                style={active ? { borderColor: `${category.color}99` } : undefined}
              >
                <span
                  className="h-5 w-1 rounded-full"
                  style={{ background: category.color, opacity: active ? 1 : 0.45 }}
                  aria-hidden
                />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold leading-tight">{category.name}</span>
                  <span
                    dir="rtl"
                    className="block truncate text-[11px] leading-4 text-muted/80"
                    style={{ fontFamily: URDU }}
                  >
                    {category.nameUr}
                  </span>
                </span>
                <span className="ml-1 text-[10px] font-normal tabular-nums text-muted/70">
                  {counts.get(category.id) ?? 0}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="relative min-h-[240px] flex-1">
        <div className="mb-2 flex items-center justify-between px-0.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            {searching
              ? `Results for “${query.trim()}”`
              : activeCategory === 'all'
                ? 'All dishes'
                : categoryName(activeCategory)}
          </p>
          {searching && (
            <button
              type="button"
              onClick={() => onQuery('')}
              className="text-[11px] font-medium text-orange-600 hover:underline dark:text-orange-300"
            >
              Clear
            </button>
          )}
        </div>

        {visible.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line/80 bg-surface/40 p-8 text-center">
            <Search className="h-7 w-7 text-muted/50" aria-hidden />
            <p className="text-sm font-medium text-fg">No dishes found</p>
            <p className="text-xs text-muted">Try “karahi”, “naan” or clear the search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 xl:grid-cols-4">
            {visible.map((item) => {
              const category = categories.find((c) => c.id === item.categoryId)
              return (
                <MenuTile
                  key={item.id}
                  item={item}
                  accent={category?.color ?? activeColor}
                  categoryName={category?.name ?? item.categoryId}
                  onAdd={onAdd}
                />
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
