/**
 * Best sellers + slow movers (Agent 4).
 */
import { memo } from 'react'
import { motion } from 'framer-motion'
import { Crown, TrendingDown, Trophy } from 'lucide-react'
import clsx from 'clsx'
import { formatNum, formatPKR } from '../../lib/format'
import type { ItemRow } from './data'
import { marginColor } from './ItemProfitTable'
import { useAnimateOnce } from './useAnimateOnce'

const RANK_STYLE = [
  { bg: 'linear-gradient(135deg,#fbbf24,#d97706)', text: '#3b2503', glow: 'rgba(251,191,36,0.55)' },
  { bg: 'linear-gradient(135deg,#e2e8f0,#94a3b8)', text: '#1e293b', glow: 'rgba(203,213,225,0.45)' },
  { bg: 'linear-gradient(135deg,#fb923c,#b45309)', text: '#2b1503', glow: 'rgba(251,146,60,0.45)' },
]

function BestSellersBase({ rows }: { rows: ItemRow[] }) {
  const animate = useAnimateOnce('analytics-best-sellers')
  const max = rows.reduce((m, r) => Math.max(m, r.qty), 0)
  if (rows.length === 0) {
    return <p className="py-10 text-center text-xs text-muted">No items sold in this range yet.</p>
  }
  return (
    <ol className="flex flex-col gap-1">
      {rows.map((row, i) => {
        const pct = max > 0 ? (row.qty / max) * 100 : 0
        const medal = RANK_STYLE[i]
        return (
          <motion.li
            key={row.itemId}
            initial={animate ? { opacity: 0, x: -12 } : false}
            animate={{ opacity: 1, x: 0 }}
            transition={
              animate
                ? { delay: 0.05 + i * 0.045, duration: 0.35, ease: [0.22, 1, 0.36, 1] }
                : { duration: 0 }
            }
            className="relative overflow-hidden rounded-xl px-1.5 py-1.5 transition-colors hover:bg-fg/[0.035]"
          >
            <span
              className="pointer-events-none absolute inset-y-1 left-0 rounded-r-lg bg-gradient-to-r from-orange-500/20 to-amber-500/[0.03]"
              style={{ width: `${Math.max(4, pct)}%` }}
            />
            <div className="relative flex items-center gap-2.5">
              <span
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-bold shadow-sm"
                style={
                  medal
                    ? { background: medal.bg, color: medal.text, boxShadow: `0 0 14px -3px ${medal.glow}` }
                    : { background: 'rgba(148,163,184,0.14)', color: '#94a3b8' }
                }
              >
                {i === 0 ? <Crown className="h-3.5 w-3.5" /> : i < 3 ? <Trophy className="h-3 w-3" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-[12px] font-semibold text-fg">{row.name}</span>
                  <span className="tabular shrink-0 text-[11px] font-bold text-fg">
                    {formatNum(row.qty)}
                    <span className="ml-1 text-[9px] font-medium text-muted">sold</span>
                  </span>
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: row.color }} />
                    {row.categoryName}
                  </span>
                  <span className="tabular">{formatPKR(row.revenue)}</span>
                </span>
              </span>
            </div>
          </motion.li>
        )
      })}
    </ol>
  )
}

function SlowMoversBase({ rows }: { rows: ItemRow[] }) {
  const animate = useAnimateOnce('analytics-slow-movers')
  if (rows.length === 0) {
    return <p className="py-10 text-center text-xs text-muted">No slow movers — everything is selling.</p>
  }
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {rows.map((row, i) => {
        const zero = row.qty <= 0
        return (
          <motion.div
            key={row.itemId}
            initial={animate ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={animate ? { delay: 0.05 + i * 0.05, duration: 0.35 } : { duration: 0 }}
            className={clsx(
              'relative overflow-hidden rounded-xl border p-3',
              zero
                ? 'border-rose-500/25 bg-rose-500/[0.06]'
                : 'border-line/70 bg-elevated/40 hover:border-orange-400/30',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold text-fg">{row.name}</p>
                <p className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-muted">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: row.color }} />
                  {row.categoryName}
                </p>
              </div>
              <span
                className={clsx(
                  'inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide',
                  zero ? 'bg-rose-500/15 text-rose-400' : 'bg-amber-500/15 text-amber-500 dark:text-amber-300',
                )}
              >
                <TrendingDown className="h-2.5 w-2.5" />
                {zero ? '0 sold' : 'slow'}
              </span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div>
                <p className="tabular text-lg font-bold leading-none text-fg">{formatNum(row.qty)}</p>
                <p className="mt-0.5 text-[10px] text-muted">units · {formatPKR(row.revenue)}</p>
              </div>
              <span
                className="tabular text-[11px] font-semibold"
                style={{ color: marginColor(row.margin) }}
              >
                {row.qty > 0 ? `${row.margin.toFixed(0)}% margin` : 'untried'}
              </span>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

export const BestSellers = memo(BestSellersBase)
export const SlowMovers = memo(SlowMoversBase)
