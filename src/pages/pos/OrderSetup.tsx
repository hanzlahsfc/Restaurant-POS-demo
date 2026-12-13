/**
 * Top setup strip — order type, dine-in table + guests, delivery details,
 * plus the grouped floor-plan picker.
 */

import {
  Bike,
  ChefHat,
  CircleDollarSign,
  LayoutGrid,
  MapPin,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Table2,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react'
import type { DiningTable, Order, OrderType, Rider, TableArea } from '../../lib/types'
import { Badge, Button, Card, Input, Modal, SegmentedToggle, Select } from '../../components/ui'
import { cn } from '../../components/ui/cn'
import { formatPKR } from '../../lib/format'
import type { PosSetup } from './posTypes'
import { ORDER_TYPE_LABEL } from './posTypes'

const AREAS: TableArea[] = ['Main Hall', 'Family Hall', 'Outdoor']

interface OrderSetupProps {
  setup: PosSetup
  order: Order | null
  tables: DiningTable[]
  orders: Order[]
  riders: Rider[]
  deliveryCharge: number
  onChange: (patch: Partial<PosSetup>) => void
  onOpenTables: () => void
  onOpenDrawer: () => void
  onNewOrder: () => void
}

function TypeIcon({ type, className }: { type: OrderType; className?: string }) {
  if (type === 'dine-in') return <UtensilsCrossed className={className} aria-hidden />
  if (type === 'takeaway') return <ShoppingBag className={className} aria-hidden />
  return <Bike className={className} aria-hidden />
}

function Stepper({
  value,
  onChange,
  min = 1,
  max = 30,
  label,
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label: string
}) {
  return (
    <div className="flex items-center gap-1.5 rounded-xl border border-line/80 bg-surface/60 px-1.5 py-1 dark:bg-white/[0.035]">
      <Users className="ml-1 h-3.5 w-3.5 text-muted" aria-hidden />
      <span className="text-[11px] font-medium text-muted">{label}</span>
      <button
        type="button"
        aria-label="Fewer guests"
        onClick={() => onChange(Math.max(min, value - 1))}
        className="flex h-6 w-6 items-center justify-center rounded-md text-muted transition hover:bg-fg/[0.06] hover:text-fg"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-5 text-center text-sm font-semibold tabular-nums text-fg">{value}</span>
      <button
        type="button"
        aria-label="More guests"
        onClick={() => onChange(Math.min(max, value + 1))}
        className="flex h-6 w-6 items-center justify-center rounded-md text-muted transition hover:bg-fg/[0.06] hover:text-fg"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export function OrderSetup({
  setup,
  order,
  tables,
  orders,
  riders,
  deliveryCharge,
  onChange,
  onOpenTables,
  onOpenDrawer,
  onNewOrder,
}: OrderSetupProps) {
  const selectedTable = tables.find((table) => table.id === setup.tableId)
  const openOrders = orders.filter((o) => o.status === 'open')
  const occupied = new Set(openOrders.map((o) => o.tableId).filter(Boolean))
  const activeRiders = riders.filter((rider) => rider.active)

  const typeOptions = (['dine-in', 'takeaway', 'delivery'] as OrderType[]).map((type) => ({
    value: type,
    label: (
      <span className="inline-flex items-center gap-1.5">
        <TypeIcon type={type} className="h-3.5 w-3.5" />
        <span>{ORDER_TYPE_LABEL[type]}</span>
      </span>
    ),
  }))

  return (
    <Card flush className="overflow-visible">
      <div className="flex flex-col gap-3 p-3 sm:p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="w-full xl:max-w-[430px]">
            <SegmentedToggle
              options={typeOptions}
              value={setup.type}
              onChange={(value) => onChange({ type: value as OrderType })}
            />
          </div>

          <div className="flex flex-1 flex-wrap items-center justify-between gap-2 xl:justify-end">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
                  order
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                    : 'border-line/80 bg-fg/[0.03] text-muted',
                )}
              >
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    order ? 'bg-emerald-500' : 'bg-slate-400',
                  )}
                  aria-hidden
                />
                {order ? order.orderNo : 'New order'}
              </span>
              {order && (
                <Badge tone={order.type === 'delivery' ? 'blue' : 'amber'}>
                  {order.lines.length} item{order.lines.length === 1 ? '' : 's'}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                icon={<Wallet className="h-3.5 w-3.5" />}
                onClick={onOpenDrawer}
              >
                Open drawer
              </Button>
              {order && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Plus className="h-3.5 w-3.5" />}
                  onClick={onNewOrder}
                >
                  New
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-line/60 pt-3">
          {setup.type === 'dine-in' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenTables}
                className={cn(
                  'group flex min-h-10 items-center gap-2.5 rounded-xl border px-3 text-left transition',
                  selectedTable
                    ? 'border-orange-500/50 bg-orange-500/[0.07]'
                    : 'border-dashed border-line bg-surface/50 hover:border-orange-500/40 dark:bg-white/[0.025]',
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-lg',
                    selectedTable
                      ? 'bg-orange-500 text-white'
                      : 'bg-fg/[0.05] text-muted group-hover:text-orange-500',
                  )}
                >
                  <Table2 className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[10px] font-medium uppercase tracking-wider text-muted">
                    Table
                  </span>
                  <span className="block text-xs font-semibold leading-tight text-fg">
                    {selectedTable
                      ? `${selectedTable.name} · ${selectedTable.area}`
                      : 'Pick a table'}
                  </span>
                </span>
                <LayoutGrid className="ml-1 h-4 w-4 text-muted/70" aria-hidden />
              </button>

              <Stepper
                value={setup.guests}
                onChange={(guests) => onChange({ guests })}
                label="Guests"
              />

              <div className="ml-auto flex items-center gap-2 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
                  {tables.length - occupied.size} free
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden />
                  {occupied.size} occupied
                </span>
              </div>
            </div>
          )}

          {setup.type === 'takeaway' && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex items-center gap-2 rounded-xl border border-line/70 bg-fg/[0.025] px-3 py-2 text-xs text-muted dark:bg-white/[0.03]">
                <ShoppingBag className="h-4 w-4 text-amber-500" aria-hidden />
                Walk-in counter order · send a KOT, then settle directly.
              </span>
              <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-muted">
                <ChefHat className="h-3.5 w-3.5" aria-hidden />
                Kitchen copy prints on Send
              </span>
            </div>
          )}

          {setup.type === 'delivery' && (
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <Input
                label="Customer name"
                placeholder="e.g. Hamza Sheikh"
                value={setup.customer.name}
                onChange={(event) =>
                  onChange({ customer: { ...setup.customer, name: event.target.value } })
                }
                icon={<Users className="h-3.5 w-3.5" />}
                className="h-9"
              />
              <Input
                label="Phone"
                placeholder="03xx xxxxxxx"
                inputMode="tel"
                value={setup.customer.phone}
                onChange={(event) =>
                  onChange({ customer: { ...setup.customer, phone: event.target.value } })
                }
                icon={<Phone className="h-3.5 w-3.5" />}
                className="h-9"
              />
              <Input
                label="Delivery address"
                placeholder="House, street, area"
                value={setup.customer.address ?? ''}
                onChange={(event) =>
                  onChange({ customer: { ...setup.customer, address: event.target.value } })
                }
                icon={<MapPin className="h-3.5 w-3.5" />}
                wrapperClassName="sm:col-span-2 xl:col-span-1"
                className="h-9"
              />
              <div className="flex items-end gap-2">
                <Select
                  label="Rider"
                  value={setup.riderId ?? ''}
                  onChange={(event) => onChange({ riderId: event.target.value || undefined })}
                  options={[
                    { value: '', label: 'Assign later' },
                    ...activeRiders.map((rider) => ({
                      value: rider.id,
                      label: `${rider.name} · ${rider.phone}`,
                    })),
                  ]}
                  icon={<Bike className="h-3.5 w-3.5" />}
                  className="h-9"
                  wrapperClassName="min-w-0 flex-1"
                />
                <span className="mb-0.5 inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                  <CircleDollarSign className="h-3.5 w-3.5" aria-hidden />
                  {formatPKR(deliveryCharge)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Floor picker                                                        */
/* ------------------------------------------------------------------ */

interface TablePickerProps {
  open: boolean
  onClose: () => void
  tables: DiningTable[]
  orders: Order[]
  selectedId?: string
  currentOrderId?: string
  onSelect: (table: DiningTable) => void
}

export function TablePicker({
  open,
  onClose,
  tables,
  orders,
  selectedId,
  currentOrderId,
  onSelect,
}: TablePickerProps) {
  const openOrders = orders.filter((order) => order.status === 'open')
  const orderFor = (tableId: string) =>
    openOrders.find((order) => order.tableId === tableId && order.id !== currentOrderId)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-orange-500" />
          Pick a table
        </span>
      }
      size="lg"
    >
      <div className="space-y-5 pb-1">
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Free
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" /> Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-orange-500" /> Selected
          </span>
          <span className="ml-auto text-muted/80">{tables.length} tables · 3 areas</span>
        </div>

        {AREAS.map((area) => {
          const areaTables = tables.filter((table) => table.area === area)
          if (areaTables.length === 0) return null
          const free = areaTables.filter((table) => !orderFor(table.id)).length
          return (
            <section key={area}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-fg">
                  {area}
                </h3>
                <span className="text-[11px] text-muted">
                  {free}/{areaTables.length} free
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {areaTables.map((table) => {
                  const occupiedBy = orderFor(table.id)
                  const selected = table.id === selectedId
                  const isMine = occupiedBy == null && openOrders.some(
                    (o) => o.tableId === table.id && o.id === currentOrderId,
                  )
                  const disabled = Boolean(occupiedBy)
                  return (
                    <button
                      key={table.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        onSelect(table)
                        onClose()
                      }}
                      className={cn(
                        'relative flex min-h-[76px] flex-col justify-between rounded-xl border p-2.5 text-left transition',
                        selected
                          ? 'border-orange-500 bg-orange-500/[0.09] shadow-[0_0_0_1px_rgba(249,115,22,0.25)]'
                          : disabled
                            ? 'cursor-not-allowed border-rose-500/25 bg-rose-500/[0.05] opacity-80'
                            : 'border-line/80 bg-surface/60 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:bg-emerald-500/[0.04] dark:bg-white/[0.03]',
                      )}
                    >
                      <div className="flex w-full items-start justify-between gap-1">
                        <span className="text-sm font-bold tracking-tight text-fg">
                          {table.name}
                        </span>
                        <span
                          className={cn(
                            'mt-0.5 h-2 w-2 shrink-0 rounded-full',
                            selected
                              ? 'bg-orange-500'
                              : disabled
                                ? 'bg-rose-500'
                                : isMine
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-500',
                          )}
                        />
                      </div>
                      <div className="flex w-full items-end justify-between gap-1">
                        <span className="inline-flex items-center gap-1 text-[10px] text-muted">
                          <Users className="h-3 w-3" aria-hidden />
                          {table.seats}
                        </span>
                        {occupiedBy ? (
                          <span className="text-right text-[9px] font-medium leading-tight text-rose-600 dark:text-rose-300">
                            {occupiedBy.orderNo}
                            <br />
                            {formatPKR(occupiedBy.total)}
                          </span>
                        ) : (
                          <span className="text-[9px] font-medium text-muted/70">
                            {selected ? 'Selected' : 'Tap to open'}
                          </span>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </Modal>
  )
}
