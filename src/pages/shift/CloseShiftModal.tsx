/**
 * End-of-shift cash count: note denominator, over/short and close → Z-report.
 */

import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Lock,
  Printer,
  RotateCcw,
  Scale,
} from 'lucide-react'
import type { Shift } from '../../lib/types'
import { formatPKR } from '../../lib/format'
import { useStore } from '../../lib/store'
import { Badge, Button, Modal, toast } from '../../components/ui'
import { DenominationCounter } from './DenominationCounter'
import {
  greedyCounts,
  notePieces,
  noteTotal,
  signedPKR,
  type NoteCounts,
} from './shiftUtils'

export interface CloseShiftModalProps {
  open: boolean
  onClose: () => void
  shift: Shift
  /** opening float + cash sales, computed on the page from live orders. */
  expectedCash: number
  onClosed: (closed: Shift) => void
}

export function CloseShiftModal({
  open,
  onClose,
  shift,
  expectedCash,
  onClosed,
}: CloseShiftModalProps) {
  const closeShift = useStore((s) => s.closeShift)
  const [counts, setCounts] = useState<NoteCounts>({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setCounts({})
    setBusy(false)
  }, [open])

  const counted = useMemo(() => noteTotal(counts), [counts])
  const variance = counted - expectedCash
  const pieces = notePieces(counts)

  const status =
    counted === 0
      ? { tone: 'gray' as const, label: 'Counting', Icon: Calculator }
      : Math.abs(variance) < 1
        ? { tone: 'green' as const, label: 'Balanced', Icon: CheckCircle2 }
        : variance > 0
          ? { tone: 'amber' as const, label: `Over by ${formatPKR(variance)}`, Icon: Scale }
          : { tone: 'red' as const, label: `Short by ${formatPKR(Math.abs(variance))}`, Icon: AlertTriangle }

  const confirm = () => {
    if (counted <= 0 || busy) return
    setBusy(true)
    try {
      const closed = closeShift(counted)
      const diff = typeof closed.expectedCash === 'number' ? counted - closed.expectedCash : variance
      toast(
        diff === 0
          ? 'Shift closed · drawer balanced'
          : `Shift closed · ${diff > 0 ? 'over' : 'short'} ${formatPKR(Math.abs(diff))}`,
        diff === 0 ? 'success' : 'warning',
      )
      onClose()
      onClosed(closed)
    } catch {
      toast('Could not close the shift — no open shift found', 'error')
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-rose-500" /> Close shift &amp; count drawer
        </span>
      }
      size="lg"
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10px] leading-relaxed text-muted">
            Closing locks this shift and opens the 80mm Z-report. This cannot be undone.
          </p>
          <div className="flex shrink-0 gap-2">
            <Button variant="ghost" onClick={onClose} disabled={busy}>
              Keep open
            </Button>
            <Button
              variant="danger"
              onClick={confirm}
              disabled={counted <= 0 || busy}
              loading={busy}
              icon={<Printer className="h-4 w-4" />}
            >
              Close &amp; print
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <div className="rounded-xl border border-line/70 bg-fg/[0.02] px-3 py-2 dark:bg-white/[0.025]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">Opening float</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-fg">{formatPKR(shift.openingCash)}</p>
          </div>
          <div className="rounded-xl border border-line/70 bg-fg/[0.02] px-3 py-2 dark:bg-white/[0.025]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">Cash sales</p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-fg">
              {formatPKR(expectedCash - shift.openingCash)}
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-orange-500/30 bg-orange-500/[0.07] px-3 py-2 sm:col-span-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-orange-600 dark:text-orange-300">
              Expected
            </p>
            <p className="mt-0.5 text-sm font-bold tabular-nums text-fg">{formatPKR(expectedCash)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Count the notes</p>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCounts(greedyCounts(expectedCash))}
              icon={<Calculator className="h-3.5 w-3.5" />}
            >
              Match expected
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setCounts({})}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Clear
            </Button>
          </div>
        </div>

        <DenominationCounter counts={counts} onChange={setCounts} />

        <motion.div
          layout
          className={`rounded-xl border px-3.5 py-3 ${
            counted === 0
              ? 'border-line/80 bg-fg/[0.02] dark:bg-white/[0.02]'
              : Math.abs(variance) < 1
                ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                : variance > 0
                  ? 'border-amber-500/30 bg-amber-500/[0.07]'
                  : 'border-rose-500/30 bg-rose-500/[0.06]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                Counted · {pieces} note{pieces === 1 ? '' : 's'}
              </p>
              <p className="mt-0.5 text-2xl font-bold tracking-tight tabular-nums text-fg">
                {formatPKR(counted)}
              </p>
            </div>
            <div className="text-right">
              <Badge tone={status.tone} dot>
                {status.label}
              </Badge>
              <p className="mt-1 text-[11px] text-muted">
                {counted === 0 ? (
                  'Add notes to begin'
                ) : (
                  <>
                    vs expected {formatPKR(expectedCash)} ·{' '}
                    <span
                      className={
                        Math.abs(variance) < 1
                          ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                          : variance > 0
                            ? 'font-semibold text-amber-600 dark:text-amber-400'
                            : 'font-semibold text-rose-600 dark:text-rose-400'
                      }
                    >
                      {signedPKR(variance)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
        </motion.div>

        {counted > 0 && Math.abs(variance) >= 500 && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/[0.05] p-2.5 text-[11px] leading-relaxed text-muted">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            That is a large difference. Recount the notes before closing, or close anyway and record
            it as {variance > 0 ? 'over' : 'short'}.
          </div>
        )}
      </div>
    </Modal>
  )
}
