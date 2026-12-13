import { motion } from 'framer-motion'
import { LayoutGrid } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import type { Role } from '../../lib/types'
import { URDU_FONT } from './shellBridge'
import { isNavActive, mobileNavForRole, shortLabelFor } from './nav'

interface MobileNavProps {
  role: Role
  language: 'en' | 'ur'
  onOpenMore: () => void
}

export default function MobileNav({ role, language, onOpenMore }: MobileNavProps) {
  const { pathname } = useLocation()
  const items = mobileNavForRole(role)
  const moreActive = !items.some((item) => isNavActive(pathname, item.to))

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-canvas via-canvas/80 to-transparent dark:from-[#070a11] dark:via-[#070a11]/80" />
      <div className="relative mx-auto w-full max-w-lg px-3 pb-2">
        <div className="relative flex items-stretch gap-0.5 rounded-2xl border border-line/80 bg-surface/[0.92] p-1.5 shadow-[0_-8px_40px_-12px_rgba(2,6,23,0.35)] backdrop-blur-2xl dark:border-white/10 dark:bg-[#10141d]/95">
          <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-orange-400/50 to-transparent" />
          {items.map((item) => {
            const Icon = item.icon
            const active = isNavActive(pathname, item.to)
            const label = shortLabelFor(item, language)
            return (
              <NavLink
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className="relative flex flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5"
              >
                {active && (
                  <motion.span
                    layoutId="shell-mobile-active"
                    transition={{ type: 'spring', stiffness: 430, damping: 34 }}
                    className="absolute inset-0 rounded-xl border border-orange-400/20 bg-gradient-to-b from-orange-500/[0.14] to-orange-500/[0.04] shadow-[0_0_18px_-6px_rgba(249,115,22,0.55)]"
                  />
                )}
                <Icon
                  size={19}
                  strokeWidth={active ? 2.3 : 1.8}
                  className={[
                    'relative transition-colors',
                    active
                      ? 'text-orange-500 drop-shadow-[0_0_6px_rgba(249,115,22,0.45)] dark:text-orange-300'
                      : 'text-muted dark:text-white/45',
                  ].join(' ')}
                />
                <span
                  className={[
                    'relative max-w-full truncate text-[9.5px] font-semibold leading-[1.7] tracking-tight',
                    active ? 'text-orange-600 dark:text-orange-200' : 'text-muted dark:text-white/45',
                  ].join(' ')}
                  style={language === 'ur' ? { fontFamily: URDU_FONT } : undefined}
                  dir={language === 'ur' ? 'rtl' : undefined}
                >
                  {label}
                </span>
                {active && (
                  <span className="absolute -top-px left-1/2 h-0.5 w-5 -translate-x-1/2 rounded-full bg-orange-400 shadow-[0_0_10px_2px_rgba(249,115,22,0.6)]" />
                )}
              </NavLink>
            )
          })}

          <button
            type="button"
            onClick={onOpenMore}
            aria-label="More navigation"
            className="relative flex flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5"
          >
            {moreActive && (
              <motion.span
                layoutId="shell-mobile-active"
                transition={{ type: 'spring', stiffness: 430, damping: 34 }}
                className="absolute inset-0 rounded-xl border border-orange-400/20 bg-gradient-to-b from-orange-500/[0.14] to-orange-500/[0.04] shadow-[0_0_18px_-6px_rgba(249,115,22,0.55)]"
              />
            )}
            <span className="relative">
              <LayoutGrid
                size={19}
                strokeWidth={moreActive ? 2.3 : 1.8}
                className={moreActive ? 'text-orange-500 dark:text-orange-300' : 'text-muted dark:text-white/45'}
              />
              {!moreActive && (
                <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-orange-400/80" />
              )}
            </span>
            <span
              className={[
                'relative text-[9.5px] font-semibold leading-[1.7]',
                moreActive ? 'text-orange-600 dark:text-orange-200' : 'text-muted dark:text-white/45',
              ].join(' ')}
              style={language === 'ur' ? { fontFamily: URDU_FONT } : undefined}
              dir={language === 'ur' ? 'rtl' : undefined}
            >
              {language === 'ur' ? 'مزید' : 'More'}
            </span>
          </button>
        </div>
      </div>
    </nav>
  )
}
