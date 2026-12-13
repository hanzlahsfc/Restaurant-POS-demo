/**
 * Customer detail sheet (Agent 19) — loyalty summary + full order history.
 */

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Bike,
  Check,
  ChevronRight,
  Copy,
  Flame,
  MapPin,
  Phone,
  ShoppingBag,
  Sparkles,
  Store,
} from 'lucide-react'
import { formatDate, formatPKR, formatTime } from '../../lib/format'
import {
  TIER_META,
  displayPhone,
  initialsOf,
  relativeDay,
  type CustomerRecord,
  type OrderLite,
  type OrderStatusLite,
} from './customerData'
import { Badge, Button, Sheet, cn } from './ui'

const STATUS_TONE: Record<OrderStatusLite, 'green' | 'amber' | 'red'> = {
  paid: 'green',
  open: 'amber',
  voided: 'red',
}

const STATUS_LABEL: Record<OrderStatusLite, string> = {
  paid: 'Paid',
  open: 'Open',
  voided: 'Voided',
}

function TypeIcon({ type }: { type: OrderLite['type'] }) {
  if (type === 'delivery') return <Bike className="h-3.5 w-3.5" />
  if (type === 'takeaway') return <ShoppingBag className="h-3.5 w-3.5" />
  return <Store className="h-3.5 w-3.5" />
}

function itemsSummary(order: OrderLite): string {
  const lines = order.lines ?? []
  const parts = lines.slice(0, 2).map((line) => {
    const qty = Number(line.qty) || 0
    return qty > 1 ? `${line.name} ×${qty}` : line.name
  })
  if (lines.length > 2) parts.push(`+${lines.length - 2} more`)
  return parts.join(', ') || 'No items'
}

