/**
 * One tile on the dining floor. Free tables are deliberately dim; occupied
 * tables get an ember glow, the running total, elapsed time and kitchen state.
 */

import { memo } from 'react'
import { motion, type Variants } from 'framer-motion'
import {
  ChefHat,
  Clock3,
  Flame,
  Plus,
  ReceiptText,
  Users,
} from 'lucide-react'
import { formatPKR } from '../../lib/format'
import type { DiningTable, Order } from '../../lib/types'
import { cn } from '../../components/ui'
import {
  ELAPSED_CLASS,
  elapsedMinutes,
  elapsedTone,
  formatElapsed,
  hasReadyKot,
  kotCount,
  unitCount,
} from './floorData'
import { useTick } from '../pos/perf'

export interface TableCardProps {
  table: DiningTable
  order?: Order
  onSelect: (table: DiningTable) => void
}

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 320, damping: 30 },
  },
}

export const TableCard = memo(function TableCard({ table, order, onSelect }: TableCardProps) {
  // Only this tile re-renders when the elapsed minute changes.
  const now = useTick(30_000)
  const occupied = !!order
  const family = table.area === 'Family Hall'
  const minutes = order ? elapsedMinutes(order.createdAt, now) : 0
  const tone = elapsedTone(minutes)
  const ready = hasReadyKot(order)
  const kots = kotCount(order)

  return (
    <motion.button
      type="button"
      variants={cardVariants}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.985 }}
      onClick={() => onSelect(table)}
      aria-label={
        order
          ? `${table.name}, occupied, order ${order.orderNo}, ${formatPKR(order.total)}`
          : `${table.name}, free, ${table.seats} seats — open a new dine-in order`
      }
      className={cn(
        'group relative flex min-h-[156px] flex-col overflow-hidden rounded-2xl border p-3.5 text-left transition-colors duration-200 sm:min-h-[164px] sm:p-4',
        occupied
          ? 'border-orange-500/40 bg-gradient-to-br from-orange-500/[0.14] via-surface/85 to-surface/70 shadow-[0_18px_44px_-24px_rgba(249,115,22,0.75)] dark:border-orange-400/35 dark:from-orange-500/[0.16]'
          : 'border-dashed border-line bg-surface/35 text-muted hover:border-orange-500/45 hover:bg-surface/60',
        !occupied && family && 'border-amber-500/25 hover:border-amber-500/45',
      )}
    >
      {occupied && (
        <>
          <span
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-orange-500/20 blur-2xl"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-orange-400/80 to-transparent"
          />
        </>
      )}

      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {occupied ? (
              <span className="flex items-center gap-1 rounded-full border border-orange-500/30 bg-orange-500/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-300">
                <span aria-hidden className="h-1 w-1 animate-ember rounded-full bg-orange-500" />
                {order.orderNo}
              </span>
            ) : (
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted/70">
                Free
              </span>
            )}
          </div>
          <p
            className={cn(
              'mt-1.5 text-2xl font-semibold leading-none tracking-tight',
              occupied ? 'text-fg' : 'text-fg/55 transition-colors group-hover:text-fg/80',
            )}
          >
            {table.name}
          </p>
          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted">
            {family && <Users className="h-3 w-3 text-amber-500/80" aria-hidden />}
            {table.seats} seats
            <span className="text-muted/40">·</span>
            <span className="truncate">{table.area}</span>
          </p>
        </div>

        {occupied ? (
          ready ? (
            <span className="flex shrink-0 items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
              </span>
              Ready
            </span>
          ) : (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-500 ring-1 ring-orange-500/20 dark:text-orange-300">
              <Flame className="h-3.5 w-3.5" aria-hidden />
            </span>
          )
        ) : (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface/60 text-muted transition-colors group-hover:border-orange-500/40 group-hover:text-orange-500">
            <Plus className="h-3.5 w-3.5" aria-hidden />
          </span>
        )}
      </div>

      {occupied ? (
        <div className="relative mt-auto pt-3">
          <div className="flex items-end justify-between gap-2">
            <div className="space-y-1 text-[11px] text-muted">
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" aria-hidden />
                {order.guests ?? 0} guests
                <span className="text-muted/40">·</span>
                {unitCount(order)} items
              </span>
              <span className={cn('flex items-center gap-1 font-medium', ELAPSED_CLASS[tone])}>
                <Clock3 className="h-3 w-3" aria-hidden />
                {formatElapsed(minutes)}
              </span>
            </div>
            <div className="text-right">
              <p className="tabular text-[17px] font-semibold leading-none text-fg">
                {formatPKR(order.total)}
              </p>
              <span className="mt-1.5 flex items-center justify-end gap-1 text-[10px] text-muted">
                <ChefHat className="h-3 w-3" aria-hidden />
                {kots} KOT{kots === 1 ? '' : 's'}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="relative mt-auto flex items-center justify-between pt-4">
          <span className="text-[11px] font-medium text-muted/80 transition-colors group-hover:text-orange-500">
            Tap to seat
          </span>
          <ReceiptText className="h-4 w-4 text-muted/50" aria-hidden />
        </div>
      )}
    </motion.button>
  )
})
