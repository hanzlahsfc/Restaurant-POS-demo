/**
 * Customers (Agent 19) — regulars derived live from delivery & takeaway
 * orders that carry customer info, grouped by normalised phone number.
 */

import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowUpRight,
  Bike,
  Crown,
  Flame,
  MapPin,
  Phone,
  Repeat2,
  Search,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react'
import { formatPKR } from '../../lib/format'
import { useStore } from '../../lib/store'
import { ChartCard, ChartTooltip, KpiCard, SegmentedToggle } from '../../components/ui'
import {
  TIER_META,
  customerStats,
  deriveCustomers,
  displayPhone,
  filterCustomers,
  initialsOf,
  relativeDay,
  type CustomerFilter,
  type CustomerRecord,
  type CustomerSort,
  type OrderLite,
  type Tier,
} from './customerData'
import CustomerSheet from './CustomerSheet'
import { useAnimateOnce } from '../pos/perf'
import { Badge, Button, Card, EmptyState, PageHeader, SearchInput, cn } from './ui'

/** At most ~50 cards are ever mounted, so 1,200+ regulars stay fast. */
const PAGE_SIZE = 48

const SORTS: { value: CustomerSort; label: string }[] = [
  { value: 'spend', label: 'Highest spend' },
  { value: 'recent', label: 'Most recent' },
  { value: 'orders', label: 'Most orders' },
  { value: 'name', label: 'Name A–Z' },
]

const FILTERS: { value: CustomerFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'gold', label: 'Gold' },
  { value: 'silver', label: 'Silver' },
  { value: 'repeat', label: 'Repeat' },
]

const BAR_COLORS: Record<Tier, string> = {
  gold: '#f59e0b',
  silver: '#cbd5e1',
  bronze: '#f97316',
}

function TierBadge({ tier }: { tier: Tier }) {
  const meta = TIER_META[tier]
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
        meta.chip,
      )}
    >
      {tier === 'gold' ? (
        <Crown className="h-3 w-3" />
      ) : (
        <span className={cn('h-1.5 w-1.5 rounded-full', meta.dot)} />
      )}
      {meta.label}
    </span>
  )
}

const CustomerCard = memo(function CustomerCard({
  customer,
  rank,
  onOpen,
  onOrder,
}: {
  customer: CustomerRecord
  rank: number
  onOpen: (customer: CustomerRecord) => void
  onOrder: (customer: CustomerRecord) => void
}) {
  const tier = TIER_META[customer.tier]
  const animate = useAnimateOnce('customers:cards')
  return (
    <motion.div
      layout={animate}
      initial={animate ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: animate ? Math.min(rank, 8) * 0.035 : 0 }}
      role="button"
      tabIndex={0}
      onClick={() => onOpen(customer)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen(customer)
        }
      }}
      className="group relative cursor-pointer overflow-hidden rounded-2xl border border-line/70 bg-surface/70 p-4 text-left shadow-soft backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-orange-500/35 hover:shadow-lift focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/50"
    >
      <div className="pointer-events-none absolute -right-12 -top-14 h-32 w-32 rounded-full bg-orange-500/[0.07] opacity-0 blur-2xl transition group-hover:opacity-100" />
      <div className="relative flex items-start gap-3">
        <div
          className={cn(
            'relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-canvas/70 text-sm font-semibold text-orange-600 ring-1 dark:text-orange-300',
            tier.ring,
          )}
        >
          {initialsOf(customer.name)}
          {rank === 1 ? (
            <span
              title="Top customer"
              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-amber-400/40 bg-[#1a1408] text-amber-400 shadow"
            >
              <Crown className="h-2.5 w-2.5" />
            </span>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-fg">{customer.name}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                <Phone className="h-3 w-3 shrink-0" />
                <span className="tabular truncate">{displayPhone(customer.phone)}</span>
              </p>
            </div>
            <TierBadge tier={customer.tier} />
          </div>
          <p className="mt-1.5 flex items-start gap-1 text-[11px] leading-snug text-muted">
            <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
            <span className="line-clamp-1">{customer.address || 'No address on file'}</span>
          </p>
        </div>
      </div>

      <div className="relative mt-3 grid grid-cols-3 gap-2 border-t border-line/60 pt-3">
        <div>
          <p className="text-[9px] font-medium uppercase tracking-wider text-muted">Orders</p>
          <p className="tabular text-sm font-semibold text-fg">{customer.orders}</p>
        </div>
        <div>
          <p className="text-[9px] font-medium uppercase tracking-wider text-muted">Spent</p>
          <p className="tabular text-sm font-semibold text-fg">
            {formatPKR(customer.totalSpent)}
          </p>
        </div>
        <div>
          <p className="text-[9px] font-medium uppercase tracking-wider text-muted">Last</p>
          <p className="text-sm font-semibold text-fg">{relativeDay(customer.lastOrderAt)}</p>
        </div>
      </div>

      <div className="relative mt-3 flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted">
          <Flame className="h-3 w-3 shrink-0 text-orange-400" />
          <span className="truncate">
            {customer.favouriteItem ? customer.favouriteItem.name : 'No favourite yet'}
          </span>
        </span>
        <Button
          variant="soft"
          size="sm"
          className="shrink-0 px-2.5"
          onClick={(event) => {
            event.stopPropagation()
            onOrder(customer)
          }}
        >
          <ShoppingBag className="h-3 w-3" />
          Order
        </Button>
      </div>

      {rank === 1 ? (
        <span className="sr-only">Top customer</span>
      ) : null}
    </motion.div>
  )
})

