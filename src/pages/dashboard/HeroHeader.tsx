import { useEffect, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Bike, ChefHat, Flame, Table2, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatDate, formatPKR } from '../../lib/format'
import { LiveDot, Urdu } from './DashBits'
import { useAnimateOnce } from './useAnimateOnce'

const NASTALIQ_LINK_ID = 'dash-nastaliq-font'

/** The shared index.html may not load Nastaliq yet — pull it in for this screen only. */
function useNastaliqFont() {
  useEffect(() => {
    if (document.getElementById(NASTALIQ_LINK_ID)) return
    const link = document.createElement('link')
    link.id = NASTALIQ_LINK_ID
    link.rel = 'stylesheet'
    link.href =
      'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap'
    document.head.appendChild(link)
    return () => {
      // Leave the font cached for the rest of the session.
    }
  }, [])
}

function greeting(now: Date): string {
  const h = now.getHours()
  if (h < 5) return 'Burning the midnight oil'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function QuickLink({
  to,
  icon,
  children,
}: {
  to: string
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 text-[11px] font-semibold text-white/85 backdrop-blur transition hover:border-orange-400/50 hover:bg-orange-500/15 hover:text-white"
    >
      {icon}
      {children}
    </Link>
  )
}

export interface HeroHeaderProps {
  ownerName: string
  tagline: string
  storeNameUr: string
  sales: number
  orders: number
  occupiedTables: number
  tablesTotal: number
  now: Date
}

export function HeroHeader({
  ownerName,
  tagline,
  storeNameUr,
  sales,
  orders,
  occupiedTables,
  tablesTotal,
  now,
}: HeroHeaderProps) {
  useNastaliqFont()
  const animate = useAnimateOnce('dashboard')
  const firstName = ownerName.split(/\s+/)[0] || 'Imran'

  return (
    <motion.section
      initial={animate ? { opacity: 0, y: 18 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-3xl border border-orange-500/20 bg-[#100d0b] shadow-[0_30px_80px_-40px_rgba(249,115,22,0.55)]"
    >
      {/* warm atmosphere */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 -top-32 h-72 w-72 rounded-full bg-orange-500/25 blur-3xl" />
        <div className="absolute -left-16 bottom-0 h-56 w-56 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="absolute right-1/3 top-0 h-40 w-40 rounded-full bg-rose-600/10 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.10) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-orange-400/50 to-transparent" />
      </div>

      <div className="relative flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-stretch lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <LiveDot />
            <span className="text-[11px] font-medium text-white/55">
              {formatDate(now, 'long')} · {formatDate(now, 'weekday').split(',')[0]}
            </span>
          </div>

          <h1 className="mt-3 text-balance text-[26px] font-semibold leading-tight tracking-tight text-white sm:text-[34px]">
            {greeting(now)},{' '}
            <span className="bg-gradient-to-r from-orange-300 via-amber-300 to-orange-400 bg-clip-text text-transparent">
              {firstName}
            </span>
          </h1>
          <p className="mt-1 text-xs text-white/50">
            Here&apos;s how <span className="text-white/75">New Punjab Tikka Shop</span> is running right now.
          </p>

          <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-1">
            <Urdu className="text-[21px] text-amber-100/95 sm:text-[25px]">{storeNameUr}</Urdu>
            <span className="mb-1 hidden h-4 w-px bg-white/20 sm:block" />
            <span className="mb-1 text-xs font-medium tracking-wide text-white/55">New Punjab Tikka Shop</span>
          </div>
          <Urdu className="mt-0.5 block text-[12px] text-orange-200/60 sm:text-[13px]">{tagline}</Urdu>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link
              to="/pos"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-white shadow-[0_12px_28px_-12px_rgba(249,115,22,0.95)] transition hover:brightness-110"
            >
              <Flame className="h-3.5 w-3.5" />
              New sale
            </Link>
            <QuickLink to="/kitchen" icon={<ChefHat className="h-3.5 w-3.5" />}>Kitchen</QuickLink>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 lg:items-end">
          <div className="flex items-center gap-2 self-start rounded-2xl border border-white/10 bg-black/25 p-1.5 backdrop-blur-md lg:self-auto">
            <div className="min-w-[104px] rounded-xl px-3 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/40">Today&apos;s sales</p>
              <p className="tabular mt-1 text-base font-bold text-white sm:text-lg">{formatPKR(sales)}</p>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div className="min-w-[70px] rounded-xl px-3 py-2">
              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-white/40">Orders</p>
              <p className="tabular mt-1 text-base font-bold text-white sm:text-lg">{orders}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <QuickLink to="/tables" icon={<Table2 className="h-3.5 w-3.5" />}>
              {occupiedTables}/{tablesTotal} tables live
            </QuickLink>
            <QuickLink to="/analytics" icon={<TrendingUp className="h-3.5 w-3.5" />}>Analytics</QuickLink>
            <QuickLink to="/delivery" icon={<Bike className="h-3.5 w-3.5" />}>Delivery</QuickLink>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
