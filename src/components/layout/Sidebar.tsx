import { motion } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Flame,
  Sparkles,
  Wallet,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import type { Role, Settings, Shift } from '../../lib/types'
import { initials } from './shellBridge'
import { NAV_GROUPS, labelFor, navForRole, type NavItem } from './nav'
import { APP_VERSION } from './version'

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
  role: Role
  settings: Settings
  userName: string
  openShift: Shift | null
  shiftCashierName: string | null
}

function NavRow({ item, language, collapsed }: { item: NavItem; language: 'en' | 'ur'; collapsed: boolean }) {
  const label = labelFor(item, language)
  const Icon = item.icon

  return (
    <NavLink
      to={item.to}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        [
          'group relative flex items-center rounded-xl text-[13px] font-medium outline-none transition-colors duration-200',
          collapsed ? 'justify-center px-0 py-2.5' : 'gap-3 px-3 py-2.5',
          isActive
            ? 'text-orange-700 dark:text-white'
            : 'text-muted hover:bg-fg/[0.04] hover:text-fg dark:text-white/55 dark:hover:bg-white/[0.045] dark:hover:text-white/90',
        ].join(' ')
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="shell-sidebar-active"
              transition={{ type: 'spring', stiffness: 420, damping: 38 }}
              className="pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-r from-orange-500/[0.16] via-orange-500/[0.06] to-transparent ring-1 ring-inset ring-orange-400/20 dark:from-orange-500/[0.18] dark:via-orange-500/[0.07] dark:ring-orange-400/15"
            />
          )}
          {isActive && (
            <motion.span
              layoutId="shell-sidebar-active-bar"
              transition={{ type: 'spring', stiffness: 420, damping: 38 }}
              className="pointer-events-none absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-orange-500 shadow-[0_0_12px_2px_rgba(249,115,22,0.65)] dark:bg-orange-400"
            />
          )}
          <Icon
            size={18}
            strokeWidth={isActive ? 2.15 : 1.85}
            className={[
              'relative shrink-0 transition-all duration-200',
              isActive
                ? 'text-orange-500 drop-shadow-[0_0_7px_rgba(249,115,22,0.4)] dark:text-orange-300'
                : 'text-muted group-hover:text-fg dark:text-white/45 dark:group-hover:text-white/75',
            ].join(' ')}
          />
          {!collapsed && <span className="relative truncate">{label}</span>}
          {!collapsed && isActive && (
            <span className="relative ml-auto h-1.5 w-1.5 rounded-full bg-orange-500 shadow-[0_0_8px_2px_rgba(249,115,22,0.35)] dark:bg-orange-400/80" />
          )}
        </>
      )}
    </NavLink>
  )
}

