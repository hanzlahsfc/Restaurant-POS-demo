import { useEffect, useState, type ReactNode } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Check,
  ChefHat,
  Clock,
  Download,
  FileText,
  HelpCircle,
  LayoutDashboard,
  ReceiptText,
  RotateCcw,
  ShoppingBag,
  Smartphone,
  Split,
  Wallet,
  WifiOff,
  type LucideIcon,
} from 'lucide-react'
import { Badge, Button, Card, Modal, toast } from '../../components/ui'
import { useStore } from '../../lib/store'

/* ------------------------------------------------------------------ */
/* PWA install                                                         */
/* ------------------------------------------------------------------ */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

function readStandalone(): boolean {
  if (typeof window === 'undefined') return false
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true
  } catch {
    /* matchMedia unavailable */
  }
  return Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
}

export function InstallCard() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(readStandalone)
  const [helpOpen, setHelpOpen] = useState(false)

  useEffect(() => {
    function onPrompt(event: Event) {
      // Keep the browser's banner for our own button.
      event.preventDefault()
      setPromptEvent(event as BeforeInstallPromptEvent)
    }
    function onInstalled() {
      setInstalled(true)
      setPromptEvent(null)
      toast('TikkaPOS installed — launch it from your home screen', 'success')
    }

    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  async function install() {
    if (!promptEvent) {
      setHelpOpen(true)
      return
    }
    try {
      await promptEvent.prompt()
      const choice = await promptEvent.userChoice
      setPromptEvent(null)
      if (choice.outcome === 'accepted') {
        toast('Installing TikkaPOS…', 'success')
      } else {
        toast('Install dismissed — you can add it later', 'info')
      }
    } catch {
      setPromptEvent(null)
      toast('Install prompt unavailable — use the browser menu instead', 'warning')
    }
  }

  return (
    <Card glow className="overflow-hidden">
      <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-orange-500/10 blur-3xl" aria-hidden />

      <div className="relative flex items-start gap-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-[0_12px_28px_-12px_rgba(249,115,22,0.9)]">
          <Smartphone className="h-6 w-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h2 className="text-sm font-semibold text-fg">Install app</h2>
            <Badge tone="orange">PWA</Badge>
            {installed && (
              <Badge tone="green" dot>
                Installed
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Add TikkaPOS to your home screen for a full-screen till that keeps working when the
            internet drops. No app store, no updates to chase.
          </p>
        </div>
      </div>

      <div className="relative mt-3.5 flex flex-wrap gap-1.5">
        <span className="rounded-full border border-line/70 bg-surface/50 px-2.5 py-1 text-[10px] font-medium text-muted">
          Offline ready
        </span>
        <span className="rounded-full border border-line/70 bg-surface/50 px-2.5 py-1 text-[10px] font-medium text-muted">
          Full screen
        </span>
        <span className="rounded-full border border-line/70 bg-surface/50 px-2.5 py-1 text-[10px] font-medium text-muted">
          Home-screen icon
        </span>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        {installed ? (
          <Button variant="outline" size="sm" icon={Check} disabled>
            Installed on this device
          </Button>
        ) : (
          <Button
            size="sm"
            icon={Download}
            onClick={install}
            title={promptEvent ? 'Install TikkaPOS' : 'See install steps for this browser'}
          >
            Install app
          </Button>
        )}
        <Button variant="ghost" size="sm" icon={HelpCircle} onClick={() => setHelpOpen(true)}>
          Install steps
        </Button>
      </div>

      <p className="relative mt-3 text-[10px] leading-relaxed text-muted">
        Looks best on Chrome or Edge. On iPhone, use Safari&apos;s Share menu. Your demo data stays
        in this browser.
      </p>

      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Add TikkaPOS to your device"
        size="md"
      >
        <div className="space-y-4 text-sm">
          <InstallSteps
            title="Android · Chrome"
            steps={[
              'Open the browser menu (⋮) in the top-right.',
              'Tap “Add to Home screen” or “Install app”.',
              'Confirm — TikkaPOS opens full screen from your home screen.',
            ]}
          />
          <InstallSteps
            title="iPhone / iPad · Safari"
            steps={[
              'Tap the Share button at the bottom of Safari.',
              'Scroll and choose “Add to Home Screen”.',
              'Tap Add — the icon appears with your other apps.',
            ]}
          />
          <InstallSteps
            title="Desktop · Chrome or Edge"
            steps={[
              'Click the install icon in the address bar (monitor with an arrow).',
              'Or open the browser menu and choose “Install TikkaPOS”.',
              'Launch it like any other desktop app.',
            ]}
          />
          <p className="rounded-xl border border-line/70 bg-fg/[0.02] px-3 py-2.5 text-xs text-muted dark:bg-white/[0.03]">
            The demo store is already cached for offline use. Sales made offline are saved locally
            and stay on this device.
          </p>
        </div>
      </Modal>
    </Card>
  )
}

function InstallSteps({ title, steps }: { title: string; steps: string[] }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</p>
      <ol className="mt-1.5 space-y-1.5">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-2.5 text-xs leading-relaxed text-fg/85">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-orange-500/15 text-[9px] font-bold text-orange-600 dark:text-orange-300">
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* About                                                               */
/* ------------------------------------------------------------------ */

interface Feature {
  icon: LucideIcon
  title: string
  text: string
}

const FEATURES: Feature[] = [
  { icon: ShoppingBag, title: 'POS · dine-in, takeaway, delivery', text: 'Fast counter order taking with table and rider assignment.' },
  { icon: ChefHat, title: 'KOT tickets', text: 'Send courses to the kitchen with notes and ready status.' },
  { icon: Split, title: 'Split bills', text: 'Pay by cash, card, Easypaisa or JazzCash in one bill.' },
  { icon: ReceiptText, title: '80mm receipts', text: 'Barcode bills with reprint and kitchen copies.' },
  { icon: Wallet, title: 'Cash drawer log', text: 'Every sale, manual open, shift open and close recorded.' },
  { icon: Clock, title: 'Shifts', text: 'Opening float, expected cash and closing count.' },
  { icon: Boxes, title: 'Raw stock', text: 'Recipe-linked ingredients deducted automatically on sale.' },
  { icon: LayoutDashboard, title: 'Owner dashboard', text: 'Live sales, tables, riders and low-stock alerts.' },
  { icon: BarChart3, title: 'Analytics', text: 'Daily trends, hourly peaks, top items and margins.' },
  { icon: FileText, title: 'Reports', text: 'Daily, weekly and monthly summaries with exports.' },
  { icon: WifiOff, title: 'Offline PWA', text: 'Install once and keep billing through outages.' },
]

export function AboutCard() {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3 border-b border-line/60 pb-4">
        <div>
          <h2 className="text-sm font-semibold text-fg">About this demo</h2>
          <p className="mt-1 text-xs text-muted">
            Everything included in this restaurant till — no login, no setup.
          </p>
        </div>
        <Badge tone="gray">TikkaPOS · demo</Badge>
      </div>

      <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
        {FEATURES.map((feature) => {
          const Icon = feature.icon
          return (
            <div
              key={feature.title}
              className="flex gap-2.5 rounded-xl border border-line/60 bg-fg/[0.015] px-3 py-2.5 dark:bg-white/[0.02]"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 ring-1 ring-orange-500/15 dark:text-orange-300">
                <Icon className="h-3.5 w-3.5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold leading-snug text-fg">{feature.title}</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{feature.text}</p>
              </div>
            </div>
          )
        })}
      </div>

      <p className="mt-3.5 border-t border-line/60 pt-3 text-[10px] leading-relaxed text-muted">
        All data lives in this browser for the demo. Reset it any time from the danger zone below.
        Currency is PKR.
      </p>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Danger zone                                                         */
/* ------------------------------------------------------------------ */

export function DangerZone() {
  const resetDemo = useStore((s) => s.resetDemo)
  const [open, setOpen] = useState(false)

  function confirmReset() {
    resetDemo()
    setOpen(false)
    toast('Fresh demo day loaded — all screens reseeded', 'success')
  }

  return (
    <Card className="border-rose-500/25 bg-gradient-to-br from-rose-500/[0.06] via-surface/60 to-surface/60">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 ring-1 ring-rose-500/25 dark:text-rose-400">
            <AlertTriangle className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-sm font-semibold text-fg">Danger zone</h2>
              <Badge tone="red">Irreversible</Badge>
            </div>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
              Reset the demo back to a fresh day: seed menu, tables, riders, staff, stock and a new
              set of orders. Today&apos;s activity and edits are cleared.
            </p>
          </div>
        </div>
        <Button variant="danger" size="sm" icon={RotateCcw} onClick={() => setOpen(true)} className="shrink-0">
          Reset demo data
        </Button>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Reset demo data?"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" icon={RotateCcw} onClick={confirmReset}>
              Yes, reset demo
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-sm text-fg/85">
          <p>This will restore the demo to its starting state. Everything below is replaced:</p>
          <ul className="space-y-1.5 text-xs text-muted">
            <ResetLine>Orders, KOTs, voids and drawer events</ResetLine>
            <ResetLine>Shifts and cash counts</ResetLine>
            <ResetLine>Menu, stock levels and recipes</ResetLine>
            <ResetLine>Tables, riders, users and shop settings</ResetLine>
          </ul>
          <p className="rounded-xl border border-rose-500/25 bg-rose-500/[0.06] px-3 py-2.5 text-xs text-rose-600 dark:text-rose-300">
            This cannot be undone. Any orders in progress will be lost.
          </p>
        </div>
      </Modal>
    </Card>
  )
}

function ResetLine({ children }: { children: ReactNode }) {
  return (
    <li className="flex gap-2">
      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-rose-500/70" aria-hidden />
      <span>{children}</span>
    </li>
  )
}
