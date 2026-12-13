import { useMemo, useState } from 'react'
import {
  Armchair,
  Bike,
  Eye,
  EyeOff,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react'
import { Badge, Card, cn, toast } from '../../components/ui'
import { useStore } from '../../lib/store'
import type { TableArea } from '../../lib/types'

const AREA_ORDER: TableArea[] = ['Main Hall', 'Family Hall', 'Outdoor']

const AREA_STYLE: Record<
  TableArea,
  { icon: typeof Armchair; ring: string; label: string }
> = {
  'Main Hall': {
    icon: Armchair,
    ring: 'bg-orange-500/12 text-orange-500 ring-orange-500/20 dark:text-orange-400',
    label: 'Counter-side hall',
  },
  'Family Hall': {
    icon: Users,
    ring: 'bg-amber-500/12 text-amber-500 ring-amber-500/20 dark:text-amber-400',
    label: 'Private family seating',
  },
  Outdoor: {
    icon: Sun,
    ring: 'bg-emerald-500/12 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400',
    label: 'Open-air terrace',
  },
}

/* ------------------------------------------------------------------ */
/* Tables                                                              */
/* ------------------------------------------------------------------ */

export function TablesCard() {
  const tables = useStore((s) => s.tables)
  const orders = useStore((s) => s.orders)

  const occupied = useMemo(() => {
    const ids = new Map<string, string>()
    for (const order of orders) {
      if (order.status === 'open' && order.tableId) ids.set(order.tableId, order.orderNo)
    }
    return ids
  }, [orders])

  const totalSeats = tables.reduce((sum, table) => sum + table.seats, 0)
  const groups = AREA_ORDER.map((area) => ({
    area,
    tables: tables.filter((table) => table.area === area),
  })).filter((group) => group.tables.length > 0)

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/60 pb-4">
        <div>
          <h2 className="text-sm font-semibold text-fg">Tables</h2>
          <p className="mt-1 text-xs text-muted">
            Floor layout grouped by area. Occupancy follows open dine-in orders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="gray">{tables.length} tables</Badge>
          <Badge tone="gray">{totalSeats} seats</Badge>
          <Badge tone={occupied.size > 0 ? 'orange' : 'green'} dot>
            {occupied.size} occupied
          </Badge>
        </div>
      </div>

      <div className="mt-4 space-y-5">
        {groups.map((group) => {
          const style = AREA_STYLE[group.area]
          const Icon = style.icon
          const seats = group.tables.reduce((sum, table) => sum + table.seats, 0)
          const busy = group.tables.filter((table) => occupied.has(table.id)).length

          return (
            <div key={group.area}>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-lg ring-1',
                      style.ring,
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-sm font-semibold leading-tight text-fg">{group.area}</p>
                    <p className="text-[10px] text-muted">
                      {style.label} · {group.tables.length} tables · {seats} seats
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-medium text-muted">
                  {busy > 0 ? `${busy} busy` : 'All free'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                {group.tables.map((table) => {
                  const orderNo = occupied.get(table.id)
                  return (
                    <div
                      key={table.id}
                      className={cn(
                        'rounded-xl border px-2.5 py-2 transition',
                        orderNo
                          ? 'border-orange-500/40 bg-orange-500/[0.09] shadow-[0_6px_20px_-14px_rgba(249,115,22,0.9)]'
                          : 'border-line/70 bg-surface/50 hover:border-line',
                      )}
                      title={orderNo ? `Open order ${orderNo}` : `${table.seats} seats · available`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold text-fg">{table.name}</span>
                        <span
                          aria-hidden
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            orderNo ? 'bg-orange-500' : 'bg-emerald-500/70',
                          )}
                        />
                      </div>
                      <p className="mt-0.5 text-[10px] text-muted">{table.seats} seats</p>
                      <p
                        className={cn(
                          'mt-1 truncate text-[9px] font-semibold uppercase tracking-wide',
                          orderNo ? 'text-orange-600 dark:text-orange-300' : 'text-muted/60',
                        )}
                      >
                        {orderNo ?? 'Free'}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      <p className="mt-4 border-t border-line/60 pt-3 text-[11px] text-muted">
        Table setup is fixed for this demo. Seats and areas are read from the floor master.
      </p>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Riders                                                              */
/* ------------------------------------------------------------------ */

export function RidersCard() {
  const riders = useStore((s) => s.riders)
  const orders = useStore((s) => s.orders)

  const onTheRoad = useMemo(() => {
    const counts = new Map<string, number>()
    for (const order of orders) {
      if (
        order.status === 'open' &&
        order.type === 'delivery' &&
        order.riderId &&
        order.deliveryStatus !== 'delivered'
      ) {
        counts.set(order.riderId, (counts.get(order.riderId) ?? 0) + 1)
      }
    }
    return counts
  }, [orders])

  function toggleRider(id: string) {
    const rider = riders.find((r) => r.id === id)
    if (!rider) return
    const next = !rider.active
    useStore.setState((state) => ({
      riders: state.riders.map((r) => (r.id === id ? { ...r, active: next } : r)),
    }))
    toast(`${rider.name} ${next ? 'is available for deliveries' : 'marked off duty'}`, next ? 'success' : 'info')
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3 border-b border-line/60 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
            <Bike className="h-4 w-4 text-orange-500" aria-hidden />
            Riders
          </h2>
          <p className="mt-1 text-xs text-muted">
            Toggle availability. Inactive riders are hidden from delivery assignment.
          </p>
        </div>
        <Badge tone="green" dot>
          {riders.filter((r) => r.active).length} on duty
        </Badge>
      </div>

      <div className="mt-3 divide-y divide-line/60">
        {riders.map((rider) => {
          const busy = onTheRoad.get(rider.id) ?? 0
          return (
            <div key={rider.id} className="flex items-center gap-3 py-3">
              <span
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-1',
                  rider.active
                    ? 'bg-gradient-to-br from-orange-500/20 to-amber-500/10 text-orange-600 ring-orange-500/25 dark:text-orange-300'
                    : 'bg-fg/[0.04] text-muted ring-line dark:bg-white/[0.04]',
                )}
              >
                {rider.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="truncate text-sm font-medium text-fg">{rider.name}</p>
                  {busy > 0 && (
                    <Badge tone="orange">
                      {busy} on the road
                    </Badge>
                  )}
                </div>
                <p className="font-mono text-[11px] text-muted">{rider.phone}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden text-[10px] font-medium text-muted sm:inline">
                  {rider.active ? 'Available' : 'Off duty'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={rider.active}
                  aria-label={`${rider.active ? 'Disable' : 'Enable'} ${rider.name}`}
                  onClick={() => toggleRider(rider.id)}
                  className={cn(
                    'relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60',
                    rider.active
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-600'
                      : 'bg-line dark:bg-white/15',
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200',
                      rider.active ? 'translate-x-[22px]' : 'translate-x-0.5',
                    )}
                  />
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Users & roles                                                       */
/* ------------------------------------------------------------------ */

export function UsersCard() {
  const users = useStore((s) => s.users)
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})

  function togglePin(id: string) {
    setRevealed((current) => ({ ...current, [id]: !current[id] }))
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3 border-b border-line/60 pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
            <ShieldCheck className="h-4 w-4 text-orange-500" aria-hidden />
            Users &amp; roles
          </h2>
          <p className="mt-1 text-xs text-muted">
            Counter staff and owner accounts. PINs are masked by default.
          </p>
        </div>
        <Badge tone="gray">
          {users.length} {users.length === 1 ? 'user' : 'users'}
        </Badge>
      </div>

      <div className="mt-3 divide-y divide-line/60">
        {users.map((user) => {
          const show = Boolean(revealed[user.id])
          return (
            <div key={user.id} className="flex items-center gap-3 py-3">
              <span
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-1',
                  user.role === 'owner'
                    ? 'bg-gradient-to-br from-amber-500/25 to-orange-500/10 text-amber-700 ring-amber-500/30 dark:text-amber-300'
                    : 'bg-gradient-to-br from-sky-500/20 to-sky-500/5 text-sky-700 ring-sky-500/25 dark:text-sky-300',
                )}
              >
                {user.name
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-fg">{user.name}</p>
                <p className="mt-0.5 text-[11px] capitalize text-muted">
                  {user.role === 'owner' ? 'Owner · full access' : 'Cashier · counter & orders'}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge tone={user.role === 'owner' ? 'amber' : 'blue'}>{user.role}</Badge>
                <button
                  type="button"
                  onClick={() => togglePin(user.id)}
                  aria-label={`${show ? 'Hide' : 'Show'} PIN for ${user.name}`}
                  className="flex items-center gap-1.5 rounded-lg border border-line/70 bg-surface/50 px-2 py-1.5 font-mono text-xs text-fg transition hover:border-orange-500/40 hover:text-orange-600 dark:hover:text-orange-300"
                >
                  <span className="tracking-[0.18em]">{show ? user.pin : '••••'}</span>
                  {show ? (
                    <EyeOff className="h-3.5 w-3.5 text-muted" aria-hidden />
                  ) : (
                    <Eye className="h-3.5 w-3.5 text-muted" aria-hidden />
                  )}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <p className="mt-3 border-t border-line/60 pt-3 text-[11px] text-muted">
        The owner PIN approves voids and discounts. Cashier PINs are used for shift handover.
      </p>
    </Card>
  )
}
