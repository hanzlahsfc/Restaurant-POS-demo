/**
 * Live shift hero: running clock, drawer figures and the payment mix.
 */

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowDownUp,
  Banknote,
  CalendarClock,
  CreditCard,
  DoorOpen,
  Lock,
  Printer,
  ReceiptText,
  Timer,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import type { Shift, User } from '../../lib/types'
import { formatDateTime, formatPKR, formatTime } from '../../lib/format'
import { Badge, Button, Card, CountUp } from '../../components/ui'
import {
  formatDuration,
  initials,
  shiftDuration,
  shortShiftId,
  useNow,
  type PaymentSplitRow,
  type ShiftMetrics,
} from './shiftUtils'

function Stat({
  label,
  value,
  format = 'pkr',
  icon,
  accent = 'text-orange-500',
  delay = 0,
}: {
  label: string
  value: number
  format?: 'pkr' | 'num'
  icon: ReactNode
  accent?: string
  delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.25 }}
      className="rounded-xl border border-line/70 bg-surface/60 p-3 transition-colors hover:border-line dark:bg-white/[0.025]"
    >
      <div className={`mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted`}>
        <span className={accent}>{icon}</span>
        <span className="truncate">{label}</span>
      </div>
      <p className="truncate text-lg font-bold tracking-tight text-fg tabular-nums">
        <CountUp value={value} format={format} duration={700} />
      </p>
    </motion.div>
  )
}

export interface LiveShiftCardProps {
  shift: Shift
  metrics: ShiftMetrics
  user: User
  onOpenDrawer: () => void
  onCloseShift: () => void
  onViewReport: () => void
}

export function LiveShiftCard({
  shift,
  metrics,
  user,
  onOpenDrawer,
  onCloseShift,
  onViewReport,
}: LiveShiftCardProps) {
  const now = useNow(1000)
  const elapsed = shiftDuration(shift, now)

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <Card glow className="overflow-hidden p-0">
        {/* Header */}
        <div className="relative overflow-hidden border-b border-line/60 px-4 py-4 sm:px-5">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-orange-500/15 blur-3xl"
          />
          <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-sm font-bold text-white shadow-[0_10px_26px_-12px_rgba(249,115,22,0.95)]">
                  {initials(user.name)}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-surface bg-emerald-500">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                </span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold tracking-tight text-fg">{user.name}</h2>
                  <Badge tone="green" dot>Shift live</Badge>
                  <span className="font-mono text-[10px] text-muted">{shortShiftId(shift.id)}</span>
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="h-3 w-3" />
                    Opened {formatDateTime(shift.openedAt)}
                  </span>
                  <span className="text-muted/40">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Timer className="h-3 w-3" />
                    {formatDuration(elapsed, true)} running
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:justify-end">
              <Button
                size="sm"
                variant="outline"
                onClick={onViewReport}
                icon={<Printer className="h-3.5 w-3.5" />}
              >
                Snapshot
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={onCloseShift}
                className="border-rose-500/30 text-rose-600 hover:border-rose-500/50 hover:bg-rose-500/[0.06] hover:text-rose-500 dark:text-rose-300"
                icon={<Lock className="h-3.5 w-3.5" />}
              >
                Close shift
              </Button>
            </div>
          </div>
        </div>

        {/* Figures */}
        <div className="grid gap-2.5 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="relative overflow-hidden rounded-xl border border-orange-500/30 bg-gradient-to-br from-orange-500/[0.14] via-amber-500/[0.06] to-transparent p-4 sm:col-span-2"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-6 -top-10 h-32 w-32 rounded-full bg-orange-500/20 blur-2xl"
            />
            <div className="relative">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-orange-600 dark:text-orange-300">
                <Wallet className="h-3.5 w-3.5" /> Expected cash in drawer
              </p>
              <p className="mt-1.5 text-[1.9rem] font-bold leading-none tracking-tight text-fg tabular-nums sm:text-4xl">
                <CountUp value={metrics.expectedCash} format="pkr" duration={900} />
              </p>
              <p className="mt-2 text-[11px] text-muted">
                {formatPKR(shift.openingCash)} opening float + {formatPKR(metrics.cash)} cash sales
              </p>
            </div>
          </motion.div>

          <Stat
            label="Paid orders"
            value={metrics.orders}
            format="num"
            icon={<ReceiptText className="h-3.5 w-3.5" />}
            delay={0.04}
          />
          <Stat
            label="Cash collected"
            value={metrics.cash}
            icon={<Banknote className="h-3.5 w-3.5" />}
            accent="text-emerald-500"
            delay={0.08}
          />
          <Stat
            label="Opening float"
            value={shift.openingCash}
            icon={<Banknote className="h-3.5 w-3.5" />}
            accent="text-sky-500"
            delay={0.12}
          />
          <Stat
            label="Card & wallet"
            value={metrics.card + metrics.wallet}
            icon={<CreditCard className="h-3.5 w-3.5" />}
            accent="text-violet-500"
            delay={0.16}
          />
          <Stat
            label="Drawer opens"
            value={metrics.drawerOpens}
            format="num"
            icon={<DoorOpen className="h-3.5 w-3.5" />}
            accent="text-amber-500"
            delay={0.2}
          />
          <Stat
            label="Average bill"
            value={metrics.avgBill}
            icon={<ArrowDownUp className="h-3.5 w-3.5" />}
            accent="text-emerald-500"
            delay={0.24}
          />
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 border-t border-line/60 bg-fg/[0.015] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:bg-white/[0.015]">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-muted">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
            {metrics.orders} bill{metrics.orders === 1 ? '' : 's'} settled · {formatPKR(metrics.collected)} collected in total
          </p>
          <Button onClick={onOpenDrawer} icon={<DoorOpen className="h-4 w-4" />} className="w-full sm:w-auto">
            Open drawer
          </Button>
        </div>
      </Card>
    </motion.div>
  )
}

