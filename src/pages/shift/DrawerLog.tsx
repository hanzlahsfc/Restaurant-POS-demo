/**
 * Recent drawer activity for the live shift.
 */

import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { DoorOpen, HandCoins, ReceiptText, RotateCcw } from 'lucide-react'
import type { DrawerEvent, Order, Shift, User } from '../../lib/types'
import { formatTime, timeAgo } from '../../lib/format'
import { Badge, Card, EmptyState } from '../../components/ui'
import {
  drawerReasonMeta,
  eventsForShift,
  userName,
} from './shiftUtils'

const ICONS = {
  sale: ReceiptText,
  manual: HandCoins,
  open: DoorOpen,
  close: RotateCcw,
} as const

const TONE_CLASS: Record<string, string> = {
  orange: 'bg-orange-500/12 text-orange-600 ring-orange-500/20 dark:text-orange-300',
  green: 'bg-emerald-500/12 text-emerald-600 ring-emerald-500/20 dark:text-emerald-300',
  red: 'bg-rose-500/12 text-rose-600 ring-rose-500/20 dark:text-rose-300',
  gray: 'bg-slate-500/12 text-slate-500 ring-slate-500/20 dark:text-slate-300',
  blue: 'bg-sky-500/12 text-sky-600 ring-sky-500/20 dark:text-sky-300',
  amber: 'bg-amber-500/12 text-amber-600 ring-amber-500/20 dark:text-amber-300',
  violet: 'bg-violet-500/12 text-violet-600 ring-violet-500/20 dark:text-violet-300',
}

export interface DrawerLogProps {
  shift: Shift
  events: DrawerEvent[]
  orders: Order[]
  users: User[]
}

export function DrawerLog({ shift, events, orders, users }: DrawerLogProps) {
  const [showAll, setShowAll] = useState(false)

  const scoped = useMemo(() => eventsForShift(events, shift), [events, shift])
  const cashSales = useMemo(() => scoped.filter((e) => e.reason === 'sale').length, [scoped])
  const manualOpens = useMemo(() => scoped.filter((e) => e.reason === 'manual').length, [scoped])

  const rows = useMemo(() => {
    const filtered = showAll ? scoped : scoped.filter((e) => e.reason !== 'sale')
    const source = filtered.length > 0 ? filtered : scoped
    return [...source]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, showAll ? 12 : 6)
  }, [scoped, showAll])

  const orderNo = (id?: string) => orders.find((o) => o.id === id)?.orderNo

  return (
    <Card className="flex h-full flex-col">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Cash drawer
          </p>
          <h2 className="mt-0.5 text-base font-semibold tracking-tight text-fg">Recent activity</h2>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="amber">{manualOpens} manual</Badge>
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="rounded-lg border border-line/80 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted transition hover:border-orange-500/40 hover:text-orange-500"
          >
            {showAll ? 'Key only' : 'Show all'}
          </button>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<DoorOpen className="h-5 w-5" />}
          title="No drawer events yet"
          text="Sales and manual opens will appear here as they happen."
          className="flex-1 border-0 bg-transparent py-8"
        />
      ) : (
        <ol className="relative flex-1 space-y-1">
          <span
            aria-hidden
            className="absolute bottom-3 left-[15px] top-3 w-px bg-gradient-to-b from-orange-500/25 via-line to-transparent"
          />
          <AnimatePresence initial={false}>
            {rows.map((event, index) => {
              const meta = drawerReasonMeta(event.reason)
              const Icon = ICONS[meta.icon]
              const no = orderNo(event.orderId)
              return (
                <motion.li
                  key={event.id}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: Math.min(index * 0.03, 0.18), duration: 0.2 }}
                  className="relative flex gap-3 rounded-xl px-1 py-2 transition-colors hover:bg-fg/[0.025] dark:hover:bg-white/[0.025]"
                >
                  <span
                    className={`relative z-[1] mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-1 ${TONE_CLASS[meta.tone]}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <p className="text-xs font-semibold text-fg">{meta.label}</p>
                      {no && (
                        <span className="font-mono text-[10px] text-orange-600 dark:text-orange-400">
                          {no}
                        </span>
                      )}
                      <span className="text-[10px] text-muted">{formatTime(event.createdAt)}</span>
                    </div>
                    <p className="truncate text-[11px] text-muted">
                      {event.note?.trim() || `${userName(users, event.userId)} · ${timeAgo(event.createdAt)}`}
                    </p>
                  </div>
                  <span className="shrink-0 self-center text-[10px] text-muted">
                    {userName(users, event.userId).split(' ')[0]}
                  </span>
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ol>
      )}

      <p className="mt-3 border-t border-line/60 pt-3 text-[10px] text-muted">
        {cashSales} cash sale{cashSales === 1 ? '' : 's'} opened the drawer automatically ·
        shift-open &amp; close entries are logged too.
      </p>
    </Card>
  )
}
