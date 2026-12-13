import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  CircleDollarSign,
  Clock,
  Home,
  MapPin,
  PackageCheck,
  Phone,
  Plus,
  Printer,
  ReceiptText,
  Search,
  Timer,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatPKR, formatTime } from '../../lib/format'
import {
  useDeliveryData,
  type DeliveryStatus,
  type Order,
  type Rider,
} from './deliveryData'
import { printDeliveryKot, printDeliveryReceipt } from './print'

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function dayKey(input: string | number | Date): string {
  const d = new Date(input)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`
}

function minsBetween(fromIso: string, toIso: string | number): number {
  const a = new Date(fromIso).getTime()
  const b = new Date(toIso).getTime()
  return Math.max(0, Math.round((b - a) / 60_000))
}

function elapsedLabel(mins: number): string {
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

function itemsCount(order: Order): number {
  return order.lines.reduce((s, l) => s + l.qty, 0)
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}

const RIDER_TINTS = [
  'from-amber-500/90 to-orange-600/90',
  'from-orange-500/90 to-rose-600/90',
  'from-emerald-500/90 to-teal-600/90',
  'from-sky-500/90 to-indigo-600/90',
]

const COLUMNS: {
  status: DeliveryStatus
  title: string
  short: string
  icon: LucideIcon
  dot: string
  ring: string
  text: string
  bar: string
}[] = [
  {
    status: 'preparing',
    title: 'Preparing',
    short: 'In the kitchen',
    icon: ChefHat,
    dot: 'bg-amber-400',
    ring: 'border-amber-400/30',
    text: 'text-amber-400',
    bar: 'from-amber-500 to-orange-500',
  },
  {
    status: 'out',
    title: 'Out for delivery',
    short: 'On the road',
    icon: Bike,
    dot: 'bg-orange-400',
    ring: 'border-orange-400/30',
    text: 'text-orange-400',
    bar: 'from-orange-500 to-rose-500',
  },
  {
    status: 'delivered',
    title: 'Delivered today',
    short: 'Completed',
    icon: CheckCircle2,
    dot: 'bg-emerald-400',
    ring: 'border-emerald-400/30',
    text: 'text-emerald-400',
    bar: 'from-emerald-500 to-teal-500',
  },
]

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
  delay = 0,
}: {
  label: string
  value: string
  sub: string
  icon: LucideIcon
  accent: string
  delay?: number
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="group relative overflow-hidden rounded-2xl border border-line/70 bg-surface/70 p-4 shadow-soft backdrop-blur-xl lift:bg-elevated"
    >
      <div
        className={`pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-gradient-to-br ${accent} opacity-20 blur-2xl transition-opacity group-hover:opacity-35`}
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
          <p className="mt-2 truncate text-2xl font-extrabold tabular text-fg">{value}</p>
          <p className="mt-1 truncate text-xs text-muted">{sub}</p>
        </div>
        <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-lg`}>
          <Icon className="h-5 w-5" strokeWidth={2.2} />
        </div>
      </div>
    </motion.div>
  )
}