export interface ShiftSnapshotCardProps {
  shift: Shift
  metrics: ShiftMetrics
  split: PaymentSplitRow[]
  user: User
}

const SPLIT_STYLE: Record<string, { bar: string; dot: string }> = {
  cash: { bar: 'from-emerald-500 to-emerald-400', dot: 'bg-emerald-500' },
  card: { bar: 'from-sky-500 to-sky-400', dot: 'bg-sky-500' },
  easypaisa: { bar: 'from-lime-500 to-lime-400', dot: 'bg-lime-500' },
  jazzcash: { bar: 'from-rose-500 to-rose-400', dot: 'bg-rose-500' },
}

export function ShiftSnapshotCard({ shift, metrics, split, user }: ShiftSnapshotCardProps) {
  const collected = split.reduce((sum, row) => sum + row.amount, 0)

  return (
    <Card className="flex h-full flex-col">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Shift snapshot</p>
          <h2 className="mt-0.5 text-base font-semibold tracking-tight text-fg">Payment mix</h2>
        </div>
        <Badge tone="gray">{formatTime(shift.openedAt)} → now</Badge>
      </div>

      {collected === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line/70 py-8 text-center text-xs text-muted">
          No payments yet — the first bill will show up here.
        </div>
      ) : (
        <div className="space-y-3">
          {split.map((row) => {
            const pct = collected > 0 ? (row.amount / collected) * 100 : 0
            const style = SPLIT_STYLE[row.method]
            return (
              <div key={row.method}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 font-medium text-fg">
                    <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                    {row.label}
                  </span>
                  <span className="tabular-nums text-muted">
                    {formatPKR(row.amount)} <span className="text-[10px]">({pct.toFixed(0)}%)</span>
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-fg/[0.06] dark:bg-white/[0.07]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className={`h-full rounded-full bg-gradient-to-r ${style.bar}`}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-line/60 pt-3 text-[11px]">
        <div className="rounded-lg bg-fg/[0.02] px-2 py-1.5 dark:bg-white/[0.025]">
          <dt className="text-muted">Cashier</dt>
          <dd className="truncate font-semibold text-fg">{user.name}</dd>
        </div>
        <div className="rounded-lg bg-fg/[0.02] px-2 py-1.5 dark:bg-white/[0.025]">
          <dt className="text-muted">Drawer opens</dt>
          <dd className="font-semibold tabular-nums text-fg">{metrics.drawerOpens}</dd>
        </div>
        <div className="rounded-lg bg-fg/[0.02] px-2 py-1.5 dark:bg-white/[0.025]">
          <dt className="text-muted">Discounts</dt>
          <dd className="font-semibold tabular-nums text-fg">{formatPKR(metrics.discounts)}</dd>
        </div>
        <div className="rounded-lg bg-fg/[0.02] px-2 py-1.5 dark:bg-white/[0.025]">
          <dt className="text-muted">Collected</dt>
          <dd className="font-semibold tabular-nums text-fg">{formatPKR(metrics.collected)}</dd>
        </div>
      </dl>
    </Card>
  )
}