function HistoryRow({ order }: { order: OrderLite }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-line/60 bg-surface/50 px-3 py-2.5 transition hover:border-orange-500/25 hover:bg-surface/80">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line/70 bg-canvas/60 text-orange-600 dark:text-orange-400">
        <TypeIcon type={order.type} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium text-fg">{order.orderNo}</span>
          <span className="shrink-0 text-sm font-semibold tabular text-fg">
            {formatPKR(order.total)}
          </span>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <span className="truncate text-[11px] capitalize text-muted">
            {order.type} · {itemsSummary(order)}
          </span>
          <span className="shrink-0 text-[11px] text-muted">
            {formatDate(order.createdAt, 'short')}, {formatTime(order.createdAt)}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <Badge tone={STATUS_TONE[order.status]}>{STATUS_LABEL[order.status]}</Badge>
          {order.deliveryCharge ? (
            <span className="text-[10px] text-muted">
              incl. {formatPKR(order.deliveryCharge)} delivery
            </span>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default function CustomerSheet({
  customer,
  onClose,
}: {
  customer: CustomerRecord | null
  onClose: () => void
}) {
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<number>()

  useEffect(() => {
    setCopied(false)
  }, [customer?.id])

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current)
    },
    [],
  )

  const copyPhone = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(phone)
    } catch {
      // Clipboard may be unavailable on insecure origins — ignore silently.
    }
    setCopied(true)
    if (copyTimer.current) window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopied(false), 1600)
  }

  if (!customer) {
    return <Sheet open={false} onClose={onClose} title="Customer" children={null} />
  }

  const tier = TIER_META[customer.tier]
  const maxItemQty = Math.max(1, ...customer.topItems.map((item) => item.qty))

  return (
    <Sheet
      open
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          {customer.name}
          <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide', tier.chip)}>
            {tier.label}
          </span>
        </span>
      }
      subtitle={displayPhone(customer.phone)}
      footer={
        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            className="w-full"
            onClick={() =>
              navigate(`/pos?type=delivery&phone=${encodeURIComponent(customer.phone)}`)
            }
          >
            <ShoppingBag className="h-4 w-4" />
            New order for this customer
            <ArrowRight className="h-4 w-4" />
          </Button>
          <p className="text-center text-[11px] text-muted">
            Opens POS with delivery preselected &amp; customer attached
          </p>
        </div>
      }
    >
      <div className="space-y-5 p-5">
        {/* Identity banner */}
        <div className="relative overflow-hidden rounded-2xl border border-orange-500/20 bg-gradient-to-br from-orange-500/15 via-amber-500/5 to-transparent p-4">
          <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-orange-500/15 blur-2xl" />
          <div className="relative flex items-start gap-3">
            <div
              className={cn(
                'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-canvas/70 text-lg font-semibold text-orange-600 ring-2 dark:text-orange-300',
                tier.ring,
              )}
            >
              {initialsOf(customer.name)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Sparkles className={cn('h-3.5 w-3.5', tier.text)} />
                <span className={cn('text-xs font-semibold', tier.text)}>
                  {tier.label} member
                </span>
                <span className="text-[11px] text-muted">
                  · since {formatDate(customer.firstOrderAt, 'short')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyPhone(customer.phone)}
                className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-fg transition hover:text-orange-300"
                title="Copy phone number"
              >
                <Phone className="h-3.5 w-3.5 text-muted" />
                {displayPhone(customer.phone)}
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-muted/70" />
                )}
              </button>
              <div className="mt-1 flex items-start gap-1.5 text-xs text-muted">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="line-clamp-2">{customer.address || 'No delivery address on file'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { label: 'Orders', value: String(customer.orders), hint: `${customer.paidOrders} paid` },
            { label: 'Total spent', value: formatPKR(customer.totalSpent), hint: 'lifetime' },
            { label: 'Avg bill', value: formatPKR(Math.round(customer.avgBill)), hint: 'per order' },
            {
              label: 'Last order',
              value: relativeDay(customer.lastOrderAt),
              hint: formatTime(customer.lastOrderAt),
            },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-line/60 bg-surface/50 px-3 py-2.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-muted">
                {stat.label}
              </div>
              <div className="mt-0.5 truncate text-base font-semibold tabular text-fg">
                {stat.value}
              </div>
              <div className="text-[10px] text-muted">{stat.hint}</div>
            </div>
          ))}
        </div>

        {/* Favourite */}
        {customer.favouriteItem ? (
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3.5 py-3">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300/90">
              <Flame className="h-3.5 w-3.5" />
              Favourite item
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <span className="truncate text-sm font-medium text-fg">
                {customer.favouriteItem.name}
              </span>
              <span className="shrink-0 text-xs text-muted">
                {customer.favouriteItem.qty} ordered
              </span>
            </div>
          </div>
        ) : null}

        {/* Top items */}
        {customer.topItems.length > 1 ? (
          <div>
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Most ordered
            </h3>
            <div className="space-y-2">
              {customer.topItems.slice(0, 4).map((item, index) => (
                <div key={item.name} className="flex items-center gap-3">
                  <span className="w-4 text-[10px] tabular text-muted">{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-fg">{item.name}</span>
                      <span className="shrink-0 text-[10px] tabular text-muted">
                        {item.qty} × · {formatPKR(item.spend)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-fg/5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(item.qty / maxItemQty) * 100}%` }}
                        transition={{ duration: 0.5, delay: index * 0.05 }}
                        className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* History */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Order history
            </h3>
            <span className="text-[11px] text-muted">{customer.history.length} orders</span>
          </div>
          <div className="space-y-2">
            {customer.history.map((order) => (
              <HistoryRow key={order.id} order={order} />
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-line/60 bg-surface/40 px-3 py-2 text-[11px] text-muted">
          <span>
            {customer.openOrders > 0
              ? `${customer.openOrders} order${customer.openOrders > 1 ? 's' : ''} in progress`
              : 'All orders settled'}
          </span>
          <ChevronRight className="h-3.5 w-3.5" />
        </div>
      </div>
    </Sheet>
  )
}
