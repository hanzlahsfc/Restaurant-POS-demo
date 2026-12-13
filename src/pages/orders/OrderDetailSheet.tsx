import { useState } from 'react'
import {
  Ban,
  Bike,
  ChevronRight,
  ExternalLink,
  Flame,
  LockKeyhole,
  Printer,
  ReceiptText,
  Users,
  Wallet,
} from 'lucide-react'
import type { DemoData, Kot, Order, VoidEntry } from '../../lib/types'
import { Badge, Button, Sheet } from '../../components/ui'
import { cn } from '../../components/ui/cn'
import { formatDate, formatDateTime, formatTime, initials } from '../../lib/format'
import { KotTicket, PrintPreviewModal, Receipt80 } from '../../print'
import { PaymentBadges, StatusPill, TypeGlyph } from './OrderBits'
import { PAYMENT_LABELS, TYPE_LABELS, itemCount } from './orderUtils'

type Preview = { kind: 'receipt' } | { kind: 'kot'; kot: Kot } | null

export interface OrderDetailSheetProps {
  order: Order | null
  data: DemoData
  tableName: (id?: string) => string
  cashierName: (id: string) => string
  riderName: (id?: string) => string
  voidEntry?: VoidEntry
  onClose: () => void
  onVoid: (order: Order) => void
  onContinue: (order: Order) => void
}

function SectionTitle({
  icon,
  title,
  right,
}: {
  icon: React.ReactNode
  title: string
  right?: React.ReactNode
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-muted">
        {icon}
        {title}
      </h3>
      {right}
    </div>
  )
}

function MetaItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wider text-muted">{label}</p>
      <div className="mt-0.5 truncate text-xs font-medium text-fg/90">{value}</div>
    </div>
  )
}

