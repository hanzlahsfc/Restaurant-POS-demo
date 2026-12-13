/**
 * No open shift → start-of-day card with opening float + note quick buttons.
 */

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRightLeft,
  Banknote,
  CheckCircle2,
  DoorOpen,
  Landmark,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react'
import type { Shift, User } from '../../lib/types'
import { formatPKR } from '../../lib/format'
import { useStore } from '../../lib/store'
import { Badge, Button, Card, toast } from '../../components/ui'
import { QUICK_NOTES, initials, shortShiftId, type NoteCounts } from './shiftUtils'

interface OtherShift {
  shift: Shift
  user?: User
}

export interface OpenShiftCardProps {
  user: User
  /** Someone else (e.g. Ali) still has a live shift open. */
  otherShift?: OtherShift | null
  onSwitchToCashier?: () => void
}

const NOTE_TONE: Record<number, string> = {
  500: 'border-emerald-500/25 bg-emerald-500/[0.07] text-emerald-700 hover:border-emerald-500/45 dark:text-emerald-300',
  1000: 'border-sky-500/25 bg-sky-500/[0.07] text-sky-700 hover:border-sky-500/45 dark:text-sky-300',
  5000: 'border-orange-500/25 bg-orange-500/[0.07] text-orange-700 hover:border-orange-500/45 dark:text-orange-300',
}

export function OpenShiftCard({ user, otherShift, onSwitchToCashier }: OpenShiftCardProps) {
  const openShift = useStore((s) => s.openShift)
  const [amount, setAmount] = useState(5000)
  const [counts, setCounts] = useState<NoteCounts>({})

  const breakdown = useMemo(() => {
    const rows = QUICK_NOTES.filter((note) => (counts[note] ?? 0) > 0).map(
      (note) => `${counts[note]} × ${note.toLocaleString('en-PK')}`,
    )
    return rows.join(' · ')
  }, [counts])

  const addNote = (note: number) => {
    setAmount((current) => current + note)
    setCounts((current) => ({ ...current, [note]: (current[note] ?? 0) + 1 }))
  }

  const clear = () => {
    setAmount(0)
    setCounts({})
  }

  const start = () => {
    if (amount <= 0) return
    const shift = openShift(amount)
    toast(`Shift ${shortShiftId(shift.id)} opened with ${formatPKR(amount)}`, 'success')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      <Card glow className="overflow-hidden p-0">
        <div className="relative grid lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative overflow-hidden p-5 sm:p-7">
            <div
              aria-hidden
              className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-orange-500/15 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-24 right-0 h-56 w-56 rounded-full bg-amber-500/10 blur-3xl"
            />

            <div className="relative">
              <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-orange-500/25 bg-orange-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-orange-600 dark:text-orange-300">
                <Sun className="h-3.5 w-3.5" /> No open shift
              </span>

              <h2 className="text-2xl font-semibold tracking-tight text-fg sm:text-[1.7rem]">
                Start your shift, {user.name.split(' ')[0]}.
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                Count the opening float, then open the drawer. Every cash sale from this point is
                tracked against shift <span className="font-medium text-fg">live</span>.
              </p>

              <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line/70 bg-surface/70 p-3 dark:bg-white/[0.03]">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-sm font-bold text-white shadow-[0_8px_22px_-10px_rgba(249,115,22,0.9)]">
                  {initials(user.name)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-fg">{user.name}</p>
                  <p className="text-xs capitalize text-muted">{user.role} · shift starts now</p>
                </div>
                <Badge tone="green" dot className="ml-auto shrink-0">
                  Ready
                </Badge>
              </div>

              {otherShift && (
                <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] p-3.5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300">
                      <ArrowRightLeft className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-fg">
                        {otherShift.user?.name ?? 'A cashier'} still has a shift open
                      </p>
                      <p className="text-xs text-muted">
                        {shortShiftId(otherShift.shift.id)} · started {new Date(otherShift.shift.openedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  {onSwitchToCashier && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="sm:ml-auto"
                      onClick={onSwitchToCashier}
                      icon={<ArrowRightLeft className="h-3.5 w-3.5" />}
                    >
                      Switch to cashier
                    </Button>
                  )}
                </div>
              )}

              <ul className="mt-6 grid gap-2.5 text-xs text-muted sm:grid-cols-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Cash sales are added to the expected drawer total.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Card and wallet settle separately from the drawer.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Count the notes again at handover for over / short.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  Drawer opens are logged with a reason.
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-line/70 bg-gradient-to-b from-fg/[0.02] to-transparent p-5 sm:p-7 lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Opening cash
              </p>
              <button
                type="button"
                onClick={clear}
                className="text-[11px] font-medium text-muted transition hover:text-rose-500"
              >
                Clear
              </button>
            </div>

            <div className="mt-2 flex items-baseline gap-2 border-b border-line/70 pb-3">
              <span className="text-lg font-semibold text-muted">Rs</span>
              <input
                inputMode="numeric"
                aria-label="Opening cash amount"
                value={amount === 0 ? '' : amount.toLocaleString('en-PK')}
                placeholder="0"
                onChange={(event) => {
                  const digits = event.target.value.replace(/[^\d]/g, '')
                  setAmount(digits ? Math.min(10_000_000, Number(digits)) : 0)
                  setCounts({})
                }}
                className="w-full bg-transparent text-4xl font-bold tracking-tight text-fg outline-none placeholder:text-muted/40 sm:text-[2.7rem]"
              />
            </div>

            <p className="mt-2 text-[11px] text-muted">
              {breakdown || 'Tap a note below to build the float'}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {QUICK_NOTES.map((note) => (
                <button
                  key={note}
                  type="button"
                  onClick={() => addNote(note)}
                  className={`group relative flex flex-col items-center justify-center rounded-xl border px-2 py-2.5 transition-all duration-150 active:scale-95 ${NOTE_TONE[note]}`}
                >
                  <Banknote className="mb-1 h-4 w-4 opacity-70 transition group-hover:opacity-100" />
                  <span className="text-sm font-bold tabular-nums">Rs {note.toLocaleString('en-PK')}</span>
                  <span className="text-[9px] font-semibold uppercase tracking-[0.1em] opacity-60">+ add note</span>
                  {(counts[note] ?? 0) > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white shadow">
                      {counts[note]}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <Button
              size="lg"
              fullWidth
              className="mt-4"
              disabled={amount <= 0}
              onClick={start}
              icon={<DoorOpen className="h-4 w-4" />}
            >
              Open shift with {formatPKR(amount)}
            </Button>

            <div className="mt-3 flex items-center justify-between text-[10px] text-muted">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3 text-emerald-500" /> Logged to audit trail
              </span>
              <span className="inline-flex items-center gap-1">
                <Landmark className="h-3 w-3" /> PKR cash drawer
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-2 border-t border-line/60 bg-fg/[0.015] px-4 py-2.5 text-[10px] uppercase tracking-[0.16em] text-muted dark:bg-white/[0.015]">
          <Sparkles className="h-3 w-3 text-orange-500" />
          New Punjab Tikka Shop · cash office
        </div>
      </Card>
    </motion.div>
  )
}
