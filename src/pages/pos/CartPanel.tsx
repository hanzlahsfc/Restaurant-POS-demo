/**
 * Right pane — the live ticket. Quantities, kitchen notes, discount, totals and
 * the three money actions. Used on desktop and inside the mobile bottom sheet.
 */

import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ChefHat,
  Lock,
  Minus,
  PauseCircle,
  Pencil,
  Plus,
  ReceiptText,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react'
import type { Order, OrderLine, OrderType } from '../../lib/types'
import { Badge, Button, Card } from '../../components/ui'
import { cn } from '../../components/ui/cn'
import { formatPKR } from '../../lib/format'
import { billTotals } from './posTypes'

interface CartPanelProps {
  order: Order | null
  context: string
  type: OrderType
  taxRate: number
  onQty: (line: OrderLine, qty: number) => void
  onNote: (line: OrderLine, note: string) => void
  onDiscount: (value: number) => void
  onSend: () => void
  onHold: () => void
  onPay: () => void
  onDrawer: () => void
  className?: string
}

function TypeBadge({ type }: { type: OrderType }) {
  if (type === 'dine-in') return <Badge tone="orange">Dine-in</Badge>
  if (type === 'takeaway') return <Badge tone="amber">Takeaway</Badge>
  return <Badge tone="blue">Delivery</Badge>
}

