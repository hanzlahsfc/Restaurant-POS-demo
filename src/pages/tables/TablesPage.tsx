/**
 * Floor plan — one tile per dining table with live covers, running total and
 * kitchen state. Elapsed timers live inside the tile (30s tick) so switching
 * routes and opening bills never re-renders the whole floor.
 */

import { useCallback, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Armchair, Flame, Plus, Sparkles, Users } from 'lucide-react'
import { useStore } from '../../lib/store'
import { formatPKR } from '../../lib/format'
import { Button, PageHeader } from '../../components/ui'
import { TableCard } from './TableCard'
import { useFloorData } from './floorData'
import { AREA_META } from './floorTypes'
import { useAnimateOnce } from '../pos/perf'

export default function TablesPage() {
  const { areas, totals, byTable } = useFloorData()
  const createOrder = useStore((s) => s.createOrder)
  const navigate = useNavigate()
  const animate = useAnimateOnce('tables:entrance')

  const handleSelect = useCallback(
    (table: (typeof areas)[number]['tables'][number]) => {
      const active = byTable.get(table.id)
      if (active) {
        navigate(`/pos?order=${active.id}`)
        return
      }
      const created = createOrder({ type: 'dine-in', tableId: table.id, guests: 2 })
      navigate(`/pos?order=${created.id}`)
    },
    [byTable, createOrder, navigate],
  )

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 pb-16 pt-5 sm:px-6">
      <PageHeader
        eyebrow="Dine-in floor"
        title="Tables"
        subtitle="Tap a free table to seat guests, or jump straight into a running bill."
        actions={
          <Button onClick={() => navigate('/pos')} className="gap-1.5">
            <Plus className="h-4 w-4" />
            New bill
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Occupied" value={`${totals.occupied}/${totals.tables}`} icon={<Armchair />} tone="text-orange-500" />
        <Stat label="Guests seated" value={String(totals.guests)} icon={<Users />} tone="text-amber-500" />
        <Stat label="Running total" value={formatPKR(totals.running)} icon={<Flame />} tone="text-emerald-500" />
        <Stat label="KOTs in play" value={String(totals.kots)} icon={<Sparkles />} tone="text-sky-500" />
      </div>

      <div className="mt-5 space-y-5">
        {areas.map((area) => {
          const meta = AREA_META[area.area]
          return (
            <section
              key={area.area}
              className={`rounded-2xl border bg-surface/35 p-3.5 sm:p-4 ${meta.shell}`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-fg">
                    {area.area}
                    <span dir="rtl" className="text-xs font-normal text-muted">
                      {meta.urdu}
                    </span>
                  </h2>
                  <p className="mt-0.5 text-[11px] text-muted">{meta.blurb}</p>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-muted">
                  <span className="rounded-full border border-line/70 bg-canvas/40 px-2 py-0.5">
                    {area.occupied} busy · {area.free} free
                  </span>
                  <span className="tabular font-medium text-fg">{formatPKR(area.running)}</span>
                </div>
              </div>

              <motion.div
                initial={animate ? 'hidden' : false}
                animate="show"
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
              >
                {area.tables.map((table) => (
                  <TableCard
                    key={table.id}
                    table={table}
                    order={byTable.get(table.id)}
                    onSelect={handleSelect}
                  />
                ))}
              </motion.div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function Stat({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value: string
  icon: ReactNode
  tone: string
}) {
  return (
    <div className="rounded-2xl border border-line/70 bg-surface/60 p-3.5 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">{label}</p>
        <span className={`${tone} [&>svg]:h-4 [&>svg]:w-4`}>{icon}</span>
      </div>
      <p className="mt-1.5 truncate text-lg font-bold tabular text-fg">{value}</p>
    </div>
  )
}
