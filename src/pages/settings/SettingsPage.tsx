import { motion } from 'framer-motion'
import {
  AlertTriangle,
  ReceiptText,
  Settings2,
  Smartphone,
  Store,
  Users,
} from 'lucide-react'
import { Badge, PageHeader } from '../../components/ui'
import { APP_VERSION } from '../../components/layout/version'
import { ShopProfileCard } from './ShopProfile'
import { AppearanceCard, ChargesCard } from './BillingAppearance'
import { RidersCard, TablesCard, UsersCard } from './FloorTeam'
import { AboutCard, DangerZone, InstallCard } from './AppSection'

const JUMPS = [
  { id: 'shop', label: 'Shop profile', icon: Store },
  { id: 'billing', label: 'Billing & theme', icon: ReceiptText },
  { id: 'floor', label: 'Floor & team', icon: Users },
  { id: 'app', label: 'Install & about', icon: Smartphone },
  { id: 'advanced', label: 'Danger zone', icon: AlertTriangle },
]

const reveal = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const },
}

function scrollToSection(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl pb-4">
      <PageHeader
        eyebrow="Configuration"
        title={
          <span className="inline-flex items-center gap-2">
            Settings
            <span className="hidden h-6 w-6 items-center justify-center rounded-lg bg-orange-500/10 text-orange-500 sm:inline-flex">
              <Settings2 className="h-3.5 w-3.5" aria-hidden />
            </span>
          </span>
        }
        subtitle="Shop identity, billing rules, floor staff and the demo itself. Stored on this device."
        actions={
          <span className="inline-flex items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-orange-500/30 bg-orange-500/15 px-3 py-1 text-sm font-bold text-orange-600 dark:text-orange-300">
              Version v{APP_VERSION.split('.').slice(0, 2).join('.')}
            </span>
            <Badge tone="green" dot>
              Local demo · saved in browser
            </Badge>
          </span>
        }
      />

      <nav
        aria-label="Settings sections"
        className="mb-4 flex items-center gap-1 overflow-x-auto rounded-2xl border border-line/70 bg-surface/70 p-1.5 shadow-soft backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <span className="hidden shrink-0 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted sm:block">
          Jump to
        </span>
        {JUMPS.map((jump) => {
          const Icon = jump.icon
          return (
            <button
              key={jump.id}
              type="button"
              onClick={() => scrollToSection(jump.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted transition hover:bg-orange-500/[0.08] hover:text-orange-600 dark:hover:text-orange-300"
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {jump.label}
            </button>
          )
        })}
      </nav>

      <div className="space-y-4 sm:space-y-5">
        <motion.section id="shop" className="scroll-mt-24" {...reveal}>
          <ShopProfileCard />
        </motion.section>

        <motion.section
          id="billing"
          className="grid scroll-mt-24 items-start gap-4 lg:grid-cols-2"
          {...reveal}
          transition={{ ...reveal.transition, delay: 0.04 }}
        >
          <ChargesCard />
          <AppearanceCard />
        </motion.section>

        <motion.section
          id="floor"
          className="scroll-mt-24 space-y-4 sm:space-y-5"
          {...reveal}
          transition={{ ...reveal.transition, delay: 0.08 }}
        >
          <TablesCard />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <RidersCard />
            <UsersCard />
          </div>
        </motion.section>

        <motion.section
          id="app"
          className="scroll-mt-24 space-y-4 sm:space-y-5"
          {...reveal}
          transition={{ ...reveal.transition, delay: 0.12 }}
        >
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <InstallCard />
            <AboutCard />
          </div>

          <div id="advanced" className="scroll-mt-24 pt-1">
            <DangerZone />
          </div>
        </motion.section>
      </div>

      <p className="mt-5 text-center text-[10px] text-muted/70">
        TikkaPOS demo · settings are kept in this browser only · PKR pricing
      </p>
    </div>
  )
}
