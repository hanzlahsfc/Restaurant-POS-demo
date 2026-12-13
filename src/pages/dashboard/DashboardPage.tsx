import { useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Banknote, PackageSearch, ReceiptText, TrendingUp, Wallet } from 'lucide-react'
import { KpiCard } from '../../components/ui'
import {
  dailySeries,
  hourlySeries,
  kpis,
  kpisDelta,
  salesByCategory,
  salesByOrderType,
  topItems,
} from '../../lib/analytics'
import {
  activeDeliveries,
  cashierOnDuty,
  endOfDay,
  lowStockItems,
  lowStockSeries,
  recentOrders,
  startOfDay,
  tableStatus,
} from './analyticsLocal'
import { CategoryDonutCard, HourlyCard, OrderTypeCard, SalesTrendCard, TopItemsCard } from './DashCharts'
import { CashierPanel, DeliveriesPanel, LiveTablesPanel, LowStockPanel, RecentOrdersPanel } from './DashPanels'
import { useNow } from './DashBits'
import { HeroHeader } from './HeroHeader'
import { useDashData } from './useDashData'
import { useAnimateOnce } from './useAnimateOnce'

export default function DashboardPage() {
  const data = useDashData()
  const navigate = useNavigate()
  const now = useNow(30_000)
  const animate = useAnimateOnce('dashboard')

  // Keyed by the hour: heavy analytics only rerun when the data changes or the
  // clock rolls into a new hour (the greeting / "today" window).
  const hourStamp = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${now.getHours()}`

  const model = useMemo(() => {
    const from = startOfDay(now)
    const to = endOfDay(now)
    const categorySlices = salesByCategory(data, from, to)
    return {
      kpis: kpis(data, now),
      delta: kpisDelta(data, now),
      // +1 so the trend still has 30 full days once today (in progress) is dropped.
      series30: dailySeries(data, 31),
      hourly: hourlySeries(data, now),
      top: topItems(data, from, to, 8),
      // Always show all four categories in the donut legend, even at zero.
      categories: data.categories.length
        ? data.categories.map((category) => {
            const slice = categorySlices.find((s) => s.categoryId === category.id)
            return (
              slice ?? {
                categoryId: category.id,
                name: category.name,
                value: 0,
                color: category.color,
                pct: 0,
              }
            )
          })
        : categorySlices,
      orderTypes: salesByOrderType(data, from, to),
      tables: tableStatus(data),
      deliveries: activeDeliveries(data),
      recent: recentOrders(data, 5),
      lowStock: lowStockItems(data),
      cashier: cashierOnDuty(data, now),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, hourStamp])

  const owner = data.users.find((u) => u.role === 'owner') ?? data.users[0]
  const ownerName = owner?.name ?? 'Imran Qureshi'
  const occupied = model.tables.filter((t) => t.order).length
  const riderName = useCallback(
    (id?: string) => data.riders.find((r) => r.id === id)?.name ?? 'Unassigned',
    [data.riders],
  )

  const spark = useMemo(() => {
    // Today is still trading, so it always sits far below a full day and drags
    // the trend into a cliff. Sparklines use the last 14 *completed* days.
    const last14 = model.series30.slice(-15, -1)
    return {
      sales: last14.map((p) => p.sales),
      profit: last14.map((p) => p.profit),
      orders: last14.map((p) => p.orders),
      avgBill: last14.map((p) => (p.orders > 0 ? p.sales / p.orders : 0)),
      lowStock: lowStockSeries(data, 14),
    }
  }, [model.series30, data])

  const kpiCards = useMemo(
    () => [
    {
      label: "Today's Sales",
      value: model.kpis.sales,
      format: 'pkr' as const,
      delta: model.delta.sales,
      icon: Banknote,
      accent: 'orange' as const,
      sparkline: spark.sales,
    },
    {
      label: 'Net Profit',
      value: model.kpis.profit,
      format: 'pkr' as const,
      delta: model.delta.profit,
      icon: TrendingUp,
      accent: 'green' as const,
      sparkline: spark.profit,
    },
    {
      label: 'Orders',
      value: model.kpis.orders,
      format: 'num' as const,
      delta: model.delta.orders,
      icon: ReceiptText,
      accent: 'amber' as const,
      sparkline: spark.orders,
    },
    {
      label: 'Avg Bill',
      value: model.kpis.avgBill,
      format: 'pkr' as const,
      delta: model.delta.avgBill,
      icon: Wallet,
      accent: 'blue' as const,
      sparkline: spark.avgBill,
    },
    {
      label: 'Low-stock Items',
      value: model.kpis.lowStock,
      format: 'num' as const,
      // A difference in item count is not a percentage — show the tracked
      // catalogue size instead of a misleading "0.0%" delta chip.
      hint: `${model.kpis.lowStock} of ${data.stock.length} below threshold`,
      icon: PackageSearch,
      accent: 'red' as const,
      sparkline: spark.lowStock,
      sparklineZero: true,
      onClick: () => navigate('/inventory'),
    },
    ],
    [model, spark, navigate],
  )

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 pb-10 sm:space-y-5">
      <HeroHeader
        ownerName={ownerName}
        storeNameUr={data.settings?.storeNameUr || 'نیو پنجاب تکہ شاپ'}
        tagline={data.settings?.tagline || 'جو نام ہے اعتماد کا'}
        sales={model.kpis.sales}
        orders={model.kpis.orders}
        occupiedTables={occupied}
        tablesTotal={data.tables.length}
        now={now}
      />

      {/* KPI row */}
      <section aria-label="Today at a glance">
        <div className="mb-2 flex items-end justify-between px-0.5">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-fg">Today at a glance</h2>
            <p className="text-[11px] text-muted">Compared with yesterday · updates live as bills settle</p>
          </div>
          <span className="hidden text-[10px] font-medium uppercase tracking-[0.12em] text-muted sm:block">
            {model.kpis.orders} bills · {model.kpis.dineIn + model.kpis.takeaway + model.kpis.delivery} settled
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 min-[430px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {kpiCards.map((card, i) => (
            <motion.div
              key={card.label}
              initial={animate ? { opacity: 0, y: 16 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.06 * i, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0"
            >
              <KpiCard
                label={card.label}
                value={card.value}
                format={card.format}
                delta={card.delta}
                icon={card.icon}
                accent={card.accent}
                hint={card.hint}
                sparkline={card.sparkline}
                sparklineZero={card.sparklineZero}
                onClick={card.onClick}
                className="h-full"
              />
            </motion.div>
          ))}
        </div>
      </section>

      {/* Charts + live side lists */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SalesTrendCard series={model.series30} delay={0.3} />
        <CategoryDonutCard slices={model.categories} delay={0.36} />

        <HourlyCard hourly={model.hourly} delay={0.42} />
        <TopItemsCard items={model.top} delay={0.48} />

        <LiveTablesPanel tables={model.tables} now={now} delay={0.54} />
        <DeliveriesPanel orders={model.deliveries} riderName={riderName} delay={0.6} />
        <RecentOrdersPanel orders={model.recent} delay={0.66} />

        <LowStockPanel items={model.lowStock} delay={0.72} />
        <CashierPanel cashier={model.cashier} delay={0.78} />
        <OrderTypeCard slices={model.orderTypes} delay={0.84} />
      </div>

      <p className="px-1 pt-1 text-center text-[10px] text-muted">
        TikkaPOS · live owner dashboard · {model.kpis.orders} orders today
      </p>
    </div>
  )
}