export function OrderDetailSheet({
  order,
  data,
  tableName,
  cashierName,
  riderName,
  voidEntry,
  onClose,
  onVoid,
  onContinue,
}: OrderDetailSheetProps) {
  const [preview, setPreview] = useState<Preview>(null)

  const printData = {
    settings: data.settings,
    users: data.users,
    tables: data.tables,
    riders: data.riders,
  }

  const tax = order
    ? Math.max(
        0,
        Math.round(
          order.total - (order.subtotal - order.discount) - (order.deliveryCharge || 0),
        ),
      )
    : 0
  const voidedBy = voidEntry
    ? data.users.find((user) => user.id === voidEntry.approvedBy)?.name ?? 'Owner'
    : ''
  const isVoided = order?.status === 'voided'

  return (
    <>
      <Sheet
        open={!!order}
        onClose={onClose}
        side="right"
        title={
          order ? (
            <span className="flex items-center gap-2">
              <span className="font-mono text-[15px]">{order.orderNo}</span>
              <StatusPill status={order.status} />
            </span>
          ) : (
            'Bill'
          )
        }
        footer={
          order ? (
            <div className="flex flex-wrap items-center gap-2">
              {order.status === 'open' && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={<ExternalLink className="h-3.5 w-3.5" />}
                  onClick={() => onContinue(order)}
                >
                  Continue on POS
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                icon={<Printer className="h-3.5 w-3.5" />}
                onClick={() => setPreview({ kind: 'receipt' })}
              >
                Receipt
              </Button>
              {!isVoided ? (
                <Button
                  size="sm"
                  variant="danger"
                  className="ml-auto"
                  icon={<Ban className="h-3.5 w-3.5" />}
                  onClick={() => onVoid(order)}
                >
                  Void
                </Button>
              ) : (
                <span className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/[0.07] px-2.5 py-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-300">
                  <Ban className="h-3.5 w-3.5" aria-hidden />
                  Voided bill
                </span>
              )}
            </div>
          ) : undefined
        }
      >
        {order && (
          <div className="space-y-5">
            {/* Hero */}
            <div
              className={cn(
                'rounded-2xl border border-line/70 bg-gradient-to-br from-fg/[0.03] to-transparent p-3.5 dark:from-white/[0.04]',
                isVoided && 'border-rose-500/20',
              )}
            >
              <div className="flex items-start gap-3">
                <TypeGlyph type={order.type} className="h-10 w-10 rounded-2xl" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    {TYPE_LABELS[order.type]}
                    {order.type === 'dine-in' && tableName(order.tableId)
                      ? ` · Table ${tableName(order.tableId)}`
                      : ''}
                  </p>
                  <p
                    className={cn(
                      'mt-0.5 text-2xl font-semibold tabular-nums tracking-tight text-fg',
                      isVoided && 'text-rose-500/80 line-through decoration-rose-500/50',
                    )}
                  >
                    Rs {order.total.toLocaleString('en-PK')}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatDateTime(order.createdAt)} · {itemCount(order)} items
                  </p>
                </div>
              </div>
              {(order.customer || order.guests || order.type === 'delivery') && (
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line/60 pt-3">
                  {order.customer && (
                    <MetaItem
                      label="Customer"
                      value={
                        <>
                          {order.customer.name}
                          {order.customer.phone ? ` · ${order.customer.phone}` : ''}
                        </>
                      }
                    />
                  )}
                  {order.guests ? <MetaItem label="Guests" value={`${order.guests} persons`} /> : null}
                  {order.type === 'delivery' && (
                    <MetaItem
                      label="Rider"
                      value={order.riderId ? riderName(order.riderId) : 'Unassigned'}
                    />
                  )}
                  {order.type === 'delivery' && order.deliveryStatus && (
                    <MetaItem
                      label="Delivery"
                      value={
                        <Badge
                          tone={
                            order.deliveryStatus === 'delivered'
                              ? 'green'
                              : order.deliveryStatus === 'out'
                                ? 'blue'
                                : 'amber'
                          }
                        >
                          {order.deliveryStatus}
                        </Badge>
                      }
                    />
                  )}
                </div>
              )}
              {order.customer?.address && order.type === 'delivery' && (
                <p className="mt-2 text-[11px] leading-snug text-muted">{order.customer.address}</p>
              )}
            </div>

            {/* Immutability notice */}
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2">
              <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden />
              <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-200/90">
                <span className="font-semibold">Bills are final.</span> They can’t be edited or
                deleted. A correction must be an owner-approved void, which is logged with a reason.
              </p>
            </div>

            {/* Void banner */}
            {isVoided && (
              <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.07] px-3 py-2.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300">
                  <Ban className="h-3.5 w-3.5" aria-hidden />
                  Voided {voidEntry ? formatDateTime(voidEntry.createdAt) : ''}
                </p>
                {voidEntry && (
                  <p className="mt-1 text-[11px] leading-relaxed text-fg/70">
                    Reason: {voidEntry.reason}
                    <br />
                    Approved by {voidedBy}
                  </p>
                )}
              </div>
            )}

            {/* Lines */}
            <section>
              <SectionTitle
                icon={<ReceiptText className="h-3.5 w-3.5" aria-hidden />}
                title={`Items · ${itemCount(order)}`}
              />
              <ul className="divide-y divide-line/50 rounded-xl border border-line/70 bg-surface/40 dark:bg-white/[0.02]">
                {order.lines.map((line) => (
                  <li key={line.id} className="flex items-start gap-2.5 px-3 py-2.5">
                    <span className="mt-0.5 flex h-6 min-w-6 items-center justify-center rounded-md bg-orange-500/10 px-1 text-[11px] font-semibold tabular-nums text-orange-600 dark:text-orange-300">
                      {line.qty}×
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-[13px] font-medium text-fg">{line.name}</p>
                        <span className="shrink-0 text-[13px] font-semibold tabular-nums text-fg/90">
                          Rs {(line.price * line.qty).toLocaleString('en-PK')}
                        </span>
                      </div>
                      {(line.note || line.kotNo != null) && (
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
                          {line.note && <span className="italic">“{line.note}”</span>}
                          {line.kotNo != null && (
                            <span className="rounded bg-fg/[0.05] px-1 py-px font-mono dark:bg-white/[0.06]">
                              KOT {line.kotNo}
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
                {order.lines.length === 0 && (
                  <li className="px-3 py-4 text-center text-xs text-muted">No items on this bill.</li>
                )}
              </ul>
            </section>

            {/* Totals */}
            <section className="rounded-xl border border-line/70 bg-fg/[0.02] px-3 py-2.5 dark:bg-white/[0.025]">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-muted">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-fg/85">Rs {order.subtotal.toLocaleString('en-PK')}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Discount</span>
                    <span className="tabular-nums">− Rs {order.discount.toLocaleString('en-PK')}</span>
                  </div>
                )}
                {order.deliveryCharge > 0 && (
                  <div className="flex justify-between text-muted">
                    <span className="flex items-center gap-1">
                      <Bike className="h-3 w-3" aria-hidden /> Delivery
                    </span>
                    <span className="tabular-nums text-fg/85">
                      Rs {order.deliveryCharge.toLocaleString('en-PK')}
                    </span>
                  </div>
                )}
                {tax > 0 && (
                  <div className="flex justify-between text-muted">
                    <span>Tax</span>
                    <span className="tabular-nums text-fg/85">Rs {tax.toLocaleString('en-PK')}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-line/60 pt-2 text-sm font-semibold text-fg">
                  <span>Total</span>
                  <span className="tabular-nums">Rs {order.total.toLocaleString('en-PK')}</span>
                </div>
              </div>
            </section>

            {/* KOTs */}
            <section>
              <SectionTitle
                icon={<Flame className="h-3.5 w-3.5" aria-hidden />}
                title={`Kitchen tickets · ${order.kots.length}`}
              />
              {order.kots.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line/70 px-3 py-4 text-center text-xs text-muted">
                  No KOT was sent — items were settled directly.
                </p>
              ) : (
                <div className="space-y-2">
                  {order.kots.map((kot) => (
                    <div
                      key={kot.no}
                      className="rounded-xl border border-line/70 bg-surface/40 px-3 py-2.5 dark:bg-white/[0.02]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-fg">
                            KOT #{kot.no}
                          </span>
                          <Badge tone={kot.status === 'ready' ? 'green' : 'amber'}>
                            {kot.status}
                          </Badge>
                          <span className="text-[10px] text-muted">{formatTime(kot.createdAt)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreview({ kind: 'kot', kot })}
                          className="inline-flex items-center gap-1 rounded-lg border border-line/80 px-2 py-1 text-[10px] font-medium text-muted transition hover:border-orange-500/40 hover:text-orange-600 dark:hover:text-orange-300"
                        >
                          <Printer className="h-3 w-3" aria-hidden />
                          Reprint
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-fg/70">
                        {kot.lines.map((line) => `${line.qty}× ${line.name}`).join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Payments */}
            <section>
              <SectionTitle
                icon={<Wallet className="h-3.5 w-3.5" aria-hidden />}
                title={`Payments · ${order.payments.length}`}
              />
              {order.payments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line/70 px-3 py-3 text-center text-xs text-muted">
                  Not paid yet — bill is still open.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {order.payments.map((payment, index) => (
                    <li
                      key={`${payment.method}-${index}`}
                      className="flex items-center justify-between rounded-lg border border-line/60 px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-1.5 text-fg/80">
                        <Wallet className="h-3.5 w-3.5 text-muted" aria-hidden />
                        {PAYMENT_LABELS[payment.method] ?? payment.method}
                        {payment.change ? (
                          <span className="text-[10px] text-muted">
                            · change Rs {payment.change.toLocaleString('en-PK')}
                          </span>
                        ) : null}
                      </span>
                      <span className="font-semibold tabular-nums text-fg">
                        Rs {payment.amount.toLocaleString('en-PK')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Meta */}
            <section className="grid grid-cols-2 gap-3 border-t border-line/60 pt-3">
              <MetaItem label="Cashier" value={cashierName(order.cashierId)} />
              <MetaItem label="Order no" value={<span className="font-mono">{order.orderNo}</span>} />
              <MetaItem label="Opened" value={formatDateTime(order.createdAt)} />
              {order.paidAt && <MetaItem label="Paid" value={formatDateTime(order.paidAt)} />}
              <MetaItem label="Last update" value={formatDateTime(order.updatedAt)} />
              <MetaItem
                label="Guests"
                value={
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" aria-hidden />
                    {order.guests ?? 1}
                  </span>
                }
              />
            </section>

            <div className="flex items-center gap-1.5 rounded-lg bg-fg/[0.03] px-2.5 py-2 text-[10px] text-muted dark:bg-white/[0.03]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-500/15 text-[9px] font-semibold text-orange-600 dark:text-orange-300">
                {initials(cashierName(order.cashierId))}
              </span>
              Billed by {cashierName(order.cashierId)} on {formatDate(order.createdAt)}
              <ChevronRight className="ml-auto h-3 w-3" aria-hidden />
              {order.status}
            </div>
          </div>
        )}
      </Sheet>

      {order && preview && (
        <PrintPreviewModal
          open
          onClose={() => setPreview(null)}
          title={preview.kind === 'receipt' ? `Receipt · ${order.orderNo}` : `KOT reprint · ${order.orderNo}`}
          size="80mm"
          node={
            preview.kind === 'receipt' ? (
              <Receipt80 order={order} data={printData} />
            ) : (
              <KotTicket order={order} kot={preview.kot} data={printData} />
            )
          }
        />
      )}
    </>
  )
}
