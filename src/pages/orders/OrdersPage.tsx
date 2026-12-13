import { useStore } from '../../lib/store'

const TITLE = 'Orders'

/** Placeholder — owned by another agent, kept minimal so the build stays green. */
export default function OrdersPage() {
  const storeName = useStore((s) => s.settings.storeName)
  return (
    <div className="p-6">
      <div className="rounded-2xl border border-line/80 bg-surface/70 p-6">
        <h1 className="text-xl font-semibold text-fg">Orders</h1>
        <p className="mt-1 text-sm text-muted">{storeName} — this screen is coming up.</p>
      </div>
    </div>
  )
}
