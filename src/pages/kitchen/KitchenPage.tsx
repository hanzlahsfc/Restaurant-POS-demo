import { useCallback, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bike,
  CheckCheck,
  ChefHat,
  Flame,
  LayoutGrid,
  RotateCcw,
  ShoppingBag,
  Timer,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import { useStore } from '../../lib/store'
import type { Kot, Order, OrderType } from '../../lib/types'
import { formatDate, formatTime } from '../../lib/format'
import { cn, toast } from '../../components/ui'
import {
  formatElapsed,
  KotCard,
  ORDER_TYPE_META,
  urgencyOf,
} from './KotCard'

type Filter = 'all' | OrderType

const FILTERS: { id: Filter; label: string; Icon: LucideIcon }[] = [
  { id: 'all', label: 'All', Icon: LayoutGrid },
  { id: 'dine-in', label: 'Dine-in', Icon: UtensilsCrossed },
  { id: 'takeaway', label: 'Takeaway', Icon: ShoppingBag },
  { id: 'delivery', label: 'Delivery', Icon: Bike },
]

interface Ticket {
  key: string
  order: Order
  kot: Kot
  tableName?: string
}

function sameDay(iso: string | undefined, ref: Date): boolean {
  if (!iso) return false
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return false
  return (
    d.getFullYear() === ref.getFullYear() &&
    d.getMonth() === ref.getMonth() &&
    d.getDate() === ref.getDate()
  )
}

export default function KitchenPage() {
  const orders = useStore((s) => s.orders)
  const tables = useStore((s) => s.tables)
  const setKotStatus = useStore((s) => s.setKotStatus)

  const [now, setNow] = useState(() => Date.now())
  const [filter, setFilter] = useState<Filter>('all')
  const [readyStamps, setReadyStamps] = useState<Record<string, number>>({})

  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(tick)
  }, [])

  const tableMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const t of tables) map[t.id] = t.name
    return map
  }, [tables])

  const { cook, ready } = useMemo(() => {
    const cookTickets: Ticket[] = []
    const readyTickets: Ticket[] = []
    const ref = new Date(now)

    for (const order of orders) {
      if (order.status === 'voided') continue
      const isOpen = order.status === 'open'
      const paidToday = order.status === 'paid' && sameDay(order.paidAt, ref)
      if (!isOpen && !paidToday) continue

      for (const kot of order.kots ?? []) {
        // Ready KOTs only live on the pass for orders still open on the floor.
        if (!isOpen && kot.status === 'ready') continue
        const ticket: Ticket = {
          key: `${order.id}:${kot.no}`,
          order,
          kot,
          tableName: order.tableId ? tableMap[order.tableId] : undefined,
        }
        if (kot.status === 'pending') cookTickets.push(ticket)
        else readyTickets.push(ticket)
      }
    }

    cookTickets.sort(
      (a, b) => new Date(a.kot.createdAt).getTime() - new Date(b.kot.createdAt).getTime(),
    )
    readyTickets.sort(
      (a, b) => new Date(b.kot.createdAt).getTime() - new Date(a.kot.createdAt).getTime(),
    )

    return { cook: cookTickets.slice(0, 60), ready: readyTickets.slice(0, 16) }
  }, [orders, now, tableMap])

  const filteredCook = useMemo(
    () => (filter === 'all' ? cook : cook.filter((t) => t.order.type === filter)),
    [cook, filter],
  )

  const sortedReady = useMemo(() => {
    const stampOf = (t: Ticket) => readyStamps[t.key] ?? new Date(t.kot.createdAt).getTime()
    return [...ready]
      .filter((t) => filter === 'all' || t.order.type === filter)
      .sort((a, b) => stampOf(b) - stampOf(a))
  }, [ready, filter, readyStamps])

  const summary = useMemo(() => {
    const totals = new Map<string, number>()
    for (const ticket of filteredCook) {
      for (const line of ticket.kot.lines) {
        totals.set(line.name, (totals.get(line.name) ?? 0) + line.qty)
      }
    }
    return [...totals.entries()]
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name))
  }, [filteredCook])

  const lateCount = filteredCook.filter(
    (t) => urgencyOf(now - new Date(t.kot.createdAt).getTime()) !== 'cool',
  ).length
  const overdueCount = filteredCook.filter(
    (t) => urgencyOf(now - new Date(t.kot.createdAt).getTime()) === 'hot',
  ).length

  const avgMins = filteredCook.length
    ? Math.round(
        filteredCook.reduce(
          (sum, t) => sum + (now - new Date(t.kot.createdAt).getTime()) / 60_000,
          0,
        ) / filteredCook.length,
      )
    : 0

  const filterCount = (id: Filter) =>
    id === 'all' ? cook.length : cook.filter((t) => t.order.type === id).length

  const handleReady = useCallback(
    (order: Order, kot: Kot) => {
      setKotStatus(order.id, kot.no, 'ready')
      setReadyStamps((prev) => ({ ...prev, [`${order.id}:${kot.no}`]: Date.now() }))
      toast(`KOT #${kot.no} marked ready`, 'success')
    },
    [setKotStatus],
  )

  const handleRecall = (ticket: Ticket) => {
    setKotStatus(ticket.order.id, ticket.kot.no, 'pending')
    toast(`KOT #${ticket.kot.no} recalled to the kitchen`, 'warning')
  }

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0a0a0d] p-4 text-white shadow-[0_40px_100px_-50px_rgba(0,0,0,0.95)] sm:p-5 lg:p-6">
      {/* ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-orange-500/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-amber-500/[0.06] blur-3xl"
      />

      <div className="relative z-10">
        {/* ── header ─────────────────────────────────────────────── */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 shadow-[0_14px_34px_-14px_rgba(249,115,22,0.9)]">
              <ChefHat className="h-6 w-6 text-white" strokeWidth={2.2} />
              <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-[#0a0a0d] bg-emerald-400" />
              </span>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.32em] text-orange-300/80">
                Kitchen Display
              </p>
              <h1 className="text-xl font-black leading-tight tracking-tight sm:text-2xl">
                Line Cook Board
              </h1>
              <p className="mt-0.5 text-[11px] font-medium text-white/40">
                {formatDate(now, 'weekday')} · live KOT queue
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2">
              <Timer className="h-4 w-4 text-orange-400" />
              <div className="leading-tight">
                <p className="text-lg font-bold tabular-nums">
                  {new Date(now).toLocaleTimeString('en-GB', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </p>
                <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
                  Kitchen clock
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-orange-400/25 bg-orange-500/10 px-3.5 py-2.5">
              <Flame className="h-4 w-4 text-orange-400" />
              <div className="leading-tight">
                <p className="text-xl font-black tabular-nums text-orange-200">{cook.length}</p>
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-orange-300/60">
                  To cook
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-2.5">
              <CheckCheck className="h-4 w-4 text-emerald-400" />
              <div className="leading-tight">
                <p className="text-xl font-black tabular-nums text-emerald-200">{ready.length}</p>
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-300/60">
                  Ready
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── filters + live stats ───────────────────────────────── */}
        <div className="mt-5 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label="Filter tickets by order type" className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map(({ id, label, Icon }) => {
              const active = filter === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition',
                    active
                      ? 'border-orange-400/50 bg-orange-500/15 text-orange-200 shadow-[0_8px_22px_-14px_rgba(249,115,22,0.9)]'
                      : 'border-white/10 bg-white/[0.03] text-white/55 hover:border-white/20 hover:text-white/90',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                      active ? 'bg-orange-400/20 text-orange-100' : 'bg-white/[0.06] text-white/40',
                    )}
                  >
                    {filterCount(id)}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-3 text-[11px] font-semibold text-white/45">
            <span className="tabular-nums">
              avg wait <span className="text-white/80">{avgMins}m</span>
            </span>
            <span className="h-3 w-px bg-white/10" />
            <span className={cn('tabular-nums', lateCount > 0 ? 'text-amber-300' : '')}>
              {lateCount} late
            </span>
            <span className="h-3 w-px bg-white/10" />
            <span className={cn('tabular-nums', overdueCount > 0 ? 'text-rose-300' : '')}>
              {overdueCount} overdue
            </span>
          </div>
        </div>

        {/* ── to-cook summary ────────────────────────────────────── */}
        <div className="mt-4 rounded-2xl border border-orange-400/15 bg-gradient-to-r from-orange-500/[0.09] via-orange-500/[0.04] to-transparent px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300/85">
              <Flame className="h-3.5 w-3.5" />
              To cook
            </span>
            <span className="text-white/20">·</span>
            {summary.length === 0 ? (
              <span className="text-[13px] font-medium text-white/40">Nothing on the fire</span>
            ) : (
              <>
                {summary.slice(0, 14).map((item) => (
                  <span
                    key={item.name}
                    className="inline-flex items-baseline gap-1 rounded-md bg-white/[0.05] px-2 py-0.5 text-[13px] leading-relaxed text-white/70 ring-1 ring-inset ring-white/[0.06]"
                  >
                    <b className="text-[14px] font-black tabular-nums text-white">{item.qty}</b>
                    {item.name}
                  </span>
                ))}
                {summary.length > 14 && (
                  <span className="text-[11px] font-semibold text-white/35">
                    +{summary.length - 14} more
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* ── board ──────────────────────────────────────────────── */}
        <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]">
          <section aria-label="Tickets to cook" className="min-w-0">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">
                <Flame className="h-4 w-4 text-orange-400" />
                To cook
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] tabular-nums text-white/60">
                  {filteredCook.length}
                </span>
              </h2>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/25">
                Oldest first
              </span>
            </div>

            {filteredCook.length === 0 ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.015] px-6 py-12 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-400 ring-1 ring-emerald-400/20">
                  <ChefHat className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-white">All caught up</p>
                <p className="mt-1 max-w-xs text-xs text-white/40">
                  No pending KOTs{filter !== 'all' ? ` for ${ORDER_TYPE_META[filter].label.toLowerCase()} orders` : ''}. New tickets appear here the moment the counter fires them.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                <AnimatePresence initial={false}>
                  {filteredCook.map((ticket, index) => (
                    <KotCard
                      key={ticket.key}
                      order={ticket.order}
                      kot={ticket.kot}
                      tableName={ticket.tableName}
                      index={index}
                      onReady={handleReady}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}
          </section>

          <aside
            aria-label="Ready tickets"
            className="flex flex-col overflow-hidden rounded-2xl border border-emerald-400/20 bg-[#0b1310] xl:sticky xl:top-[88px] xl:max-h-[calc(100vh-108px)]"
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] bg-emerald-400/[0.05] px-4 py-3">
              <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300/85">
                <CheckCheck className="h-4 w-4 text-emerald-400" />
                Ready
              </h2>
              <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold tabular-nums text-emerald-300">
                {sortedReady.length}
              </span>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
              <AnimatePresence initial={false}>
                {sortedReady.map((ticket) => (
                  <ReadyTicket
                    key={ticket.key}
                    ticket={ticket}
                    onRecall={() => handleRecall(ticket)}
                  />
                ))}
              </AnimatePresence>
              {sortedReady.length === 0 && (
                <div className="flex min-h-[160px] flex-col items-center justify-center rounded-xl border border-dashed border-emerald-400/15 bg-emerald-400/[0.02] px-4 py-8 text-center">
                  <CheckCheck className="mb-2 h-6 w-6 text-emerald-400/40" />
                  <p className="text-xs font-semibold text-white/55">Nothing waiting on the pass</p>
                  <p className="mt-1 text-[11px] text-white/30">
                    Marked-ready KOTs land here for recall.
                  </p>
                </div>
              )}
            </div>

            {sortedReady.length > 0 && (
              <p className="border-t border-white/[0.07] px-4 py-2 text-[10px] font-medium text-white/30">
                Tap recall to send a ticket back to the fire.
              </p>
            )}
          </aside>
        </div>
      </div>
    </div>
  )
}