export default function CustomersPage() {
  const orders = useStore((s) => s.orders)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<CustomerFilter>('all')
  const [sort, setSort] = useState<CustomerSort>('spend')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [limit, setLimit] = useState(PAGE_SIZE)

  const customers = useMemo(
    () => deriveCustomers((orders ?? []) as unknown as OrderLite[]),
    [orders],
  )

  const visible = useMemo(
    () => filterCustomers(customers, query, filter, sort),
    [customers, query, filter, sort],
  )

  // Reset paging whenever the visible ordering changes.
  useEffect(() => setLimit(PAGE_SIZE), [query, filter, sort])

  const page = useMemo(() => visible.slice(0, limit), [visible, limit])

  /** id → overall rank, computed once instead of indexOf() per card. */
  const rankById = useMemo(() => {
    const map = new Map<string, number>()
    customers.forEach((customer, index) => map.set(customer.id, index + 1))
    return map
  }, [customers])

  const stats = useMemo(() => customerStats(customers), [customers])

  const tiers = useMemo(() => {
    return (['gold', 'silver', 'bronze'] as Tier[]).map((tier) => {
      const members = customers.filter((customer) => customer.tier === tier)
      return {
        tier,
        label: TIER_META[tier].label,
        count: members.length,
        spend: members.reduce((sum, customer) => sum + customer.totalSpent, 0),
      }
    })
  }, [customers])

  const chartData = useMemo(
    () =>
      customers.slice(0, 7).map((customer) => ({
        id: customer.id,
        name: customer.name.split(' ')[0],
        fullName: customer.name,
        spend: customer.totalSpent,
        tier: customer.tier,
      })),
    [customers],
  )

  const maxTierSpend = Math.max(1, ...tiers.map((entry) => entry.spend))
  const selected = customers.find((customer) => customer.id === selectedId) ?? null
  const repeatRate = stats.total ? Math.round((stats.repeat / stats.total) * 100) : 0

  const orderFor = useCallback(
    (customer: CustomerRecord) => {
      navigate(`/pos?type=delivery&phone=${encodeURIComponent(customer.phone)}`)
    },
    [navigate],
  )
  const openCustomer = useCallback((customer: CustomerRecord) => {
    setSelectedId(customer.id)
  }, [])

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 pb-16 pt-5 sm:px-6">
      <PageHeader
        title="Customers"
        subtitle="Regulars built automatically from delivery & takeaway orders — search, see loyalty and reorder in one tap."
        actions={
          <Badge tone="gray" className="gap-1.5 px-2.5 py-1">
            <Users className="h-3.5 w-3.5" />
            {stats.total} customers on file
          </Badge>
        }
      />

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Total customers"
          value={stats.total}
          format="num"
          icon={<Users />}
          accent="orange"
          hint={`${stats.repeat} repeat`}
        />
        <KpiCard
          label="Repeat rate"
          value={repeatRate}
          format="num"
          icon={<Repeat2 />}
          accent="green"
          hint="More than one order"
        />
        <KpiCard
          label="Lifetime spend"
          value={stats.avgSpend * stats.total}
          format="pkr"
          icon={<Wallet />}
          accent="amber"
          hint="From tracked customers"
        />
        <KpiCard
          label="Avg spend / customer"
          value={Math.round(stats.avgSpend)}
          format="pkr"
          icon={<TrendingUp />}
          accent="violet"
          hint={`Avg bill ${formatPKR(Math.round(stats.avgBill))}`}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        {/* Top customers chart */}
        <ChartCard
          title="Top customers"
          subtitle="Lifetime spend, all tracked orders"
          className="xl:col-span-2"
          action={
            <span className="hidden items-center gap-1 text-[11px] text-muted sm:flex">
              <Crown className="h-3.5 w-3.5 text-amber-400" />
              Top {chartData.length}
            </span>
          }
        >
          {chartData.length === 0 ? (
            <div className="flex h-[268px] items-center justify-center text-sm text-muted">
              No customer spend yet
            </div>
          ) : (
            <div className="h-[268px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 22, bottom: 0, left: 4 }}
                  barCategoryGap="26%"
                >
                  <CartesianGrid
                    horizontal={false}
                    stroke="rgb(var(--c-line) / 0.5)"
                    strokeDasharray="3 3"
                  />
                  <XAxis
                    type="number"
                    hide
                    domain={[0, 'dataMax']}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={78}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'rgb(var(--c-muted))', fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(249,115,22,0.06)' }}
                    content={
                      <ChartTooltip
                        labelFormatter={(label) => {
                          const row = chartData.find((entry) => entry.name === label)
                          return row?.fullName ?? String(label)
                        }}
                      />
                    }
                  />
                  <Bar dataKey="spend" name="Spend" barSize={14} radius={[0, 7, 7, 0]}>
                    {chartData.map((entry) => (
                      <Cell key={entry.id} fill={BAR_COLORS[entry.tier]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        {/* Loyalty tiers */}
        <Card className="flex flex-col p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-fg">Loyalty tiers</h3>
              <p className="mt-0.5 text-xs text-muted">Automatic by lifetime spend</p>
            </div>
            <Sparkles className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-4 flex-1 space-y-3.5">
            {tiers.map((entry) => (
              <div key={entry.tier}>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 font-medium text-fg">
                    <span
                      className={cn('h-2 w-2 rounded-full', TIER_META[entry.tier].dot)}
                    />
                    {entry.label}
                  </span>
                  <span className="tabular text-muted">
                    {entry.count} · {formatPKR(entry.spend)}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-fg/[0.06]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(entry.spend / maxTierSpend) * 100}%` }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className={cn('h-full rounded-full', TIER_META[entry.tier].dot)}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1.5 rounded-xl border border-line/60 bg-canvas/40 px-3 py-2.5 text-[11px] text-muted">
            <p className="flex items-center justify-between gap-2">
              <span>Gold</span>
              <span className="tabular">Rs 12,000+</span>
            </p>
            <p className="flex items-center justify-between gap-2">
              <span>Silver</span>
              <span className="tabular">Rs 5,000+</span>
            </p>
          </div>
        </Card>
      </div>

      {/* Search + filters */}
      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search name, phone, address or favourite item…"
          className="w-full lg:max-w-md"
        />
        <SegmentedToggle
          options={FILTERS.map((entry) => ({ value: entry.value, label: entry.label }))}
          value={filter}
          onChange={(value) => setFilter(value as CustomerFilter)}
          className="w-full sm:w-auto sm:min-w-[300px]"
        />
        <div className="flex items-center gap-2 lg:ml-auto">
          <span className="hidden text-[11px] text-muted sm:inline">Sort</span>
          <div className="relative flex-1 lg:flex-none">
            <select
              aria-label="Sort customers"
              value={sort}
              onChange={(event) => setSort(event.target.value as CustomerSort)}
              className="h-10 w-full appearance-none rounded-xl border border-line/80 bg-surface/70 pl-3 pr-9 text-sm text-fg outline-none transition focus:border-orange-500/50 focus:ring-2 focus:ring-orange-500/15 lg:w-auto"
            >
              {SORTS.map((entry) => (
                <option key={entry.value} value={entry.value}>
                  {entry.label}
                </option>
              ))}
            </select>
            <Search className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
        <span>
          Showing <span className="tabular font-medium text-fg">{visible.length}</span> of{' '}
          <span className="tabular">{customers.length}</span> customers
        </span>
        <span className="hidden items-center gap-1 sm:flex">
          <Bike className="h-3 w-3" /> delivery
          <ShoppingBag className="ml-2 h-3 w-3" /> takeaway
        </span>
      </div>

      {/* Customer grid */}
      {visible.length === 0 ? (
        <Card className="mt-3">
          <EmptyState
            title={customers.length === 0 ? 'No customers yet' : 'No matching customers'}
            text={
              customers.length === 0
                ? 'Delivery and takeaway orders with a customer phone number will appear here automatically.'
                : 'Try a different search term or clear the tier filter.'
            }
            action={
              query || filter !== 'all' ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery('')
                    setFilter('all')
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {page.map((customer) => (
              <CustomerCard
                key={customer.id}
                customer={customer}
                rank={rankById.get(customer.id) ?? 0}
                onOpen={openCustomer}
                onOrder={orderFor}
              />
            ))}
          </div>
          {visible.length > page.length && (
            <div className="mt-4 flex justify-center">
              <Button
                variant="outline"
                onClick={() => setLimit((current) => current + PAGE_SIZE)}
              >
                Show {Math.min(PAGE_SIZE, visible.length - page.length)} more of{' '}
                {visible.length - page.length}
              </Button>
            </div>
          )}
        </>
      )}

      {/* Footer nudge */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line/60 bg-surface/40 px-4 py-3 text-[11px] text-muted">
        <span className="flex items-center gap-1.5">
          <UserRound className="h-3.5 w-3.5 text-orange-400" />
          Customers are grouped by phone number — no manual entry needed.
        </span>
        <span className="flex items-center gap-1.5">
          <ArrowUpRight className="h-3.5 w-3.5" />
          Open a customer to see full order history &amp; reorder
        </span>
      </div>

      <CustomerSheet customer={selected} onClose={() => setSelectedId(null)} />
    </div>
  )
}
