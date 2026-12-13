import { Bike, CreditCard, ShoppingBag, Smartphone, UtensilsCrossed, Wallet } from 'lucide-react'
import type { Order, OrderType, Payment, PaymentMethod } from '../../lib/types'
import { Badge } from '../../components/ui'
import { cn } from '../../components/ui/cn'
import { PAYMENT_LABELS, STATUS_LABELS, TYPE_LABELS, initials } from './orderUtils'

export function StatusPill({ status, className }: { status: Order['status']; className?: string }) {
  const tone = status === 'paid' ? 'green' : status === 'open' ? 'amber' : 'red'
  return (
    <Badge tone={tone} dot className={className}>
      {STATUS_LABELS[status]}
    </Badge>
  )
}

const TYPE_STYLES: Record<OrderType, { icon: typeof UtensilsCrossed; tone: string }> = {
  'dine-in': {
    icon: UtensilsCrossed,
    tone: 'bg-orange-500/10 text-orange-500 ring-orange-500/20 dark:text-orange-400',
  },
  takeaway: {
    icon: ShoppingBag,
    tone: 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400',
  },
  delivery: {
    icon: Bike,
    tone: 'bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400',
  },
}

export function TypeGlyph({ type, className }: { type: OrderType; className?: string }) {
  const meta = TYPE_STYLES[type]
  const Icon = meta.icon
  return (
    <span
      className={cn(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ring-1',
        meta.tone,
        className,
      )}
      title={TYPE_LABELS[type]}
    >
      <Icon className="h-4 w-4" aria-hidden />
    </span>
  )
}

export function TypeLabel({ type }: { type: OrderType }) {
  return <span className="text-xs font-medium text-fg">{TYPE_LABELS[type]}</span>
}

export function CashierChip({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-500/25 to-amber-500/10 text-[10px] font-semibold text-orange-600 ring-1 ring-orange-500/20 dark:text-orange-300">
        {initials(name)}
      </span>
      <span className="truncate text-xs text-fg/80">{name}</span>
    </span>
  )
}

const PAYMENT_ICONS: Record<PaymentMethod, typeof Wallet> = {
  cash: Wallet,
  card: CreditCard,
  easypaisa: Smartphone,
  jazzcash: Smartphone,
}

export function PaymentBadges({
  payments,
  max = 2,
  className,
}: {
  payments: Payment[]
  max?: number
  className?: string
}) {
  if (!payments.length) {
    return <span className="text-xs text-muted">Unpaid</span>
  }
  const unique: PaymentMethod[] = []
  for (const p of payments) {
    if (!unique.includes(p.method)) unique.push(p.method)
  }
  const shown = unique.slice(0, max)
  return (
    <span className={cn('inline-flex flex-wrap items-center gap-1', className)}>
      {shown.map((method) => {
        const Icon = PAYMENT_ICONS[method]
        return (
          <span
            key={method}
            className="inline-flex items-center gap-1 rounded-md border border-line/70 bg-fg/[0.03] px-1.5 py-0.5 text-[10px] font-medium text-fg/70 dark:bg-white/[0.04]"
          >
            <Icon className="h-3 w-3" aria-hidden />
            {PAYMENT_LABELS[method]}
          </span>
        )
      })}
      {unique.length > max && (
        <span className="text-[10px] font-medium text-muted">+{unique.length - max}</span>
      )}
    </span>
  )
}