function RiderSelect({
  order,
  riders,
  onChange,
}: {
  order: Order
  riders: Rider[]
  onChange: (riderId: string) => void
}) {
  return (
    <label className="relative inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-line/70 bg-canvas/60 pl-2 pr-1 text-[11px] font-medium text-muted">
      <Bike className="h-3.5 w-3.5 shrink-0 text-muted" />
      <select
        value={order.riderId ?? ''}
        onChange={(e) => onChange(e.target.value)}
        onClick={(e) => e.stopPropagation()}
        className="min-w-0 cursor-pointer appearance-none bg-transparent py-1 pr-5 text-xs font-semibold text-fg outline-none"
        aria-label={`Assign rider for ${order.orderNo}`}
      >
        <option value="">Unassigned</option>
        {riders
          .filter((r) => r.active)
          .map((r) => (
            <option key={r.id} value={r.id}>
              {r.name.split(' ')[0]}
            </option>
          ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-muted" />
    </label>
  )
}

function OrderCard({
  order,
  riders,
  now,
  onMove,
  onAssign,
  onSettle,
}: {
  order: Order
  riders: Rider[]
  now: number
  onMove: (status: DeliveryStatus) => void
  onAssign: (riderId: string) => void
  onSettle: () => void
}) {
  const status = (order.deliveryStatus ?? 'preparing') as DeliveryStatus
  const rider = riders.find((r) => r.id === order.riderId)
  const age = minsBetween(order.createdAt, now)
  const deliveredIn = minsBetween(order.createdAt, order.updatedAt)
  const overdue = (status === 'preparing' && age >= 20) || (status === 'out' && age >= 40)

  const accent =
    status === 'preparing'
      ? 'from-amber-400 to-orange-500'
      : status === 'out'
        ? 'from-orange-500 to-rose-500'
        : 'from-emerald-500 to-teal-500'

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.22 }}
      draggable
      onDragStart={(e) => {
        const dt = (e as unknown as DragEvent).dataTransfer
        dt?.setData('text/plain', order.id)
        dt?.setData('application/x-tikkapos-order', order.id)
        if (dt) dt.effectAllowed = 'move'
      }}
      className="group relative cursor-grab overflow-hidden rounded-xl border border-line/70 bg-surface/80 p-3.5 shadow-sm backdrop-blur-md transition hover:border-line active:cursor-grabbing"
    >
      <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${accent}`} />

      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-mono text-[13px] font-bold tracking-tight text-fg">{order.orderNo}</span>
          {order.status === 'paid' ? (
            <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-400">
              Paid
            </span>
          ) : (
            <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-amber-400">
              COD
            </span>
          )}
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular ${
            overdue
              ? 'bg-rose-500/15 text-rose-400'
              : status === 'delivered'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-canvas/80 text-muted'
          }`}
        >
          <Clock className="h-3 w-3" />
          {status === 'delivered' ? `in ${elapsedLabel(deliveredIn)}` : elapsedLabel(age)}
        </span>
      </div>

      <div className="mt-2.5">
        <p className="truncate text-sm font-semibold text-fg">{order.customer?.name ?? 'Walk-in customer'}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
          {order.customer?.phone ? (
            <a
              href={`tel:${order.customer.phone.replace(/\s/g, '')}`}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition hover:text-orange-400"
            >
              <Phone className="h-3 w-3" />
              {order.customer.phone}
            </a>
          ) : null}
          <span className="inline-flex items-center gap-1 text-[11px] text-muted">
            <PackageCheck className="h-3 w-3" />
            {itemsCount(order)} items
          </span>
        </div>
        {order.customer?.address ? (
          <p className="mt-1.5 flex items-start gap-1 text-[11px] leading-snug text-muted">
            <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-orange-400/80" />
            <span className="line-clamp-2">{order.customer.address}</span>
          </p>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-canvas/50 px-2 py-1.5">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wide text-muted">Total</p>
          <p className="text-sm font-extrabold tabular text-fg">{formatPKR(order.total)}</p>
        </div>
        <RiderSelect order={order} riders={riders} onChange={onAssign} />
      </div>

      <div className="mt-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => printDeliveryKot(order, riders)}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-line/70 bg-transparent px-2 py-1.5 text-[10px] font-semibold text-muted transition hover:border-orange-400/40 hover:text-orange-400"
        >
          <Printer className="h-3 w-3" />
          KOT
        </button>
        <button
          type="button"
          onClick={() => printDeliveryReceipt(order, riders)}
          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-line/70 bg-transparent px-2 py-1.5 text-[10px] font-semibold text-muted transition hover:border-orange-400/40 hover:text-orange-400"
        >
          <ReceiptText className="h-3 w-3" />
          Receipt
        </button>

        {status === 'preparing' ? (
          <button
            type="button"
            onClick={() => onMove('out')}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-amber-500 to-orange-600 px-2.5 py-1.5 text-[10px] font-bold text-white shadow-sm transition hover:brightness-110"
          >
            Dispatch
            <ArrowRight className="h-3 w-3" />
          </button>
        ) : null}

        {status === 'out' ? (
          <>
            <button
              type="button"
              onClick={() => onMove('preparing')}
              aria-label="Move back to preparing"
              className="inline-flex items-center justify-center rounded-lg border border-line/70 px-1.5 py-1.5 text-muted transition hover:text-fg"
            >
              <ArrowLeft className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onMove('delivered')}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 px-2.5 py-1.5 text-[10px] font-bold text-white shadow-sm transition hover:brightness-110"
            >
              Delivered
              <Check className="h-3 w-3" />
            </button>
          </>
        ) : null}

        {status === 'delivered' ? (
          order.status === 'paid' ? (
            <span className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-1.5 text-[10px] font-bold text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              Settled
            </span>
          ) : (
            <button
              type="button"
              onClick={onSettle}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-orange-500 to-amber-500 px-2 py-1.5 text-[10px] font-bold text-white shadow-sm transition hover:brightness-110"
            >
              <Wallet className="h-3 w-3" />
              Settle
            </button>
          )
        ) : null}
      </div>

      <p className="mt-1.5 truncate text-[10px] text-muted/80">
        {rider ? (
          <>
            <span className="font-semibold text-muted">{rider.name}</span>
            {' · '}
            {status === 'delivered'
              ? `delivered ${formatTime(order.updatedAt)}`
              : `placed ${formatTime(order.createdAt)}`}
          </>
        ) : (
          <>No rider assigned · placed {formatTime(order.createdAt)}</>
        )}
      </p>
    </motion.article>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function DeliveryPage() {
  const navigate = useNavigate()
  const { riders, orders, setDeliveryStatus, assignRider } = useDeliveryData()
  const [now, setNow] = useState(() => Date.now())
  const [query, setQuery] = useState('')
  const [riderFilter, setRiderFilter] = useState('')
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [hoverCol, setHoverCol] = useState<DeliveryStatus | null>(null)

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(t)
  }, [])

  const deliveryOrders = useMemo(
    () => orders.filter((o) => o.type === 'delivery' && o.status !== 'voided'),
    [orders],
  )

  const today = dayKey(now)
  const todaysCreated = useMemo(
    () => deliveryOrders.filter((o) => dayKey(o.createdAt) === today),
    [deliveryOrders, today],
  )
  /* The board shows every live delivery plus everything delivered today, so an
   * order opened before midnight never vanishes mid-run. */
  const todaysOrders = useMemo(() => {
    const active = deliveryOrders.filter((o) => (o.deliveryStatus ?? 'preparing') !== 'delivered')
    const doneToday = deliveryOrders.filter(
      (o) =>
        o.deliveryStatus === 'delivered' &&
        (dayKey(o.updatedAt) === today || dayKey(o.createdAt) === today),
    )
    return [...active, ...doneToday]
  }, [deliveryOrders, today])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return todaysOrders.filter((o) => {
      if (riderFilter && o.riderId !== riderFilter) return false
      if (!q) return true
      return [o.orderNo, o.customer?.name, o.customer?.phone, o.customer?.address]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    })
  }, [todaysOrders, query, riderFilter])

  const byStatus = useMemo(() => {
    const groups: Record<DeliveryStatus, Order[]> = { preparing: [], out: [], delivered: [] }
    for (const o of filtered) {
      const s = (o.deliveryStatus ?? 'preparing') as DeliveryStatus
      groups[s]?.push(o)
    }
    groups.preparing.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))
    groups.out.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))
    groups.delivered.sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt))
    return groups
  }, [filtered])

  const deliveredToday = todaysOrders.filter((o) => o.deliveryStatus === 'delivered')
  const avgMins = deliveredToday.length
    ? Math.round(
        deliveredToday.reduce((s, o) => s + minsBetween(o.createdAt, o.updatedAt), 0) /
          deliveredToday.length,
      )
    : 0
  const deliverySales = todaysCreated
    .filter((o) => o.status === 'paid')
    .reduce((s, o) => s + o.total, 0)
  const outCount = todaysOrders.filter((o) => o.deliveryStatus === 'out').length
  const preparingCount = todaysOrders.filter(
    (o) => (o.deliveryStatus ?? 'preparing') === 'preparing',
  ).length
  const codInField = todaysOrders
    .filter((o) => (o.deliveryStatus ?? 'preparing') !== 'delivered' && o.status !== 'paid')
    .reduce((s, o) => s + o.total, 0)

  const riderStats = useMemo(() => {
    return riders.map((r) => {
      const mine = deliveryOrders.filter((o) => o.riderId === r.id)
      const active = mine.filter((o) => (o.deliveryStatus ?? 'preparing') !== 'delivered')
      const done = mine.filter(
        (o) => o.deliveryStatus === 'delivered' && (dayKey(o.updatedAt) === today || dayKey(o.createdAt) === today),
      )
      const cod = active
        .filter((o) => o.status !== 'paid')
        .reduce((s, o) => s + o.total, 0)
      return { rider: r, active: active.length, done: done.length, cod, total: mine.length }
    })
  }, [riders, deliveryOrders, today])

  function move(orderId: string, status: DeliveryStatus) {
    setDeliveryStatus(orderId, status)
    setDraggingId(null)
    setHoverCol(null)
  }

  function settle(order: Order) {
    navigate(`/pos?order=${encodeURIComponent(order.id)}&pay=1`)
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5 px-3 pb-24 pt-4 sm:px-5 sm:pt-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-400">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              Live dispatch
            </span>
            <span className="hidden text-[11px] text-muted sm:inline">
              {formatTime(now)} · New Punjab Tikka Shop
            </span>
          </div>
          <h1 className="mt-2 flex flex-wrap items-baseline gap-x-3 text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
            Home Delivery
            <span className="text-base font-semibold text-orange-400/90">ہوم ڈیلیوری</span>
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Track every rider, prep ticket and COD rupee from kitchen to doorstep.
          </p>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/pos?type=delivery')}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 px-4 py-2.5 text-sm font-bold text-white shadow-[0_10px_30px_-12px_rgba(249,115,22,0.8)] transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" strokeWidth={2.6} />
          New delivery order
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        <StatCard
          label="Deliveries today"
          value={String(todaysCreated.length)}
          sub={`${deliveredToday.length} completed · ${outCount} on the road`}
          icon={PackageCheck}
          accent="from-orange-500 to-amber-500"
          delay={0}
        />
        <StatCard
          label="Avg delivery time"
          value={avgMins ? `${avgMins} min` : '—'}
          sub={avgMins ? (avgMins <= 35 ? 'On target — under 35 min' : 'Above 35 min target') : 'No deliveries yet'}
          icon={Timer}
          accent="from-amber-500 to-yellow-500"
          delay={0.05}
        />
        <StatCard
          label="Delivery sales"
          value={formatPKR(deliverySales)}
          sub={`${deliveredToday.filter((o) => o.status === 'paid').length} settled tickets`}
          icon={TrendingUp}
          accent="from-emerald-500 to-teal-500"
          delay={0.1}
        />
        <StatCard
          label="Out for delivery"
          value={String(outCount)}
          sub={codInField ? `${formatPKR(codInField)} COD in the field` : preparingCount ? `${preparingCount} still in the kitchen` : 'All riders back at base'}
          icon={Bike}
          accent="from-rose-500 to-orange-500"
          delay={0.15}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search order no, customer, phone…"
              className="w-full rounded-xl border border-line/70 bg-surface/70 py-2 pl-9 pr-8 text-sm text-fg placeholder:text-muted/70 outline-none transition focus:border-orange-400/50 focus:ring-2 focus:ring-orange-500/20"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted transition hover:text-fg"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="relative shrink-0">
            <Bike className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <select
              value={riderFilter}
              onChange={(e) => setRiderFilter(e.target.value)}
              className="cursor-pointer appearance-none rounded-xl border border-line/70 bg-surface/70 py-2 pl-8 pr-8 text-xs font-semibold text-fg outline-none transition focus:border-orange-400/50"
              aria-label="Filter by rider"
            >
              <option value="">All riders</option>
              {riders
                .filter((r) => r.active)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          </div>
        </div>
        <p className="text-[11px] text-muted">
          Showing <span className="font-bold text-fg">{filtered.length}</span> of{' '}
          {todaysOrders.length} live &amp; delivered orders
        </p>
      </div>

      {/* Kanban */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const Icon = col.icon
          const list = byStatus[col.status]
          const count = list.length
          const colValue = list.reduce((s, o) => s + o.total, 0)
          const isHover = hoverCol === col.status
          return (
            <section
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                setHoverCol(col.status)
              }}
              onDragLeave={() => setHoverCol((c) => (c === col.status ? null : c))}
              onDrop={(e) => {
                e.preventDefault()
                const id = e.dataTransfer.getData('text/plain') || draggingId
                if (id) move(id, col.status)
              }}
              className={`flex min-h-[280px] flex-col rounded-2xl border bg-surface/45 backdrop-blur-sm transition-colors ${
                isHover ? `${col.ring} bg-surface/70 ring-2 ring-orange-500/20` : 'border-line/60'
              }`}
            >
              <header className="flex items-center justify-between gap-2 border-b border-line/60 px-3.5 py-3">
                <div className="flex items-center gap-2">
                  <span className={`grid h-7 w-7 place-items-center rounded-lg bg-canvas/80 ${col.text}`}>
                    <Icon className="h-4 w-4" strokeWidth={2.2} />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold leading-none text-fg">{col.title}</h2>
                    <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">{col.short}</p>
                  </div>
                </div>
                <span className={`rounded-full bg-canvas/80 px-2 py-0.5 text-[11px] font-extrabold tabular ${col.text}`}>
                  {count}
                </span>
              </header>

              {count > 0 ? (
                <div className="flex items-center justify-between border-b border-line/40 px-3.5 py-1.5 text-[10px] text-muted">
                  <span className="uppercase tracking-[0.12em]">Column value</span>
                  <span className="font-bold tabular text-fg/80">{formatPKR(colValue)}</span>
                </div>
              ) : null}

              <div className="flex-1 space-y-2.5 p-2.5">
                <AnimatePresence mode="popLayout" initial={false}>
                  {list.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      riders={riders}
                      now={now}
                      onMove={(status) => move(order.id, status)}
                      onAssign={(riderId) => assignRider(order.id, riderId)}
                      onSettle={() => settle(order)}
                    />
                  ))}
                </AnimatePresence>

                {list.length === 0 ? (
                  <div className="flex min-h-[180px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line/60 px-4 py-8 text-center">
                    <Icon className="h-6 w-6 text-muted/60" />
                    <p className="text-xs font-semibold text-muted">No orders here</p>
                    <p className="text-[10px] text-muted/70">
                      {query || riderFilter ? 'Try clearing the filters.' : 'Drag a card here or use the buttons.'}
                    </p>
                  </div>
                ) : null}
              </div>

              {count > 0 ? (
                <div className="px-3.5 pb-3">
                  <div className="h-1 overflow-hidden rounded-full bg-canvas/80">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${col.bar}`}
                      style={{ width: `${Math.min(100, (count / Math.max(1, filtered.length)) * 100)}%` }}
                    />
                  </div>
                </div>
              ) : null}
            </section>
          )
        })}
      </div>

      {/* Riders */}
      <section className="rounded-2xl border border-line/60 bg-surface/50 p-3.5 backdrop-blur-xl sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-500/10 text-orange-400">
              <Users className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="text-sm font-bold leading-none text-fg">Riders on shift</h2>
              <p className="mt-1 text-[10px] uppercase tracking-wide text-muted">
                {riders.filter((r) => r.active).length} active · live COD ledger
              </p>
            </div>
          </div>
          <span className="hidden items-center gap-1 text-[11px] text-muted sm:flex">
            <CircleDollarSign className="h-3.5 w-3.5 text-emerald-400" />
            Cash to collect updates as deliveries settle
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {riderStats.map(({ rider, active, done, cod }, i) => {
            const paused = !rider.active
            return (
              <div
                key={rider.id}
                className={`relative overflow-hidden rounded-xl border p-3 transition ${
                  paused ? 'border-line/50 bg-canvas/30 opacity-70' : 'border-line/70 bg-surface/80 hover:border-orange-400/30'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br ${
                      RIDER_TINTS[i % RIDER_TINTS.length]
                    } text-[11px] font-extrabold text-white shadow-md`}
                  >
                    {initials(rider.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-fg">{rider.name}</p>
                    <a
                      href={`tel:${rider.phone.replace(/\s/g, '')}`}
                      className="inline-flex items-center gap-1 text-[10px] text-muted transition hover:text-orange-400"
                    >
                      <Phone className="h-2.5 w-2.5" />
                      {rider.phone}
                    </a>
                  </div>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${paused ? 'bg-slate-500' : 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'}`}
                    title={paused ? 'Off duty' : 'Online'}
                  />
                </div>

                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <div className="rounded-lg bg-canvas/60 px-1.5 py-1.5 text-center">
                    <p className="text-base font-extrabold tabular leading-none text-fg">{active}</p>
                    <p className="mt-1 text-[9px] uppercase tracking-wide text-muted">Active</p>
                  </div>
                  <div className="rounded-lg bg-canvas/60 px-1.5 py-1.5 text-center">
                    <p className="text-base font-extrabold tabular leading-none text-emerald-400">{done}</p>
                    <p className="mt-1 text-[9px] uppercase tracking-wide text-muted">Today</p>
                  </div>
                  <div className="rounded-lg bg-canvas/60 px-1.5 py-1.5 text-center">
                    <p className="truncate text-[13px] font-extrabold tabular leading-none text-orange-400">
                      {cod ? formatPKR(cod).replace('Rs ', '') : '—'}
                    </p>
                    <p className="mt-1 text-[9px] uppercase tracking-wide text-muted">COD</p>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between text-[10px] text-muted">
                  <span className="inline-flex items-center gap-1">
                    <Home className="h-3 w-3" />
                    {active ? `${active} drop${active > 1 ? 's' : ''} pending` : 'Awaiting next order'}
                  </span>
                  <span className="font-semibold text-fg/80">{cod ? formatPKR(cod) : 'Rs 0'}</span>
                </div>
              </div>
            )
          })}
        </div>

        {riders.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted">No riders configured. Add riders in Settings.</p>
        ) : null}
      </section>

      <p className="pb-2 text-center text-[11px] text-muted/80">
        Drag cards between columns or use the action buttons · احتیاط ہی اعتماد کی نشانی ہے
      </p>
    </div>
  )
}
