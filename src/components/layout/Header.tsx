import { AnimatePresence, motion } from 'framer-motion'
import { Flame, FlaskConical, Moon, RotateCcw, Sun, Wallet } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Role, Settings, Shift } from '../../lib/types'
import { URDU_FONT } from './shellBridge'
import LiveClock from './LiveClock'
import RoleSwitch from './RoleSwitch'

interface HeaderProps {
  settings: Settings
  role: Role
  userName: string
  openShift: Shift | null
  shiftCashierName: string | null
  onSwitchRole: (role: Role) => void
  onToggleTheme: () => void
  onToggleLanguage: () => void
  onReset: () => void
}

function IconButton({
  label,
  onClick,
  children,
  className,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={[
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line/80 bg-fg/[0.02] text-muted transition-all duration-150',
        'hover:border-orange-400/50 hover:bg-orange-500/[0.06] hover:text-orange-600 active:scale-95',
        'dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-white/55 dark:hover:border-orange-400/40 dark:hover:bg-orange-500/[0.08] dark:hover:text-orange-300',
        className ?? '',
      ].join(' ')}
    >
      {children}
    </button>
  )
}

export default function Header({
  settings,
  role,
  userName,
  openShift,
  shiftCashierName,
  onSwitchRole,
  onToggleTheme,
  onToggleLanguage,
  onReset,
}: HeaderProps) {
  const navigate = useNavigate()
  const shiftOpen = Boolean(openShift)
  const dark = settings.theme === 'dark'

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/80 backdrop-blur-2xl dark:border-white/[0.06] dark:bg-[#080b12]/80">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/50 to-transparent" />
      <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-5 lg:h-[76px] lg:px-7">
        {/* ---- identity ---- */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 shadow-[0_8px_22px_-8px_rgba(249,115,22,0.8)] lg:hidden">
            <Flame size={18} className="text-white" strokeWidth={2.3} />
            <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/25" />
          </div>

          <div className="min-w-0">
            {/* mobile */}
            <div className="flex items-center gap-1.5 lg:hidden">
              <span className="truncate text-[13px] font-bold leading-tight tracking-tight text-fg">
                {settings.storeName}
              </span>
              <span
                className={[
                  'h-1.5 w-1.5 shrink-0 rounded-full',
                  shiftOpen ? 'bg-emerald-400 shadow-[0_0_6px_1px_rgba(16,185,129,0.6)]' : 'bg-muted/40',
                ].join(' ')}
                title={shiftOpen ? `Shift open · ${shiftCashierName ?? ''}` : 'No open shift'}
              />
            </div>
            <div
              className="truncate text-[12px] leading-[1.9] text-amber-600 dark:text-amber-300/85 lg:hidden"
              style={{ fontFamily: URDU_FONT }}
              dir="rtl"
            >
              {settings.storeNameUr}
            </div>

            {/* desktop */}
            <div className="hidden items-baseline gap-2.5 lg:flex">
              <span className="max-w-[15rem] truncate text-[15px] font-bold leading-tight tracking-tight text-fg xl:max-w-none">
                {settings.storeName}
              </span>
              <span
                className="truncate text-[16px] leading-[2] text-amber-600 dark:text-amber-300/90"
                style={{ fontFamily: URDU_FONT }}
                dir="rtl"
              >
                {settings.storeNameUr}
              </span>
            </div>
            <div className="mt-0.5 hidden items-center gap-2 lg:flex">
              <span
                className="truncate text-[11px] leading-[2] text-muted dark:text-white/40"
                style={{ fontFamily: URDU_FONT }}
                dir="rtl"
              >
                {settings.tagline}
              </span>
              <span className="hidden h-1 w-1 rounded-full bg-muted/40 xl:block" />
              <span className="hidden text-[9px] font-semibold uppercase tracking-[0.16em] text-muted/70 xl:block dark:text-white/25">
                Family Hall · Home Delivery
              </span>
            </div>
          </div>
        </div>

        {/* ---- controls ---- */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* demo badge */}
          <span className="hidden items-center gap-1.5 rounded-full border border-orange-500/25 bg-orange-500/[0.07] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-orange-600 lg:inline-flex dark:border-orange-400/20 dark:bg-orange-400/[0.08] dark:text-orange-300">
            <FlaskConical size={11} />
            Demo
          </span>

          {/* open shift */}
          <button
            type="button"
            onClick={() => navigate('/shift')}
            title={shiftOpen ? `Shift open · ${shiftCashierName ?? 'Cashier'}` : 'No open shift — open one in Shift'}
            className="hidden items-center gap-2 rounded-full border border-line/80 bg-fg/[0.02] py-1 pl-2 pr-3 text-left transition-colors hover:border-emerald-400/40 hover:bg-emerald-500/[0.05] 2xl:flex dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:border-emerald-400/30"
          >
            <span className="relative flex h-2 w-2">
              {shiftOpen && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              )}
              <span
                className={[
                  'relative inline-flex h-2 w-2 rounded-full',
                  shiftOpen ? 'bg-emerald-400' : 'bg-amber-400/80',
                ].join(' ')}
              />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted dark:text-white/55">
                {shiftOpen ? 'Shift open' : 'No shift'}
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-fg/70 dark:text-white/35">
                {shiftOpen ? shiftCashierName ?? 'Cashier' : 'Tap to open'}
              </span>
            </span>
            <Wallet size={12} className="ml-0.5 text-muted/50 dark:text-white/25" />
          </button>

          <LiveClock compact />

          <span className="hidden h-6 w-px bg-line/80 sm:block dark:bg-white/[0.08]" />

          {/* role switch */}
          <div className="hidden md:block xl:hidden">
            <RoleSwitch role={role} onChange={onSwitchRole} compact />
          </div>
          <div className="hidden xl:block">
            <RoleSwitch role={role} onChange={onSwitchRole} />
          </div>
          <div className="md:hidden">
            <RoleSwitch role={role} onChange={onSwitchRole} compact />
          </div>

          {/* language */}
          <div className="hidden items-center rounded-xl border border-line/80 bg-fg/[0.02] p-0.5 sm:flex dark:border-white/[0.07] dark:bg-white/[0.03]">
            <button
              type="button"
              onClick={() => settings.language !== 'en' && onToggleLanguage()}
              aria-pressed={settings.language === 'en'}
              title="English"
              className={[
                'rounded-lg px-2 py-1 text-[10px] font-semibold transition-colors',
                settings.language === 'en'
                  ? 'bg-surface text-fg shadow-sm dark:bg-white/[0.1] dark:text-white'
                  : 'text-muted hover:text-fg dark:text-white/40 dark:hover:text-white/75',
              ].join(' ')}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => settings.language !== 'ur' && onToggleLanguage()}
              aria-pressed={settings.language === 'ur'}
              title="اردو"
              className={[
                'rounded-lg px-1.5 py-0.5 text-[13px] leading-[1.9] transition-colors',
                settings.language === 'ur'
                  ? 'bg-surface text-amber-600 shadow-sm dark:bg-white/[0.1] dark:text-amber-300'
                  : 'text-muted hover:text-fg dark:text-white/40 dark:hover:text-white/75',
              ].join(' ')}
              style={{ fontFamily: URDU_FONT }}
              dir="rtl"
            >
              اردو
            </button>
          </div>

          {/* theme */}
          <IconButton label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={onToggleTheme}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={dark ? 'moon' : 'sun'}
                initial={{ rotate: -35, opacity: 0, scale: 0.7 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: 35, opacity: 0, scale: 0.7 }}
                transition={{ duration: 0.18 }}
                className="inline-flex"
              >
                {dark ? <Sun size={16} /> : <Moon size={16} />}
              </motion.span>
            </AnimatePresence>
          </IconButton>

          {/* reset */}
          <IconButton label="Reset demo data" onClick={onReset} className="hidden sm:flex">
            <RotateCcw size={15} />
          </IconButton>

          {/* avatar (desktop xl) */}
          <div
            className="ml-0.5 hidden h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-orange-400/90 to-amber-500/80 text-[10px] font-bold text-[#1a0d02] ring-1 ring-inset ring-white/30 xl:flex"
            title={`${userName} · ${role === 'owner' ? 'Owner' : 'Cashier'}`}
          >
            {userName
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join('')}
          </div>
        </div>
      </div>
    </header>
  )
}
