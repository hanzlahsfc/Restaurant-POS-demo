import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, KeyRound, ShieldCheck } from 'lucide-react'
import type { Order } from '../../lib/types'
import { Button, Input, Modal, toast } from '../../components/ui'
import { cn } from '../../components/ui/cn'
import { formatPKR } from '../../lib/format'
import { useStore } from '../../lib/store'

const REASONS = [
  'Wrong order entered',
  'Customer cancelled',
  'Duplicate bill',
  'Payment failed',
  'Item returned',
  'Other reason',
]

export interface VoidDialogProps {
  order: Order | null
  onClose: () => void
}

/**
 * Owner-approved void. The PIN is validated by the store (voidOrder), never
 * here — a wrong PIN leaves the bill untouched and shows an inline error.
 */
export function VoidDialog({ order, onClose }: VoidDialogProps) {
  const voidOrder = useStore((state) => state.voidOrder)
  const currentUser = useStore((state) => state.currentUser())

  const [pin, setPin] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const pinRef = useRef<HTMLInputElement>(null)

  // Fresh form every time a different bill is targeted.
  useEffect(() => {
    setPin('')
    setReason('')
    setError('')
    setBusy(false)
  }, [order?.id])

  const submit = () => {
    if (!order) return
    const cleanReason = reason.trim()
    if (!cleanReason) {
      setError('Please choose or type a reason for the void.')
      return
    }
    if (!/^\d{4}$/.test(pin.trim())) {
      setError('Enter the 4-digit owner PIN to approve this void.')
      pinRef.current?.focus()
      return
    }
    setBusy(true)
    const ok = voidOrder(order.id, pin.trim(), cleanReason)
    setBusy(false)
    if (!ok) {
      setError('Incorrect owner PIN. The bill was not voided.')
      setPin('')
      pinRef.current?.focus()
      return
    }
    toast(`${order.orderNo} voided · stock restored`, 'success')
    onClose()
  }

  return (
    <Modal open={!!order} onClose={onClose} title="Void bill" size="sm">
      {order && (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <div className="flex items-start gap-3 rounded-xl border border-rose-500/25 bg-rose-500/[0.07] p-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-500 ring-1 ring-rose-500/25">
              <AlertTriangle className="h-4.5 w-4.5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-fg">
                Void <span className="font-mono">{order.orderNo}</span> —{' '}
                <span className="tabular-nums">{formatPKR(order.total)}</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                The bill will be marked voided, stock returned and the action logged. This cannot
                be undone.
              </p>
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Reason <span className="text-rose-500">*</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {REASONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setReason(option)
                    setError('')
                  }}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-[11px] font-medium transition',
                    reason === option
                      ? 'border-orange-500/40 bg-orange-500/10 text-orange-600 dark:text-orange-300'
                      : 'border-line/80 bg-surface/50 text-muted hover:border-orange-500/30 hover:text-fg',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            <textarea
              value={reason}
              onChange={(event) => {
                setReason(event.target.value)
                setError('')
              }}
              rows={2}
              maxLength={160}
              placeholder="Add a short note for the audit log…"
              className="mt-2 min-h-[64px] w-full rounded-xl border border-line/80 bg-surface/60 px-3 py-2 text-sm text-fg shadow-inner shadow-black/[0.02] outline-none transition-colors placeholder:text-muted/70 hover:border-line focus:border-orange-500/60 focus:ring-2 focus:ring-orange-500/20 dark:bg-white/[0.035]"
            />
          </div>

          <div>
            <Input
              ref={pinRef}
              label="Owner PIN"
              icon={<KeyRound className="h-4 w-4" />}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={pin}
              onChange={(event) => {
                setPin(event.target.value.replace(/\D/g, '').slice(0, 4))
                setError('')
              }}
              placeholder="••••"
              className="font-mono text-lg tracking-[0.5em]"
              aria-invalid={!!error}
            />
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" aria-hidden />
              Requested by {currentUser.name} · needs owner approval
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-300"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="sm" loading={busy}>
              Void bill
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}
