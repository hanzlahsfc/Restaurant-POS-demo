/**
 * Payment sheet — cash/card/EasyPaisa/JazzCash, quick tender, change and a
 * proper split bill (equal shares or mixed-method rows by amount).
 */

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Banknote,
  CreditCard,
  Equal,
  Plus,
  ShieldAlert,
  Smartphone,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react'
import type { Order, Payment, PaymentMethod } from '../../lib/types'
import { Badge, Button, Input, Modal, toast } from '../../components/ui'
import { cn } from '../../components/ui/cn'
import { formatPKR, uid } from '../../lib/format'
import {
  changeFor,
  METHOD_META,
  PAYMENT_METHODS,
  PaymentRow,
  round,
  splitEqually,
  toPayments,
} from './posTypes'

interface PayModalProps {
  open: boolean
  order: Order | null
  onClose: () => void
  onSettle: (payments: Payment[], hasCash: boolean) => void
}

function MethodIcon({ method, className }: { method: PaymentMethod; className?: string }) {
  if (method === 'cash') return <Banknote className={className} aria-hidden />
  if (method === 'card') return <CreditCard className={className} aria-hidden />
  if (method === 'easypaisa') return <Smartphone className={className} aria-hidden />
  return <Wallet className={className} aria-hidden />
}

export function PayModal({ open, order, onClose, onSettle }: PayModalProps) {
  const total = order?.total ?? 0
  const [rows, setRows] = useState<PaymentRow[]>([
    { id: 'p1', method: 'cash', amount: total, tendered: total },
  ])
  const [people, setPeople] = useState(2)
  const [showSplit, setShowSplit] = useState(false)

  useEffect(() => {
    if (!open) return
    setRows([{ id: uid('pay'), method: 'cash', amount: round(total), tendered: round(total) }])
    setPeople(2)
    setShowSplit(false)
  }, [open, order?.id, total])

  const allocated = useMemo(() => round(rows.reduce((sum, row) => sum + row.amount, 0)), [rows])
  const remaining = round(total - allocated)
  const balanced = Math.abs(remaining) < 0.01 && total > 0
  const changeTotal = round(rows.reduce((sum, row) => sum + changeFor(row), 0))
  const tenderedTotal = round(
    rows.reduce((sum, row) => sum + (row.method === 'cash' ? row.tendered ?? row.amount : row.amount), 0),
  )

  const patchRow = (id: string, patch: Partial<PaymentRow>) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== id) return row
        const next = { ...row, ...patch }
        if (patch.method && patch.method !== 'cash') next.tendered = undefined
        if (patch.method === 'cash' && next.tendered == null) next.tendered = next.amount
        if (patch.amount != null && next.method === 'cash') {
          next.tendered = patch.amount
        }
        return next
      }),
    )
  }

  const addRow = (amount?: number) => {
    const value = amount ?? Math.max(0, remaining)
    setRows((current) => [
      ...current,
      { id: uid('pay'), method: 'cash', amount: round(value), tendered: round(value) },
    ])
  }

  const removeRow = (id: string) => {
    setRows((current) => (current.length <= 1 ? current : current.filter((row) => row.id !== id)))
  }

  const applyEqual = (n = people) => {
    const count = Math.max(2, Math.min(12, Math.floor(n)))
    const shares = splitEqually(total, count)
    setPeople(count)
    setRows(
      shares.map((amount) => ({
        id: uid('pay'),
        method: 'cash' as PaymentMethod,
        amount,
        tendered: amount,
      })),
    )
  }

  const settle = () => {
    if (!balanced) {
      toast(
        remaining > 0
          ? `Still ${formatPKR(remaining)} left to allocate`
          : `Allocated ${formatPKR(Math.abs(remaining))} more than the bill`,
        'error',
      )
      return
    }
    const payments = toPayments(rows)
    if (payments.length === 0) {
      toast('Add at least one payment', 'error')
      return
    }
    onSettle(payments, payments.some((payment) => payment.method === 'cash'))
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-500">
              <Wallet className="h-4 w-4" />
            </span>
            Take payment
          </span>
          {order && <Badge tone="orange">{order.orderNo}</Badge>}
        </span>
      }
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted">
                Bill total
              </p>
              <p className="text-lg font-bold leading-tight tabular-nums text-fg">
                {formatPKR(total)}
              </p>
            </div>
            <div className="h-8 w-px bg-line/80" aria-hidden />
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted">
                {remaining > 0.01 ? 'Remaining' : remaining < -0.01 ? 'Over' : 'Balanced'}
              </p>
              <p
                className={cn(
                  'text-sm font-bold leading-tight tabular-nums',
                  balanced
                    ? 'text-emerald-500'
                    : remaining > 0
                      ? 'text-amber-500'
                      : 'text-rose-500',
                )}
              >
                {formatPKR(Math.abs(remaining))}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="md" onClick={onClose} className="hidden sm:inline-flex">
              Cancel
            </Button>
            <Button
              size="md"
              onClick={settle}
              disabled={!balanced}
              className={cn(
                'flex-1 sm:flex-none',
                balanced &&
                  'bg-gradient-to-b from-emerald-500 to-emerald-600 shadow-[0_10px_28px_-12px_rgba(16,185,129,0.9)] hover:from-emerald-400 hover:to-emerald-500',
              )}
              icon={<Banknote className="h-4 w-4" />}
            >
              {balanced ? `Settle ${formatPKR(total)}` : `Remaining ${formatPKR(Math.max(0, remaining))}`}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="overflow-hidden rounded-2xl border border-line/70 bg-gradient-to-br from-orange-500/[0.08] via-surface/60 to-emerald-500/[0.06] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                Amount due
              </p>
              <p className="mt-0.5 text-3xl font-bold leading-none tracking-tight tabular-nums text-fg">
                {formatPKR(total)}
              </p>
              <p className="mt-1 text-[11px] text-muted">
                {order?.lines.reduce((sum, line) => sum + line.qty, 0) ?? 0} items ·{' '}
                {order?.type === 'delivery'
                  ? 'Home delivery'
                  : order?.type === 'takeaway'
                    ? 'Takeaway'
                    : 'Dine-in'}
                {order?.type === 'delivery' && order.deliveryCharge > 0
                  ? ` · ${formatPKR(order.deliveryCharge)} delivery`
                  : ''}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Badge tone={balanced ? 'green' : 'amber'} dot>
                {balanced ? 'Balanced' : `${formatPKR(Math.max(0, remaining))} remaining`}
              </Badge>
              {changeTotal > 0 && (
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
                  Change {formatPKR(changeTotal)}
                </span>
              )}
            </div>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-fg/[0.08]">
            <motion.div
              className={cn(
                'h-full rounded-full',
                balanced
                  ? 'bg-emerald-500'
                  : remaining < 0
                    ? 'bg-rose-500'
                    : 'bg-gradient-to-r from-orange-500 to-amber-400',
              )}
              animate={{ width: `${Math.min(100, total > 0 ? (allocated / total) * 100 : 0)}%` }}
              transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            />
          </div>
        </div>

        {/* split tools */}
        <div className="rounded-xl border border-line/70 bg-surface/45 p-2.5 dark:bg-white/[0.025]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSplit((value) => !value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition',
                showSplit
                  ? 'border-orange-500/50 bg-orange-500/10 text-orange-600 dark:text-orange-300'
                  : 'border-line/80 text-muted hover:text-fg',
              )}
            >
              <Equal className="h-3.5 w-3.5" />
              Split bill
            </button>
            <span className="text-[10px] text-muted/80">
              Equal shares or mixed methods by amount
            </span>
            <div className="ml-auto flex items-center gap-1">
              {remaining > 0.01 && (
                <button
                  type="button"
                  onClick={() => addRow(remaining)}
                  className="rounded-lg border border-dashed border-line px-2 py-1 text-[10px] font-medium text-muted transition hover:border-emerald-500/40 hover:text-emerald-500"
                >
                  + Fill {formatPKR(remaining)}
                </button>
              )}
              <button
                type="button"
                onClick={() => addRow()}
                className="inline-flex items-center gap-1 rounded-lg border border-line/80 px-2 py-1 text-[10px] font-medium text-muted transition hover:border-orange-500/40 hover:text-orange-500"
              >
                <Plus className="h-3 w-3" /> Add payment
              </button>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {showSplit && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-line/60 pt-2.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
                    <Users className="h-3.5 w-3.5" /> Split equally
                  </span>
                  <div className="flex items-center gap-1 rounded-lg border border-line/80 p-0.5">
                    <button
                      type="button"
                      aria-label="Fewer people"
                      onClick={() => setPeople((n) => Math.max(2, n - 1))}
                      className="h-6 w-6 rounded text-sm text-muted hover:bg-fg/[0.06] hover:text-fg"
                    >
                      −
                    </button>
                    <span className="min-w-5 text-center text-xs font-bold tabular-nums text-fg">
                      {people}
                    </span>
                    <button
                      type="button"
                      aria-label="More people"
                      onClick={() => setPeople((n) => Math.min(12, n + 1))}
                      className="h-6 w-6 rounded text-sm text-muted hover:bg-fg/[0.06] hover:text-fg"
                    >
                      +
                    </button>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => applyEqual(people)}>
                    Apply split
                  </Button>
                  <div className="flex items-center gap-1">
                    {[2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => applyEqual(n)}
                        className="rounded-md border border-line/70 px-1.5 py-0.5 text-[10px] font-medium text-muted transition hover:border-orange-500/40 hover:text-orange-500"
                      >
                        {n} people
                      </button>
                    ))}
                  </div>
                  <span className="ml-auto text-[10px] tabular-nums text-muted">
                    {people > 0 ? `${formatPKR(round(total / people))} each` : ''}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              Payments · {rows.length}
            </p>
            {rows.length > 1 && (
              <span className="text-[10px] tabular-nums text-muted">
                Tendered {formatPKR(tenderedTotal)}
              </span>
            )}
          </div>

          <AnimatePresence initial={false}>
            {rows.map((row, index) => {
              const meta = METHOD_META[row.method]
              const change = changeFor(row)
              const short =
                row.method === 'cash' && typeof row.tendered === 'number'
                  ? Math.max(0, round(row.amount - row.tendered))
                  : 0
              return (
                <motion.div
                  key={row.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-xl border border-line/70 bg-surface/60 p-2.5 dark:bg-white/[0.03]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      <span className="flex h-5 w-5 items-center justify-center rounded-md bg-fg/[0.06] text-[10px] font-bold text-fg">
                        {index + 1}
                      </span>
                      Payment
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-muted">Rs</span>
                        <input
                          inputMode="decimal"
                          value={row.amount || ''}
                          onChange={(event) =>
                            patchRow(row.id, {
                              amount: Math.max(0, Number(event.target.value.replace(/[^0-9.]/g, '')) || 0),
                            })
                          }
                          placeholder="0"
                          className="h-7 w-20 rounded-md border border-line/80 bg-surface px-2 text-right text-[12px] font-semibold tabular-nums text-fg focus:border-orange-500/60 focus:outline-none dark:bg-white/[0.04]"
                          aria-label={`Payment ${index + 1} amount`}
                        />
                      </div>
                      {rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeRow(row.id)}
                          aria-label={`Remove payment ${index + 1}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition hover:bg-rose-500/10 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-4 gap-1">
                    {PAYMENT_METHODS.map((method) => {
                      const methodMeta = METHOD_META[method]
                      const active = row.method === method
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => patchRow(row.id, { method })}
                          className={cn(
                            'flex flex-col items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-[10px] font-medium transition',
                            active
                              ? cn(methodMeta.ring, methodMeta.tone)
                              : cn('border-line/70 text-muted', methodMeta.soft, 'hover:text-fg'),
                          )}
                        >
                          <MethodIcon method={method} className="h-3.5 w-3.5" />
                          {methodMeta.label}
                        </button>
                      )
                    })}
                  </div>

                  {row.method === 'cash' && (
                    <div className="mt-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] p-2">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="mr-1 text-[10px] font-medium text-muted">Tendered</span>
                        <button
                          type="button"
                          onClick={() => patchRow(row.id, { tendered: row.amount })}
                          className="rounded-md border border-line/70 bg-surface/70 px-1.5 py-0.5 text-[10px] font-semibold text-muted transition hover:border-emerald-500/40 hover:text-emerald-500"
                        >
                          Exact
                        </button>
                        {[500, 1000, 2000, 5000].map((note) => (
                          <button
                            key={note}
                            type="button"
                            onClick={() => patchRow(row.id, { tendered: note })}
                            disabled={note < row.amount}
                            className={cn(
                              'rounded-md border px-1.5 py-0.5 text-[10px] font-medium tabular-nums transition',
                              row.tendered === note
                                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                : 'border-line/70 text-muted hover:border-emerald-500/40 hover:text-emerald-500',
                              note < row.amount && 'cursor-not-allowed opacity-35',
                            )}
                          >
                            {note.toLocaleString('en-PK')}
                          </button>
                        ))}
                        <div className="ml-auto flex items-center gap-1.5">
                          {change > 0 ? (
                            <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                              Change {formatPKR(change)}
                            </span>
                          ) : short > 0 ? (
                            <span className="rounded-md bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-500">
                              Short {formatPKR(short)}
                            </span>
                          ) : (
                            <span className="text-[10px] text-muted/70">Enter received cash</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )
            })}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => addRow()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-line/80 py-2 text-[11px] font-medium text-muted transition hover:border-orange-500/40 hover:bg-orange-500/[0.03] hover:text-orange-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Add another payment
          </button>
        </div>

        <div className="flex items-start gap-1.5 rounded-lg border border-amber-500/20 bg-amber-500/[0.05] px-2.5 py-2 text-[10px] leading-relaxed text-amber-700 dark:text-amber-300/90">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Bills cannot be edited or deleted after payment. Voids need owner PIN.
            {changeTotal > 0 ? ` Return ${formatPKR(changeTotal)} change after settling.` : ''}
          </span>
        </div>
      </div>
    </Modal>
  )
}
