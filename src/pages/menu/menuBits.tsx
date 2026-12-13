/**
 * Presentational pieces for the Menu page — Agent 16.
 * Item cards, table rows, margin bar and the small stats strip.
 */

import { motion } from 'framer-motion'
import clsx from 'clsx'
import {
  Ban,
  ChevronRight,
  Flame,
  Percent,
  Pencil,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react'
import { formatNum, formatPKR } from '../../lib/format'
import type { MenuCategory, MenuItem } from './menuApi'
import { marginPct, marginTone, categoryOf } from './menuApi'
import { Badge, Toggle } from './ui'

/* ------------------------------------------------------------------ */
/* Stat strip                                                          */
/* ------------------------------------------------------------------ */

export function MenuStats({ items, soldToday }: { items: MenuItem[]; soldToday: Record<string, number> }) {
  const active = items.filter((i) => i.active)
  const units = items.reduce((sum, i) => sum + (soldToday[i.id] || 0), 0)
  const avgMargin = active.length
    ? active.reduce((sum, i) => sum + marginPct(i.price, i.cost), 0) / active.length
    : 0
  const lowMargin = active.filter((i) => marginPct(i.price, i.cost) < 30).length
  const best = [...items].sort((a, b) => (soldToday[b.id] || 0) - (soldToday[a.id] || 0))[0]

  const cards = [
    {
      label: 'Menu items',
      value: String(items.length),
      sub: `${active.length} available · ${items.length - active.length} off`,
      icon: <UtensilsCrossed size={16} />,
      tone: 'text-orange-500 dark:text-orange-400',
      ring: 'bg-orange-500/10',
    },
    {
      label: 'Sold today',
      value: formatNum(units),
      sub: best && (soldToday[best.id] || 0) > 0 ? `Top: ${best.name}` : 'No sales yet today',
      icon: <TrendingUp size={16} />,
      tone: 'text-sky-500 dark:text-sky-400',
      ring: 'bg-sky-500/10',
    },
    {
      label: 'Avg margin',
      value: `${avgMargin.toFixed(1)}%`,
      sub: 'Across available items',
      icon: <Percent size={16} />,
      tone: avgMargin >= 40 ? 'text-emerald-500 dark:text-emerald-400' : 'text-amber-500 dark:text-amber-400',
      ring: avgMargin >= 40 ? 'bg-emerald-500/10' : 'bg-amber-500/10',
    },
    {
      label: 'Low margin',
      value: String(lowMargin),
      sub: lowMargin ? 'Below 30% — review pricing' : 'All margins healthy',
      icon: <Flame size={16} />,
      tone: lowMargin ? 'text-rose-500 dark:text-rose-400' : 'text-emerald-500 dark:text-emerald-400',
      ring: lowMargin ? 'bg-rose-500/10' : 'bg-emerald-500/10',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
      {cards.map((card, index) => (
        <motion.div
          key={card.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.05, duration: 0.35, ease: 'easeOut' }}
          className="relative overflow-hidden rounded-2xl border border-line/80 bg-surface/70 p-3.5 shadow-soft backdrop-blur-sm sm:p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">{card.label}</p>
            <span className={clsx('grid h-7 w-7 place-items-center rounded-lg', card.ring, card.tone)}>
              {card.icon}
            </span>
          </div>
          <p className={clsx('mt-1.5 text-xl font-semibold tabular-nums sm:text-2xl', card.tone)}>{card.value}</p>
          <p className="mt-0.5 truncate text-[11px] text-muted">{card.sub}</p>
        </motion.div>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Margin bar                                                          */
/* ------------------------------------------------------------------ */

export function MarginBar({ price, cost, compact }: { price: number; cost: number; compact?: boolean }) {
  const pct = marginPct(price, cost)
  const tone = marginTone(pct)
  const width = Math.max(2, Math.min(100, pct))

  return (
    <div className="w-full">
      <div className={clsx('flex items-center justify-between gap-2', compact ? 'mb-1' : 'mb-1.5')}>
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted">Margin</span>
        <span className={clsx('text-[11px] font-semibold tabular-nums', tone.text)}>
          {pct.toFixed(1)}%
          {!compact ? <span className="ml-1 font-normal text-muted">· {tone.label}</span> : null}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-fg/[0.08]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${width}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className={clsx('h-full rounded-full bg-gradient-to-r', tone.bar)}
        />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Item card                                                           */
/* ------------------------------------------------------------------ */

export interface ItemActions {
  isOwner: boolean
  onEdit: (item: MenuItem) => void
  onToggle: (item: MenuItem, next: boolean) => void
}

export function ItemCard({
  item,
  category,
  sold,
  index,
  isOwner,
  onEdit,
  onToggle,
}: {
  item: MenuItem
  category?: MenuCategory
  sold: number
  index: number
} & ItemActions) {
  const cat = category || categoryOf([], item.categoryId)
  const tone = marginTone(marginPct(item.price, item.cost))

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ delay: Math.min(index * 0.025, 0.32), duration: 0.3, ease: 'easeOut' }}
      className={clsx(
        'group relative flex flex-col overflow-hidden rounded-2xl border bg-surface/75 p-4 shadow-soft backdrop-blur-sm transition-colors',
        item.active
          ? 'border-line/80 hover:border-orange-500/40'
          : 'border-line/60 opacity-70 hover:opacity-90',
      )}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px"
        style={{ background: `linear-gradient(90deg, transparent, ${cat.color}aa, transparent)` }}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: cat.color, boxShadow: `0 0 12px -2px ${cat.color}` }}
          />
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-fg" title={item.name}>
              {item.name}
            </h3>
            {item.nameUr ? (
              <p className="font-urdu mt-0.5 truncate pb-0.5 text-[15px] leading-relaxed text-muted" dir="rtl">
                {item.nameUr}
              </p>
            ) : (
              <p className="mt-0.5 text-[11px] italic text-muted/60">No Urdu name</p>
            )}
          </div>
        </div>
        <Toggle
          checked={item.active}
          onChange={(next) => onToggle(item, next)}
          disabled={!isOwner}
          label={`Availability for ${item.name}`}
        />
      </div>

      <div className="mt-3.5 flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted">Price</p>
          <p className="text-lg font-semibold tabular-nums text-fg">{formatPKR(item.price)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted">Cost</p>
          <p className="text-sm font-medium tabular-nums text-muted">{formatPKR(item.cost)}</p>
        </div>
      </div>

      <div className="mt-3">
        <MarginBar price={item.price} cost={item.cost} />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
            style={{
              color: cat.color,
              borderColor: `${cat.color}55`,
              backgroundColor: `${cat.color}14`,
            }}
          >
            {cat.name}
          </span>
          {item.active ? (
            <Badge tone={sold > 0 ? 'orange' : 'gray'}>
              <TrendingUp size={11} /> {formatNum(sold)} sold today
            </Badge>
          ) : (
            <Badge tone="red">
              <Ban size={11} /> Unavailable
            </Badge>
          )}
        </div>
        {isOwner ? (
          <button
            type="button"
            onClick={() => onEdit(item)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-orange-600 transition-colors hover:bg-orange-500/10 dark:text-orange-400"
          >
            <Pencil size={12} /> Edit
          </button>
        ) : (
          <span className={clsx('text-[10px] font-medium', tone.text)}>{tone.label} margin</span>
        )}
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Table view                                                          */
/* ------------------------------------------------------------------ */

export function ItemsTable({
  items,
  categories,
  soldToday,
  isOwner,
  onEdit,
  onToggle,
}: {
  items: MenuItem[]
  categories: MenuCategory[]
  soldToday: Record<string, number>
} & ItemActions) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line/80 bg-surface/75 shadow-soft">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line/70 bg-elevated/40 text-[10px] uppercase tracking-wider text-muted">
              <th className="px-4 py-3 font-semibold">Item</th>
              <th className="px-3 py-3 font-semibold">Category</th>
              <th className="px-3 py-3 text-right font-semibold">Price</th>
              <th className="px-3 py-3 text-right font-semibold">Cost</th>
              <th className="w-[160px] px-3 py-3 font-semibold">Margin</th>
              <th className="px-3 py-3 text-right font-semibold">Sold today</th>
              <th className="px-3 py-3 text-center font-semibold">Active</th>
              <th className="px-4 py-3 text-right font-semibold" />
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => {
              const cat = categoryOf(categories, item.categoryId)
              const pct = marginPct(item.price, item.cost)
              const tone = marginTone(pct)
              return (
                <motion.tr
                  key={item.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: Math.min(index * 0.015, 0.2) }}
                  className={clsx(
                    'border-b border-line/50 transition-colors last:border-0 hover:bg-fg/[0.03]',
                    !item.active && 'opacity-60',
                  )}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: cat.color }} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-fg">{item.name}</p>
                        <p className="font-urdu truncate text-xs leading-relaxed text-muted" dir="rtl">
                          {item.nameUr || '—'}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <Badge tone="gray">{cat.name}</Badge>
                  </td>
                  <td className="px-3 py-3 text-right text-sm font-semibold tabular-nums text-fg">
                    {formatPKR(item.price)}
                  </td>
                  <td className="px-3 py-3 text-right text-sm tabular-nums text-muted">{formatPKR(item.cost)}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-fg/[0.08]">
                        <div
                          className={clsx('h-full rounded-full bg-gradient-to-r', tone.bar)}
                          style={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
                        />
                      </div>
                      <span className={clsx('text-xs font-semibold tabular-nums', tone.text)}>{pct.toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-right text-sm tabular-nums text-fg">
                    {soldToday[item.id] ? formatNum(soldToday[item.id]) : <span className="text-muted/50">0</span>}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex justify-center">
                      <Toggle
                        checked={item.active}
                        onChange={(next) => onToggle(item, next)}
                        disabled={!isOwner}
                        label={`Availability for ${item.name}`}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {isOwner ? (
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-orange-600 transition-colors hover:bg-orange-500/10 dark:text-orange-400"
                      >
                        Edit <ChevronRight size={12} />
                      </button>
                    ) : (
                      <span className="text-[10px] text-muted">Read only</span>
                    )}
                  </td>
                </motion.tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