interface ReadyTicketProps {
  ticket: Ticket
  onRecall: () => void
}

function ReadyTicket({ ticket, onRecall }: ReadyTicketProps) {
  const { order, kot, tableName } = ticket
  const meta = ORDER_TYPE_META[order.type]
  const TypeIcon = meta.Icon

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18, scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 340, damping: 30 }}
      className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.055] p-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <CheckCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span className="truncate text-sm font-bold tabular-nums text-white">
              KOT #{kot.no}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold',
                meta.chip,
              )}
            >
              <TypeIcon className="h-2.5 w-2.5" />
              {meta.label}
            </span>
            {order.type === 'dine-in' && tableName && (
              <span className="text-[10px] font-semibold text-white/55">Table {tableName}</span>
            )}
            <span className="text-[10px] font-medium tabular-nums text-white/25">
              {order.orderNo}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onRecall}
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2 text-[10px] font-bold text-amber-300 transition hover:bg-amber-400/20 active:scale-95"
          aria-label={`Recall KOT ${kot.no}`}
        >
          <RotateCcw className="h-3 w-3" />
          Recall
        </button>
      </div>

      <p className="mt-2 line-clamp-2 text-[11px] leading-snug text-white/55">
        {kot.lines.map((l) => `${l.qty}× ${l.name}`).join(' · ')}
      </p>

      <div className="mt-2 flex items-center justify-between border-t border-white/[0.06] pt-1.5 text-[9px] font-medium uppercase tracking-wider text-white/25">
        <span>Sent {formatTime(kot.createdAt)}</span>
        <span className="inline-flex items-center gap-1 text-emerald-400/70">
          <Timer className="h-2.5 w-2.5" />
          {formatElapsed(Date.now() - new Date(kot.createdAt).getTime())} ago
        </span>
      </div>
    </motion.div>
  )
}