export default function Sidebar({
  collapsed,
  onToggle,
  role,
  settings,
  userName,
  openShift,
  shiftCashierName,
}: SidebarProps) {
  const items = navForRole(role)
  const language = settings.language
  const shiftOpen = Boolean(openShift)

  return (
    <aside
      className={[
        'fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line/70 bg-surface/95 backdrop-blur-xl lg:flex',
        'dark:border-white/[0.06] dark:bg-[#0b0b0f]',
        'transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        collapsed ? 'w-[84px]' : 'w-[272px]',
      ].join(' ')}
      aria-label="Primary navigation"
    >
      {/* warm ambient glow */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-72 opacity-70"
        style={{
          background:
            'radial-gradient(22rem 15rem at 18% -8%, rgba(249,115,22,0.18), transparent 62%), radial-gradient(18rem 12rem at 90% 4%, rgba(245,158,11,0.08), transparent 60%)',
        }}
      />

      {/* Brand */}
      <div className={['relative flex items-center gap-3 pb-4 pt-5', collapsed ? 'justify-center px-3' : 'px-5'].join(' ')}>
        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 via-orange-500 to-amber-500 shadow-[0_10px_30px_-8px_rgba(249,115,22,0.65)]">
          <Flame size={22} className="text-white drop-shadow" strokeWidth={2.2} />
          <span className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/25" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[15px] font-bold leading-tight tracking-tight text-fg dark:text-white">
                TikkaPOS
              </span>
              <Sparkles size={12} className="shrink-0 text-amber-500" />
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="h-1 w-1 rounded-full bg-emerald-500 shadow-[0_0_6px_1px_rgba(16,185,129,0.6)]" />
              <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-muted dark:text-white/35">
                Restaurant POS
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Collapse toggle */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="absolute -right-3 top-[92px] z-50 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-lg transition-colors hover:border-orange-400/50 hover:text-orange-500 dark:border-white/10 dark:bg-[#17171d] dark:text-white/55 dark:hover:border-orange-400/40 dark:hover:text-orange-300"
      >
        {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
      </button>

      {/* Navigation */}
      <nav className="relative flex-1 overflow-y-auto overflow-x-visible px-3 pb-4 pt-1 no-scrollbar">
        {NAV_GROUPS.map((group) => {
          const groupItems = items.filter((item) => item.group === group.id)
          if (groupItems.length === 0) return null
          return (
            <div key={group.id} className="mb-1">
              {collapsed ? (
                <div className="mx-auto mb-2 mt-4 h-px w-7 bg-line dark:bg-white/[0.07]" />
              ) : (
                <div className="px-3 pb-1.5 pt-4 text-[9.5px] font-semibold uppercase tracking-[0.2em] text-muted/80 dark:text-white/28">
                  {language === 'ur' ? group.labelUr : group.label}
                </div>
              )}
              <div className="space-y-0.5">
                {groupItems.map((item) => (
                  <NavRow key={item.to} item={item} language={language} collapsed={collapsed} />
                ))}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Footer */}
      <div className={['relative border-t border-line/70 p-3 dark:border-white/[0.06]', collapsed ? 'space-y-2' : 'space-y-3'].join(' ')}>
        {collapsed ? (
          <NavLink
            to="/shift"
            title={shiftOpen ? `Shift open · ${shiftCashierName ?? ''}` : 'No open shift'}
            className="group relative mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-fg/[0.02] transition-colors hover:bg-fg/[0.05] dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:bg-white/[0.06]"
          >
            <CircleDot size={17} className={shiftOpen ? 'text-emerald-500' : 'text-muted'} />
            <span
              className={[
                'absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-surface dark:ring-[#0b0b0f]',
                shiftOpen ? 'bg-emerald-400' : 'bg-amber-400/70',
              ].join(' ')}
            />
          </NavLink>
        ) : (
          <NavLink
            to="/shift"
            className="group block rounded-2xl border border-line bg-fg/[0.02] p-3 transition-colors hover:border-orange-400/40 hover:bg-orange-500/[0.04] dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:border-white/[0.12] dark:hover:bg-white/[0.05]"
          >
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                {shiftOpen && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                )}
                <span
                  className={[
                    'relative inline-flex h-2 w-2 rounded-full',
                    shiftOpen ? 'bg-emerald-400' : 'bg-amber-400/70',
                  ].join(' ')}
                />
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted dark:text-white/70">
                {shiftOpen ? 'Shift open' : 'No open shift'}
              </span>
              <Wallet size={13} className="ml-auto text-muted/60 transition-colors group-hover:text-orange-500 dark:text-white/25 dark:group-hover:text-white/45" />
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate text-muted dark:text-white/45">
                {shiftOpen ? shiftCashierName ?? 'Cashier' : 'Start a shift in Shift'}
              </span>
              {shiftOpen && openShift && (
                <span className="shrink-0 tabular font-medium text-fg/70 dark:text-white/60">
                  Rs {openShift.openingCash.toLocaleString('en-PK')}
                </span>
              )}
            </div>
          </NavLink>
        )}

        <div className={['flex items-center rounded-xl', collapsed ? 'justify-center' : 'gap-2.5 px-1'].join(' ')}>
          <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-400/90 to-amber-500/80 text-[11px] font-bold text-[#1a0d02]">
            {initials(userName)}
            <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/30" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-[12px] font-semibold leading-tight text-fg/90 dark:text-white/85">{userName}</div>
              <div className="text-[10px] font-medium capitalize tracking-wide text-muted dark:text-white/35">{role}</div>
            </div>
          )}
          {!collapsed && (
            <span
              title="TikkaPOS demo build"
              className="ml-auto rounded-md border border-line px-1.5 py-0.5 text-[8.5px] font-semibold uppercase tracking-[0.14em] text-muted dark:border-white/[0.07] dark:text-white/30"
            >
              v{APP_VERSION}
            </span>
          )}
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/40 to-transparent" />
    </aside>
  )
}