export function CartPanel({
  order,
  context,
  type,
  taxRate,
  onQty,
  onNote,
  onDiscount,
  onSend,
  onHold,
  onPay,
  onDrawer,
  className,
}: CartPanelProps) {
  const totals = billTotals(order, taxRate)
  const pending = order?.lines.filter((line) => line.kotNo == null).length ?? 0
  const [editingId, setEditingId] = useState<string | null>(null)
  const [noteDraft, setNoteDraft] = useState('')
  const [discountDraft, setDiscountDraft] = useState('')

  useEffect(() => {
    setDiscountDraft(order && order.discount > 0 ? String(order.discount) : '')
  }, [order?.id, order?.discount])

  useEffect(() => {
    setEditingId(null)
  }, [order?.id])

  const applyDiscount = (raw: string | number) => {
    const parsed = Number(raw)
    const next = Number.isFinite(parsed) ? Math.max(0, Math.min(totals.subtotal, parsed)) : 0
    setDiscountDraft(next > 0 ? String(next) : '')
    onDiscount(next)
  }

  const startNote = (line: OrderLine) => {
    setEditingId(line.id)
    setNoteDraft(line.note ?? '')
  }

  const saveNote = (line: OrderLine) => {
    onNote(line, noteDraft.trim())
    setEditingId(null)
  }

  return (
    <Card
      flush
      className={cn(
        'flex min-h-0 flex-col overflow-hidden border-line/80',
        'bg-surface/90 dark:bg-surface/70',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b border-line/70 px-4 pb-3 pt-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-fg">Current ticket</h2>
            <TypeBadge type={type} />
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted">
            {context || 'Select an order type'}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted">
            {order ? order.orderNo : 'Draft'}
          </p>
          <p className="text-[11px] font-medium text-fg/80">
            {totals.itemCount} item{totals.itemCount === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      <div className="scrollbar-thin min-h-[96px] flex-1 overflow-y-auto px-3 py-2.5">
        {!order || order.lines.length === 0 ? (
          <div className="flex h-full min-h-[132px] flex-col items-center justify-center gap-2 px-4 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500/10 text-orange-500">
              <ReceiptText className="h-5 w-5" aria-hidden />
            </span>
            <p className="text-sm font-medium text-fg">Ticket is empty</p>
            <p className="max-w-[220px] text-[11px] leading-relaxed text-muted">
              Tap dishes on the menu to build the bill. Notes and quantities stay editable until
              the KOT is sent.
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <AnimatePresence initial={false}>
              {order.lines.map((line) => {
                const sent = line.kotNo != null
                const editing = editingId === line.id
                return (
                  <motion.div
                    key={line.id}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18 }}
                    className={cn(
                      'overflow-hidden rounded-lg border px-2 py-1.5',
                      sent
                        ? 'border-emerald-500/20 bg-emerald-500/[0.035]'
                        : 'border-line/60 bg-fg/[0.018] dark:bg-white/[0.02]',
                    )}
                  >
                    <div className="flex items-start gap-2">
                      <div className="flex shrink-0 items-center gap-0.5 rounded-md border border-line/70 bg-surface/80 p-0.5 dark:bg-white/[0.04]">
                        <button
                          type="button"
                          aria-label={`Decrease ${line.name}`}
                          disabled={sent}
                          title={sent ? 'Sent to kitchen — cannot reduce' : undefined}
                          onClick={() => onQty(line, line.qty - 1)}
                          className="flex h-5 w-5 items-center justify-center rounded text-muted transition hover:bg-fg/[0.07] hover:text-fg disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-4 text-center text-[11px] font-bold tabular-nums text-fg">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase ${line.name}`}
                          onClick={() => onQty(line, line.qty + 1)}
                          className="flex h-5 w-5 items-center justify-center rounded text-muted transition hover:bg-fg/[0.07] hover:text-fg"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 truncate text-[12px] font-medium leading-snug text-fg">
                            {line.name}
                            {sent && (
                              <Lock
                                className="ml-1 inline h-2.5 w-2.5 text-emerald-500"
                                aria-hidden
                              />
                            )}
                          </p>
                          <span className="shrink-0 text-[12px] font-semibold tabular-nums text-fg">
                            {formatPKR(line.price * line.qty)}
                          </span>
                        </div>

                        <div className="mt-0.5 flex items-center gap-1.5">
                          {sent && (
                            <span className="rounded border border-amber-500/30 bg-amber-500/10 px-1 py-px text-[9px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-300">
                              KOT #{line.kotNo}
                            </span>
                          )}
                          {line.note ? (
                            <span className="truncate text-[10px] italic text-amber-600 dark:text-amber-300/90">
                              “{line.note}”
                            </span>
                          ) : null}
                          {!editing && (
                            <button
                              type="button"
                              onClick={() => startNote(line)}
                              className="ml-auto inline-flex items-center gap-0.5 text-[10px] font-medium text-muted transition hover:text-orange-500"
                            >
                              <Pencil className="h-2.5 w-2.5" />
                              {line.note ? 'Edit note' : 'Note'}
                            </button>
                          )}
                        </div>

                        {editing && (
                          <div className="mt-1.5 flex items-center gap-1">
                            <input
                              autoFocus
                              value={noteDraft}
                              onChange={(event) => setNoteDraft(event.target.value)}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') saveNote(line)
                                if (event.key === 'Escape') setEditingId(null)
                              }}
                              placeholder="e.g. less spicy, no raita"
                              className="h-7 min-w-0 flex-1 rounded-md border border-line/80 bg-surface px-2 text-[11px] text-fg placeholder:text-muted/60 focus:border-orange-500/60 focus:outline-none dark:bg-white/[0.04]"
                            />
                            <button
                              type="button"
                              onClick={() => saveNote(line)}
                              className="flex h-7 w-7 items-center justify-center rounded-md bg-orange-500 text-white"
                              aria-label="Save note"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="flex h-7 w-7 items-center justify-center rounded-md border border-line/70 text-muted hover:text-fg"
                              aria-label="Cancel note"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="border-t border-line/70 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="bill-discount"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            Bill discount
          </label>
          <div className="flex items-center gap-1">
            <span className="text-[11px] text-muted">Rs</span>
            <input
              id="bill-discount"
              inputMode="numeric"
              value={discountDraft}
              onChange={(event) => setDiscountDraft(event.target.value.replace(/[^0-9.]/g, ''))}
              onBlur={() => applyDiscount(discountDraft)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.currentTarget.blur()
                }
              }}
              placeholder="0"
              className="h-7 w-16 rounded-md border border-line/80 bg-surface/70 px-2 text-right text-[11px] font-semibold tabular-nums text-fg focus:border-orange-500/60 focus:outline-none dark:bg-white/[0.04]"
            />
          </div>
        </div>
        <div className="mt-1.5 flex items-center gap-1">
          {[5, 10].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => applyDiscount(Math.round((totals.subtotal * pct) / 100))}
              className="rounded-md border border-line/70 px-1.5 py-0.5 text-[10px] font-medium text-muted transition hover:border-orange-500/40 hover:text-orange-500"
            >
              {pct}%
            </button>
          ))}
          <button
            type="button"
            onClick={() => applyDiscount(0)}
            className="rounded-md border border-line/70 px-1.5 py-0.5 text-[10px] font-medium text-muted transition hover:border-rose-500/40 hover:text-rose-500"
          >
            Clear
          </button>
          <span className="ml-auto text-[10px] text-muted/70">Manager may apply</span>
        </div>

        <div className="mt-2.5 space-y-1 text-[11.5px]">
          <div className="flex justify-between gap-2 text-muted">
            <span>Subtotal</span>
            <span className="tabular-nums text-fg/90">{formatPKR(totals.subtotal)}</span>
          </div>
          {totals.discount > 0 && (
            <div className="flex justify-between gap-2 text-rose-500">
              <span>Discount</span>
              <span className="tabular-nums">−{formatPKR(totals.discount)}</span>
            </div>
          )}
          {totals.delivery > 0 && (
            <div className="flex justify-between gap-2 text-muted">
              <span>Delivery charge</span>
              <span className="tabular-nums text-fg/90">{formatPKR(totals.delivery)}</span>
            </div>
          )}
          {totals.tax > 0 && (
            <div className="flex justify-between gap-2 text-muted">
              <span>Tax ({taxRate}%)</span>
              <span className="tabular-nums text-fg/90">{formatPKR(totals.tax)}</span>
            </div>
          )}
          <div className="mt-1.5 flex items-end justify-between gap-2 border-t border-dashed border-line/80 pt-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              Total
            </span>
            <span className="text-xl font-bold leading-none tabular-nums text-fg">
              {formatPKR(totals.total)}
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-1.5 border-t border-line/70 bg-fg/[0.012] px-3.5 py-3 dark:bg-white/[0.015]">
        <Button
          fullWidth
          size="md"
          icon={<ChefHat className="h-4 w-4" />}
          onClick={onSend}
          disabled={!order || totals.itemCount === 0}
          className="justify-between"
        >
          <span className="flex-1 text-left">Send to Kitchen (KOT)</span>
          {pending > 0 ? (
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">
              {pending} new
            </span>
          ) : (
            <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-medium">
              all sent
            </span>
          )}
        </Button>
        <div className="grid grid-cols-[1fr_1.35fr] gap-1.5">
          <Button
            variant="outline"
            size="md"
            icon={<PauseCircle className="h-4 w-4" />}
            onClick={onHold}
            disabled={!order || totals.itemCount === 0}
          >
            Hold
          </Button>
          <Button
            size="md"
            onClick={onPay}
            disabled={!order || totals.itemCount === 0}
            className="bg-gradient-to-b from-emerald-500 to-emerald-600 shadow-[0_10px_26px_-12px_rgba(16,185,129,0.85)] hover:from-emerald-400 hover:to-emerald-500"
            icon={<Wallet className="h-4 w-4" />}
          >
            Pay {formatPKR(totals.total)}
          </Button>
        </div>
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <button
            type="button"
            onClick={onDrawer}
            className="inline-flex items-center gap-1 text-[10px] font-medium text-muted transition hover:text-orange-500"
          >
            <Wallet className="h-3 w-3" />
            Open drawer
          </button>
          <span className="text-[9.5px] uppercase tracking-wider text-muted/60">
            <kbd className="font-sans">F4</kbd> pay
          </span>
        </div>
      </div>

      <p className="flex items-start gap-1.5 border-t border-amber-500/20 bg-amber-500/[0.06] px-3.5 py-2 text-[9.5px] leading-relaxed text-amber-700 dark:text-amber-300/90">
        <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
        Bills cannot be edited or deleted after payment. Voids need owner PIN.
      </p>
    </Card>
  )
}
