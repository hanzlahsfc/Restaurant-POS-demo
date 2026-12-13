import {
  Suspense,
  useEffect,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import type { Role } from '../../lib/types'
import { Toaster, toast } from '../ui'
import Header from './Header'
import MobileNav from './MobileNav'
import MoreSheet from './MoreSheet'
import ResetDemoDialog from './ResetDemoDialog'
import Sidebar from './Sidebar'
import { useShell } from './shellBridge'
import { prefetchRoute } from './routeModules'
import { APP_VERSION } from './version'

const SIDEBAR_KEY = 'tikkapos:sidebar-collapsed'
const URDU_FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap'

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === '1'
  } catch {
    return false
  }
}

/** Lightweight in-place skeleton: the shell stays interactive while a chunk loads. */
function RouteFallback() {
  return (
    <div className="w-full animate-pulse space-y-4" role="status" aria-label="Loading page">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-lg bg-fg/[0.06] dark:bg-white/[0.05]" />
        <div className="h-3.5 w-72 max-w-[70%] rounded bg-fg/[0.04] dark:bg-white/[0.035]" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 rounded-2xl border border-line/60 bg-fg/[0.025] dark:border-white/[0.05] dark:bg-white/[0.02]"
          />
        ))}
      </div>
      <div className="h-64 rounded-2xl border border-line/60 bg-fg/[0.025] dark:border-white/[0.05] dark:bg-white/[0.02]" />
    </div>
  )
}

/** Delegated nav prefetch: hover, focus or touch on any internal link warms its chunk. */
function handlePrefetch(event: SyntheticEvent) {
  const target = event.target as Element | null
  const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null
  if (!anchor) return
  const href = anchor.getAttribute('href') ?? ''
  if (href.startsWith('#/')) prefetchRoute(href.slice(1))
  else if (href.startsWith('/')) prefetchRoute(href)
}

export default function AppShell({ children }: { children?: ReactNode }) {
  const {
    role,
    userName,
    settings,
    openShift,
    shiftCashierName,
    switchRole,
    updateSettings,
    resetDemo,
  } = useShell()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [moreOpen, setMoreOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  /* Keep <html> in sync with the persisted theme + language. */
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', settings.theme === 'dark')
    root.style.colorScheme = settings.theme
    root.lang = settings.language === 'ur' ? 'ur-PK' : 'en'
  }, [settings.theme, settings.language])

  /* Make sure the Nastaliq face is available even before the global CSS lands. */
  useEffect(() => {
    const id = 'tikkapos-urdu-font'
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = URDU_FONT_HREF
    document.head.appendChild(link)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])

  function toggleCollapsed() {
    setCollapsed((current) => {
      const next = !current
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0')
      } catch {
        /* storage unavailable */
      }
      return next
    })
  }

  function handleSwitchRole(next: Role) {
    if (next === role) return
    switchRole(next)
    navigate(next === 'owner' ? '/dashboard' : '/pos')
    toast(next === 'owner' ? 'Owner mode — full dashboard unlocked' : 'Cashier mode — counter & orders only', 'info')
  }

  function handleToggleTheme() {
    const next = settings.theme === 'dark' ? 'light' : 'dark'
    document.documentElement.classList.toggle('dark', next === 'dark')
    document.documentElement.style.colorScheme = next
    updateSettings({ theme: next })
  }

  function handleToggleLanguage() {
    updateSettings({ language: settings.language === 'en' ? 'ur' : 'en' })
  }

  function handleReset() {
    resetDemo()
    setResetOpen(false)
    navigate('/dashboard')
    toast('Demo data restored to a fresh day', 'success')
  }

  return (
    <div
      className="relative min-h-dvh bg-canvas text-fg"
      onMouseOver={handlePrefetch}
      onFocus={handlePrefetch}
      onTouchStart={handlePrefetch}
    >
      {/* ambient scene */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
        <div
          className="absolute -top-40 right-[-10%] h-[34rem] w-[34rem] rounded-full opacity-60 blur-3xl dark:opacity-50"
          style={{ background: 'radial-gradient(circle, rgba(249,115,22,0.13), transparent 65%)' }}
        />
        <div
          className="absolute bottom-[-16rem] left-[10%] h-[30rem] w-[30rem] rounded-full opacity-50 blur-3xl dark:opacity-40"
          style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.1), transparent 65%)' }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.35),transparent_30%)] dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.015),transparent_30%)]" />
      </div>

      <Sidebar
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        role={role}
        settings={settings}
        userName={userName}
        openShift={openShift}
        shiftCashierName={shiftCashierName}
      />

      <div
        className={[
          'relative z-10 flex min-h-dvh flex-col transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          collapsed ? 'lg:pl-[84px]' : 'lg:pl-[272px]',
        ].join(' ')}
      >
        <Header
          settings={settings}
          role={role}
          userName={userName}
          openShift={openShift}
          shiftCashierName={shiftCashierName}
          onSwitchRole={handleSwitchRole}
          onToggleTheme={handleToggleTheme}
          onToggleLanguage={handleToggleLanguage}
          onReset={() => setResetOpen(true)}
        />

        <main className="relative mx-auto w-full max-w-[1680px] flex-1 px-3 pb-28 pt-4 sm:px-5 lg:px-7 lg:pb-10 lg:pt-6">
          <div className="w-full">
            <Suspense fallback={<RouteFallback />}>{children ?? <Outlet />}</Suspense>
          </div>
        </main>

        <footer className="relative z-10 hidden items-center justify-between gap-3 border-t border-line/60 px-7 py-4 text-[10px] text-muted/70 lg:flex dark:border-white/[0.05] dark:text-white/25">
          <span>
            TikkaPOS · {settings.storeName} · demo build · v{APP_VERSION}
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-emerald-400" />
            Local demo data · no live sync
          </span>
        </footer>
      </div>

      <MobileNav role={role} language={settings.language} onOpenMore={() => setMoreOpen(true)} />

      <MoreSheet
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        role={role}
        settings={settings}
        userName={userName}
        openShift={openShift}
        shiftCashierName={shiftCashierName}
        onSwitchRole={handleSwitchRole}
        onToggleTheme={handleToggleTheme}
        onToggleLanguage={handleToggleLanguage}
        onReset={() => setResetOpen(true)}
      />

      <ResetDemoDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleReset}
      />

      <Toaster />
    </div>
  )
}
