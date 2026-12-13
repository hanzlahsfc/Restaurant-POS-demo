import { Moon, RotateCcw, Sun, Users, Wallet } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { Sheet } from '../ui'
import type { Role, Settings, Shift } from '../../lib/types'
import { formatRs, URDU_FONT } from './shellBridge'
import { NAV_GROUPS, isNavActive, labelFor, navForRole } from './nav'
import RoleSwitch from './RoleSwitch'
import { APP_VERSION } from './version'

interface MoreSheetProps {
  open: boolean
  onClose: () => void
  role: Role
  settings: Settings
  userName: string
  openShift: Shift | null
  shiftCashierName: string | null
  onSwitchRole: (role: Role) => void
  onToggleTheme: () => void
  onToggleLanguage: () => void
  onReset: () => void
}

export default function MoreSheet({
  open,
  onClose,
  role,
  settings,
  userName,
  openShift,
  shiftCashierName,
  onSwitchRole,
  onToggleTheme,
  onToggleLanguage,
  onReset,
}: MoreSheetProps) {
  const items = navForRole(role)
  const shiftOpen = Boolean(openShift)
  const dark = settings.theme === 'dark'
  const { pathname } = useLocation()

  return (
    <Sheet open={open} onClose={onClose} side="bottom" title="Menu & preferences">
      <div className="space-y-5 pb-2">
        {/* store strip */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line/70 bg-fg/[0.02] p-3 dark:border-white/[0.06] dark:bg-white/[0.03]">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold text-fg">{settings.storeName}</div>
            <div
              className="mt-1 truncate text-[13px] leading-[2] text-amber-600 dark:text-amber-300/85"
              style={{ fontFamily: URDU_FONT }}
              dir="rtl"
            >
              {settings.storeNameUr}
            </div>
            <div
              className="truncate text-[10.5px] leading-[1.9] text-muted dark:text-white/35"
              style={{ fontFamily: URDU_FONT }}
              dir="rtl"
            >
              {settings.tagline}
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-orange-500/25 bg-orange-500/[0.07] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-orange-600 dark:text-orange-300">
            Demo
          </span>
        </div>

        {/* navigation */}
        <section>
          <h3 className="mb-2 px-1 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted dark:text-white/30">
            Navigate
          </h3>
          <div className="space-y-3">
            {NAV_GROUPS.map((group) => {
              const groupItems = items.filter((item) => item.group === group.id)
              if (groupItems.length === 0) return null
              return (
                <div key={group.id}>
                  <div className="mb-1.5 px-1 text-[9px] font-medium uppercase tracking-[0.14em] text-muted/70 dark:text-white/20">
                    {settings.language === 'ur' ? group.labelUr : group.label}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {groupItems.map((item) => {
                      const Icon = item.icon
                      const active = isNavActive(pathname, item.to)
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          onClick={onClose}
                          className={[
                            'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[12.5px] font-medium transition-colors',
                            active
                              ? 'border-orange-400/30 bg-orange-500/[0.09] text-orange-600 dark:border-orange-400/20 dark:text-orange-300'
                              : 'border-line/70 bg-fg/[0.015] text-fg/80 hover:border-orange-400/30 hover:bg-orange-500/[0.04] dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-white/70',
                          ].join(' ')}
                        >
                          <Icon size={16} className={active ? 'text-orange-500 dark:text-orange-300' : 'text-muted dark:text-white/40'} />
                          <span className="truncate">{labelFor(item, settings.language)}</span>
                        </NavLink>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* session */}
        <section className="rounded-2xl border border-line/70 bg-fg/[0.015] p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users size={14} className="text-muted dark:text-white/40" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted dark:text-white/40">
                Session
              </span>
            </div>
            <span className="truncate text-[11px] font-medium text-fg/70 dark:text-white/50">{userName}</span>
          </div>
          <RoleSwitch
            role={role}
            onChange={(next) => {
              onClose()
              onSwitchRole(next)
            }}
            className="w-full [&>button]:flex-1"
          />
        </section>

        {/* shift */}
        <NavLink
          to="/shift"
          onClick={onClose}
          className="flex items-center gap-3 rounded-2xl border border-line/70 bg-fg/[0.015] p-3.5 transition-colors hover:border-emerald-400/40 dark:border-white/[0.06] dark:bg-white/[0.02]"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
            <Wallet size={17} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-[12.5px] font-semibold text-fg">
              {shiftOpen ? 'Shift open' : 'No open shift'}
              <span
                className={[
                  'h-1.5 w-1.5 rounded-full',
                  shiftOpen ? 'bg-emerald-400 shadow-[0_0_6px_1px_rgba(16,185,129,0.6)]' : 'bg-amber-400/80',
                ].join(' ')}
              />
            </span>
            <span className="mt-0.5 block truncate text-[11px] text-muted dark:text-white/40">
              {shiftOpen
                ? `${shiftCashierName ?? 'Cashier'} · ${formatRs(openShift?.openingCash ?? 0)} opening`
                : 'Open a shift to start taking cash'}
            </span>
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted/70 dark:text-white/30">
            Manage
          </span>
        </NavLink>

        {/* preferences */}
        <section className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex items-center gap-2.5 rounded-xl border border-line/70 bg-fg/[0.015] px-3 py-3 text-left transition-colors hover:border-orange-400/40 dark:border-white/[0.06] dark:bg-white/[0.02]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-500 dark:text-orange-300">
              {dark ? <Moon size={15} /> : <Sun size={15} />}
            </span>
            <span>
              <span className="block text-[11.5px] font-semibold text-fg">{dark ? 'Dark mode' : 'Light mode'}</span>
              <span className="block text-[10px] text-muted dark:text-white/35">Tap to switch</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleLanguage}
            className="flex items-center gap-2.5 rounded-xl border border-line/70 bg-fg/[0.015] px-3 py-3 text-left transition-colors hover:border-orange-400/40 dark:border-white/[0.06] dark:bg-white/[0.02]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-[13px] leading-[2] text-amber-600 dark:text-amber-300" style={{ fontFamily: URDU_FONT }} dir="rtl">
              ع
            </span>
            <span>
              <span className="block text-[11.5px] font-semibold text-fg">
                {settings.language === 'ur' ? 'اردو' : 'English'}
              </span>
              <span className="block text-[10px] text-muted dark:text-white/35">
                {settings.language === 'ur' ? 'Switch to English' : 'اردو میں دیکھیں'}
              </span>
            </span>
          </button>
        </section>

        {/* reset */}
        <button
          type="button"
          onClick={() => {
            onClose()
            onReset()
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/[0.05] px-3 py-2.5 text-[11.5px] font-semibold text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-300"
        >
          <RotateCcw size={13} />
          Reset demo data
        </button>
        <p className="px-2 text-center text-[10px] leading-relaxed text-muted/70 dark:text-white/20">
          TikkaPOS v{APP_VERSION} · frontend demo · data stored locally on this device
        </p>
      </div>
    </Sheet>
  )
}
