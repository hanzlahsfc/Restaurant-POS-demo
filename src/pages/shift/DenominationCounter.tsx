/**
 * Cash denomination counter — 5000 / 1000 / 500 / 100 / 50 / 20 / 10.
 * Used by the close-shift flow on the shift page (Agent 14).
 */

import { Minus, Plus } from 'lucide-react'
import { formatPKR } from '../../lib/format'
import { CASH_DENOMS, notePieces, noteTotal, type NoteCounts } from './shiftUtils'

const NOTE_STYLE: Record<number, string> = {
  5000: 'border-orange-500/30 bg-gradient-to-br from-orange-500/20 to-amber-500/10 text-orange-700 dark:text-orange-300',
  1000: 'border-sky-500/30 bg-gradient-to-br from-sky-500/20 to-blue-500/10 text-sky-700 dark:text-sky-300',
  500: 'border-emerald-500/30 bg-gradient-to-br from-emerald-500/20 to-teal-500/10 text-emerald-700 dark:text-emerald-300',
  100: 'border-rose-500/30 bg-gradient-to-br from-rose-500/20 to-pink-500/10 text-rose-700 dark:text-rose-300',
  50: 'border-violet-500/30 bg-gradient-to-br from-violet-500/20 to-purple-500/10 text-violet-700 dark:text-violet-300',
  20: 'border-amber-500/30 bg-gradient-to-br from-amber-500/20 to-yellow-500/10 text-amber-700 dark:text-amber-300',
  10: 'border-lime-500/30 bg-gradient-to-br from-lime-500/20 to-green-500/10 text-lime-700 dark:text-lime-300',
}

export interface DenominationCounterProps {
  counts: NoteCounts
  onChange: (counts: NoteCounts) => void
  denoms?: readonly number[]
  /** Hide the per-row subtotal on very narrow screens. */
  compact?: boolean
}

function NoteChip({ note, onAdd }: { note: number; onAdd: () => void }) {
  return (
    <button
      type="button"
      onClick={onAdd}
      title={`Add one Rs ${note.toLocaleString('en-PK')} note`}
      className={`group flex h-11 w-[4.6rem] shrink-0 flex-col items-center justify-center rounded-lg border px-1 text-center transition active:scale-95 ${NOTE_STYLE[note] ?? 'border-line bg-fg/[0.04] text-muted'}`}
    >
      <span className="text-[9px] font-semibold uppercase tracking-[0.12em] opacity-70">Rs</span>
      <span className="text-sm font-bold leading-none tabular-nums">{note.toLocaleString('en-PK')}</span>
    </button>
  )
}

export function DenominationCounter({
  counts,
  onChange,
  denoms = CASH_DENOMS,
  compact = false,
}: DenominationCounterProps) {
  const set = (note: number, raw: number) => {
    const next = Math.max(0, Math.min(999, Math.floor(Number.isFinite(raw) ? raw : 0)))
    onChange({ ...counts, [note]: next })
  }

  const bump = (note: number, delta: number) => set(note, (counts[note] ?? 0) + delta)

  return (
    <div className={compact ? 'space-y-2' : 'grid gap-2 sm:grid-cols-2'}>
      {denoms.map((note) => {
        const count = counts[note] ?? 0
        return (
          <div
            key={note}
            className={`flex items-center gap-2.5 rounded-xl border px-2.5 py-2 transition-colors ${
              count > 0
                ? 'border-orange-500/25 bg-orange-500/[0.04]'
                : 'border-line/70 bg-fg/[0.015] dark:bg-white/[0.015]'
            }`}
          >
            <NoteChip note={note} onAdd={() => bump(note, 1)} />

            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                aria-label={`Remove one Rs ${note} note`}
                onClick={() => bump(note, -1)}
                disabled={count === 0}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line/80 text-muted transition hover:border-rose-500/40 hover:text-rose-500 disabled:pointer-events-none disabled:opacity-35"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                aria-label={`Rs ${note} note count`}
                type="number"
                min={0}
                max={999}
                value={count}
                onChange={(event) => set(note, Number(event.target.value))}
                className="h-8 w-11 rounded-lg border border-line/80 bg-surface/70 text-center text-sm font-semibold tabular-nums text-fg outline-none transition focus:border-orange-500/60 focus:ring-2 focus:ring-orange-500/20 dark:bg-white/[0.04] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <button
                type="button"
                aria-label={`Add one Rs ${note} note`}
                onClick={() => bump(note, 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-line/80 text-muted transition hover:border-emerald-500/40 hover:text-emerald-500"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="hidden w-20 shrink-0 text-right sm:block">
              <p className="text-sm font-semibold tabular-nums text-fg">{formatPKR(count * note)}</p>
              <p className="text-[10px] text-muted">{count} × {note.toLocaleString('en-PK')}</p>
            </div>
          </div>
        )
      })}

      <div className="flex items-center justify-between gap-3 rounded-xl border border-line/70 bg-surface/70 px-3 py-2.5 sm:col-span-2 dark:bg-white/[0.03]">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">Counted cash</p>
          <p className="text-lg font-bold tabular-nums text-fg">{formatPKR(noteTotal(counts))}</p>
        </div>
        <p className="text-xs text-muted">
          {notePieces(counts)} note{notePieces(counts) === 1 ? '' : 's'}
        </p>
      </div>
    </div>
  )
}
