import { memo } from 'react'
import { motion } from 'framer-motion'
import {
  Bike,
  Check,
  Clock3,
  Flame,
  ShoppingBag,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import type { Kot, Order, OrderType } from '../../lib/types'
import { formatTime } from '../../lib/format'
import { cn } from '../../components/ui'
import { useAnimateOnce, useTick } from '../pos/perf'

export const ORDER_TYPE_META: Record<
  OrderType,
  { label: string; Icon: LucideIcon; chip: string; bar: string }
> = {
  'dine-in': {
    label: 'Dine-in',
    Icon: UtensilsCrossed,
    chip: 'border-orange-400/30 bg-orange-400/10 text-orange-300',
    bar: 'from-orange-500 via-amber-400 to-transparent',
  },
  takeaway: {
    label: 'Takeaway',
    Icon: ShoppingBag,
    chip: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
    bar: 'from-sky-500 via-cyan-400 to-transparent',
  },
  delivery: {
    label: 'Delivery',
    Icon: Bike,
    chip: 'border-violet-400/30 bg-violet-400/10 text-violet-300',
    bar: 'from-violet-500 via-fuchsia-400 to-transparent',
  },
}

export type Urgency = 'cool' | 'warm' | 'hot'

export function urgencyOf(ms: number): Urgency {
  const mins = ms / 60000
  if (mins >= 20) return 'hot'
  if (mins >= 10) return 'warm'
  return 'cool'
}

export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

const URGENCY_STYLES: Record<
  Urgency,
  { card: string; pill: string; dot: string; label: string }
> = {
  cool: {
    card: 'border-white/10 hover:border-white/20',
    pill: 'border-white/10 bg-white/[0.04] text-white/80',
    dot: 'bg-emerald-400',
    label: 'On track',
  },
  warm: {
    card:
      'border-amber-400/45 shadow-[0_0_0_1px_rgba(245,158,11,0.12),0_18px_44px_-26px_rgba(245,158,11,0.75)]',
    pill: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
    dot: 'bg-amber-400',
    label: 'Running late',
  },
  hot: {
    card:
      'border-rose-500/55 shadow-[0_0_0_1px_rgba(244,63,94,0.18),0_18px_50px_-24px_rgba(244,63,94,0.85)]',
    pill: 'border-rose-400/45 bg-rose-500/15 text-rose-300',
    dot: 'bg-rose-500',
    label: 'Overdue',
  },
}

interface KotCardProps {
  order: Order
  kot: Kot
  tableName?: string
  index: number
  onReady: (order: Order, kot: Kot) => void
}

/** A single live KOT card on the "to cook" board. The elapsed badge owns its
 *  own 30s ticker so the rest of the board never re-renders for a clock. */
export const KotCard = memo(function KotCard({
  order,
  kot,
  tableName,
  index,
  onReady,
}: KotCardProps) {
  const now = useTick(30_000)
  const animate = useAnimateOnce('kitchen:cards')
  const meta = ORDER_TYPE_META[order.type]
  const TypeIcon = meta.Icon
  const created = new Date(kot.createdAt).getTime()
  const elapsed = Number.isFinite(created) ? now - created : 0
  const urgency = urgencyOf(elapsed)
  const tone = URGENCY_STYLES[urgency]
  const totalQty = kot.lines.reduce((sum, l) => sum + l.qty, 0)

  return (
    <motion.article
      layout
      initial={animate ? { opacity: 0, y: 18, scale: 0.96 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.95 }}
      transition={{
        type: 'spring',
        stiffness: 320,
        damping: 30,
        delay: animate ? Math.min(index * 0.045, 0.35) : 0,
      }}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border bg-[#15151a] transition-colors duration-300',
        tone.card,
      )}
    >
      <span
        aria-hidden
        className={cn('absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r', meta.bar)}
      />

      <div className="flex items-start justify-between gap-3 px-4 pb-1 pt-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/35">
              KOT
            </span>
            <span className="text-[28px] font-black leading-none tracking-tight text-white tabular-nums sm:text-[32px]">
              #{kot.no}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
                meta.chip,
              )}
            >
              <TypeIcon className="h-3 w-3" />
              {meta.label}
            </span>
            {order.type === 'dine-in' && tableName && (
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] font-semibold text-white/85">
                Table {tableName}
              </span>
            )}
            {order.type !== 'dine-in' && order.customer?.name && (
              <span className="max-w-[9rem] truncate rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-white/55">
                {order.customer.name}
              </span>
            )}
            <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[11px] font-medium text-white/45 tabular-nums">
              {totalQty} {totalQty === 1 ? 'item' : 'items'}
            </span>
          </div>
        </div>

        <div
          className={cn(
            'flex shrink-0 flex-col items-end rounded-xl border px-2.5 py-1.5',
            tone.pill,
          )}
          title={`${tone.label} — elapsed since KOT was sent`}
        >
          <span className="flex items-center gap-1.5">
            <span className="relative flex h-1.5 w-1.5">
              {urgency === 'hot' && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
              )}
              <span className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', tone.dot)} />
            </span>
            <span className="text-base font-bold leading-none tabular-nums">
              {formatElapsed(elapsed)}
            </span>
          </span>
          <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] opacity-70">
            elapsed
          </span>
        </div>
      </div>

      <ul className="mt-2 flex-1 divide-y divide-white/[0.06] px-2">
        {kot.lines.map((line, i) => (
          <li key={`${line.name}-${i}`} className="flex gap-3 px-2 py-2.5">
            <span className="mt-px inline-flex h-6 min-w-[1.6rem] shrink-0 items-center justify-center rounded-md bg-orange-500/15 px-1 text-[13px] font-bold text-orange-300 tabular-nums ring-1 ring-inset ring-orange-400/20">
              {line.qty}
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold leading-snug text-white">{line.name}</p>
              {line.note && (
                <p className="mt-0.5 flex items-start gap-1 text-xs italic leading-snug text-amber-300/90">
                  <Flame className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>{line.note}</span>
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-auto border-t border-white/[0.07] bg-black/20 p-3">
        <div className="mb-2 flex items-center justify-between px-0.5 text-[10px] font-medium uppercase tracking-wider text-white/35">
          <span className="inline-flex items-center gap-1">
            <Clock3 className="h-3 w-3" />
            Sent {formatTime(kot.createdAt)}
          </span>
          <span className="tabular-nums">{order.orderNo}</span>
        </div>
        <button
          type="button"
          onClick={() => onReady(order, kot)}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-300/40 bg-gradient-to-b from-emerald-400 to-emerald-500 text-sm font-bold text-emerald-950 shadow-[0_10px_26px_-14px_rgba(16,185,129,0.9)] transition hover:from-emerald-300 hover:to-emerald-400 active:scale-[0.985]"
        >
          <Check className="h-4 w-4" strokeWidth={3} />
          Mark ready
        </button>
      </div>
    </motion.article>
  )
})
