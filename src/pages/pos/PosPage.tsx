/**
 * Restaurant point of sale — order setup, menu, ticket, KOT and payments.
 * Agent 2 owns everything under src/pages/pos.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Banknote,
  ChefHat,
  ReceiptText,
  Split,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react'
import type { CategoryId, Kot, MenuItem, Order, OrderLine, Payment } from '../../lib/types'
import { useData, useStore } from '../../lib/store'
import { formatPKR } from '../../lib/format'
import { Button, Input, Modal, Sheet, toast } from '../../components/ui'
import { KotTicket, PrintPreviewModal, Receipt80 } from '../../print'
import { CartPanel } from './CartPanel'
import { MenuPanel } from './MenuPanel'
import { OrderSetup, TablePicker } from './OrderSetup'
import { PayModal } from './PayModal'
import { defaultSetup, setupFromOrder, type PosSetup } from './posTypes'

export default function PosPage() {
  const data = useData()
  const { menu, categories, tables, orders, riders, settings } = data

  const createOrder = useStore((state) => state.createOrder)
  const addLines = useStore((state) => state.addLines)
  const setLineQty = useStore((state) => state.setLineQty)
  const sendKot = useStore((state) => state.sendKot)
  const updateOrder = useStore((state) => state.updateOrder)
  const settleOrder = useStore((state) => state.settleOrder)
  const openDrawer = useStore((state) => state.openDrawer)

  const [params, setParams] = useSearchParams()
  const [orderId, setOrderId] = useState<string | null>(null)
  const [setup, setSetup] = useState<PosSetup>(() => defaultSetup())
  const [category, setCategory] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [tableOpen, setTableOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerNote, setDrawerNote] = useState('')
  const [pendingItem, setPendingItem] = useState<MenuItem | null>(null)
  const [kotPreview, setKotPreview] = useState<{ order: Order; kot: import('../../lib/types').Kot } | null>(
    null,
  )
  const [receipt, setReceipt] = useState<Order | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const payRef = useRef<() => void>(() => {})

  const order = useMemo(() => {
    if (!orderId) return null
    return orders.find((candidate) => candidate.id === orderId && candidate.status === 'open') ?? null
  }, [orders, orderId])

  const selectedTable = tables.find((table) => table.id === setup.tableId)
  const rider = riders.find((candidate) => candidate.id === setup.riderId)
  const context = order
    ? order.type === 'dine-in'
      ? `${tables.find((table) => table.id === order.tableId)?.name ?? 'Table'} · ${
          tables.find((table) => table.id === order.tableId)?.area ?? 'Dine-in'
        } · ${order.guests ?? setup.guests} guests`
      : order.type === 'delivery'
        ? `Delivery · ${order.customer?.name || 'customer pending'}${
            riders.find((r) => r.id === order.riderId)
              ? ` · ${riders.find((r) => r.id === order.riderId)?.name}`
              : ''
          }`
        : 'Takeaway · counter'
    : setup.type === 'dine-in'
      ? selectedTable
        ? `${selectedTable.name} · ${selectedTable.area} · ${setup.guests} guests`
        : `Dine-in · pick a table · ${setup.guests} guests`
      : setup.type === 'delivery'
        ? `Delivery · ${setup.customer.name || 'new customer'}${
            rider ? ` · ${rider.name}` : ''
          }`
        : 'Takeaway · counter'

  /* ---------------------------------------------------------------- */
  /* URL: continue an open bill                                        */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    const requested = params.get('order')
    if (!requested || requested === orderId) return
    const found = orders.find((candidate) => candidate.id === requested)
    if (!found) {
      toast('That order could not be found', 'error')
      return
    }
    if (found.status !== 'open') {
      toast(`${found.orderNo} is already settled — start a new bill`, 'warning')
      return
    }
    setOrderId(found.id)
    setSetup(setupFromOrder(found))
    setQuery('')
  }, [params, orders, orderId])

  /* ---------------------------------------------------------------- */
  /* Setup sync                                                        */
  /* ---------------------------------------------------------------- */

  const patchOrder = (next: PosSetup) => {
    if (!order) return
    updateOrder(order.id, {
      type: next.type,
      tableId: next.type === 'dine-in' ? next.tableId : undefined,
      guests: next.type === 'dine-in' ? next.guests : undefined,
      customer:
        next.type === 'delivery'
          ? {
              name: next.customer.name,
              phone: next.customer.phone,
              address: next.customer.address,
            }
          : undefined,
      riderId: next.type === 'delivery' ? next.riderId : undefined,
      deliveryCharge: next.type === 'delivery' ? settings.deliveryCharge : 0,
    })
  }

  const handleSetupChange = (patch: Partial<PosSetup>) => {
    const next = { ...setup, ...patch }
    setSetup(next)
    patchOrder(next)
  }

  const cleanCustomer = () => ({
    name: setup.customer.name.trim(),
    phone: setup.customer.phone.trim(),
    address: (setup.customer.address ?? '').trim(),
  })

  const ensureOrder = (override?: Partial<PosSetup>): Order | null => {
    if (order) return order
    const config = { ...setup, ...override }
    if (config.type === 'dine-in' && !config.tableId) {
      setTableOpen(true)
      toast('Pick a table to open this bill', 'warning')
      return null
    }
    const created = createOrder({
      type: config.type,
      tableId: config.type === 'dine-in' ? config.tableId : undefined,
      guests: config.type === 'dine-in' ? config.guests : undefined,
      customer:
        config.type === 'delivery'
          ? {
              name: config.customer.name.trim(),
              phone: config.customer.phone.trim(),
              address: (config.customer.address ?? '').trim(),
            }
          : undefined,
      riderId: config.type === 'delivery' ? config.riderId : undefined,
    })
    setOrderId(created.id)
    setParams({ order: created.id }, { replace: true })
    return created
  }

  const addItem = (item: MenuItem, override?: Partial<PosSetup>) => {
    const config = { ...setup, ...override }
    if (!order && config.type === 'dine-in' && !config.tableId) {
      setPendingItem(item)
      setTableOpen(true)
      toast('Pick a table to start the bill', 'warning')
      return
    }
    const target = ensureOrder(override)
    if (!target) return
    addLines(target.id, [{ itemId: item.id, qty: 1 }])
  }

  const handleAddItem = (item: MenuItem) => {
    if (!item.active) {
      toast(`${item.name} is unavailable today`, 'warning')
      return
    }
    addItem(item)
  }

  const handleTableSelect = (table: (typeof tables)[number]) => {
    const next = { ...setup, tableId: table.id }
    setSetup(next)
    patchOrder(next)
    if (pendingItem) {
      const item = pendingItem
      setPendingItem(null)
      addItem(item, { tableId: table.id })
      toast(`${item.name} added to ${table.name}`, 'success')
    }
  }

  /* ---------------------------------------------------------------- */
  /* Ticket actions                                                    */
  /* ---------------------------------------------------------------- */

  const handleQty = (line: OrderLine, qty: number) => {
    if (!order) return
    if (line.kotNo != null && qty < line.qty) {
      toast('Already sent to kitchen — increase instead, or void with owner PIN', 'warning')
      return
    }
    setLineQty(order.id, line.id, qty)
  }

  const handleNote = (line: OrderLine, note: string) => {
    if (!order) return
    updateOrder(order.id, {
      lines: order.lines.map((candidate) =>
        candidate.id === line.id ? { ...candidate, note: note || undefined } : candidate,
      ),
    })
    if (note) toast(`Note saved · “${note}”`, 'info')
  }

  const handleDiscount = (value: number) => {
    if (!order) return
    updateOrder(order.id, { discount: value })
  }

  const handleSend = () => {
    const target = order ?? ensureOrder()
    if (!target) return
    const kot = sendKot(target.id)
    if (!kot) {
      toast('No new items to send — everything is already in the kitchen', 'info')
      return
    }
    const updated =
      useStore.getState().orders.find((candidate) => candidate.id === target.id) ?? target
    setKotPreview({ order: updated, kot })
    setMobileOpen(false)
    toast(`KOT #${kot.no} sent to kitchen`, 'success')
  }

  const resetTicket = (type = setup.type) => {
    setOrderId(null)
    setSetup(defaultSetup(type))
    setPendingItem(null)
    setMobileOpen(false)
    setQuery('')
    setCategory('all')
    setParams({}, { replace: true })
  }

  const handleHold = () => {
    if (!order) return
    const table = tables.find((candidate) => candidate.id === order.tableId)
    toast(
      `${order.orderNo} held open${table ? ` on ${table.name}` : ''} — ${formatPKR(order.total)}`,
      'success',
    )
    resetTicket(order.type)
  }

  const handleNew = () => {
    if (order) toast(`${order.orderNo} left open — resume it from Tables or Orders`, 'info')
    resetTicket(order?.type ?? setup.type)
  }

  const validateForPay = (): boolean => {
    if (!order || order.lines.length === 0) {
      toast('Add at least one dish before taking payment', 'warning')
      return false
    }
    if (order.type === 'dine-in' && !order.tableId) {
      setTableOpen(true)
      toast('Pick a table for this dine-in bill', 'warning')
      return false
    }
    if (order.type === 'delivery') {
      if (!order.customer?.name?.trim() || !order.customer?.phone?.trim()) {
        toast('Delivery needs a customer name and phone', 'error')
        return false
      }
    }
    return true
  }

  const handlePay = () => {
    if (!validateForPay()) return
    setPayOpen(true)
  }
  payRef.current = handlePay

  const handleSettle = (payments: Payment[], hasCash: boolean) => {
    if (!order) return
    const latest =
      useStore.getState().orders.find((candidate) => candidate.id === order.id) ?? order
    if (latest.lines.some((line) => line.kotNo == null)) {
      sendKot(order.id)
    }
    const paid = settleOrder(order.id, payments)
    setPayOpen(false)
    setMobileOpen(false)
    setKotPreview(null)
    setReceipt(paid)
    if (hasCash) toast('Cash drawer opened', 'success')
    toast(`${paid.orderNo} settled · ${formatPKR(paid.total)}`, 'success')
  }

  const closeReceipt = () => {
    const type = receipt?.type ?? setup.type
    setReceipt(null)
    resetTicket(type)
  }

  const submitDrawer = () => {
    openDrawer(drawerNote.trim() || 'Manual open')
    setDrawerOpen(false)
    setDrawerNote('')
    toast('Cash drawer opened', 'success')
  }

  /* ---------------------------------------------------------------- */
  /* Keyboard                                                          */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'F2') {
        event.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      } else if (event.key === 'F4') {
        event.preventDefault()
        payRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const drawerQuickNotes = ['Change for counter', 'Float top-up', 'Customer refund', 'Bank drop']

  const cart = (
    <CartPanel
      order={order}
      context={context}
      type={order?.type ?? setup.type}
      taxRate={settings.taxRate}
      onQty={handleQty}
      onNote={handleNote}
      onDiscount={handleDiscount}
      onSend={handleSend}
      onHold={handleHold}
      onPay={handlePay}
      onDrawer={() => setDrawerOpen(true)}
      className="lg:max-h-[calc(100dvh-7.5rem)]"
    />
  )

  return (
    <div className="flex flex-col gap-3 pb-32 lg:pb-2">
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-[0_8px_22px_-10px_rgba(249,115,22,0.9)]">
            <UtensilsCrossed className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h1 className="text-base font-semibold leading-tight tracking-tight text-fg">
              Point of Sale
            </h1>
            <p className="text-[11px] text-muted">
              {orders.filter((candidate) => candidate.status === 'open').length} open bill
              {orders.filter((candidate) => candidate.status === 'open').length === 1 ? '' : 's'} ·{' '}
              {formatPKR(
                orders
                  .filter((candidate) => candidate.status === 'open')
                  .reduce((sum, candidate) => sum + candidate.total, 0),
              )}{' '}
              running
            </p>
          </div>
        </div>
        <div className="hidden items-center gap-2 text-[10px] text-muted sm:flex">
          <span className="inline-flex items-center gap-1 rounded-md border border-line/70 px-1.5 py-0.5">
            <kbd className="font-sans font-semibold">F2</kbd> search
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-line/70 px-1.5 py-0.5">
            <kbd className="font-sans font-semibold">F4</kbd> pay
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/[0.06] px-1.5 py-0.5 text-emerald-600 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Shift open
          </span>
        </div>
      </div>

      <OrderSetup
        setup={setup}
        order={order}
        tables={tables}
        orders={orders}
        riders={riders}
        deliveryCharge={settings.deliveryCharge}
        onChange={handleSetupChange}
        onOpenTables={() => setTableOpen(true)}
        onOpenDrawer={() => setDrawerOpen(true)}
        onNewOrder={handleNew}
      />

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_358px] 2xl:grid-cols-[minmax(0,1fr)_392px]">
        <MenuPanel
          categories={categories}
          menu={menu}
          activeCategory={category as never}
          onCategory={(id) => setCategory(id)}
          query={query}
          onQuery={setQuery}
          searchRef={searchRef}
          onAdd={handleAddItem}
        />
        <div className="sticky top-3 hidden lg:block">{cart}</div>
      </div>

      {/* mobile floating bill */}
      <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+74px)] z-40 lg:hidden">
        <div className="flex items-center gap-2 rounded-2xl border border-orange-500/30 bg-surface/95 p-1.5 shadow-[0_18px_50px_-12px_rgba(2,6,23,0.7)] backdrop-blur-xl dark:bg-[#12161f]/95">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition active:bg-fg/[0.05]"
          >
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-orange-500">
              <ReceiptText className="h-4 w-4" />
              {(order?.lines.length ?? 0) > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[9px] font-bold text-white">
                  {order?.lines.reduce((sum, line) => sum + line.qty, 0) ?? 0}
                </span>
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[10px] font-medium uppercase tracking-wider text-muted">
                {order ? `${order.orderNo} · view ticket` : 'Current ticket'}
              </span>
              <span className="block text-sm font-bold leading-tight tabular-nums text-fg">
                {formatPKR(order?.total ?? 0)}
              </span>
            </span>
          </button>
          <Button
            size="md"
            onClick={handlePay}
            disabled={!order || (order?.lines.length ?? 0) === 0}
            className="shrink-0 bg-gradient-to-b from-emerald-500 to-emerald-600 shadow-[0_10px_24px_-12px_rgba(16,185,129,0.9)] hover:from-emerald-400 hover:to-emerald-500"
            icon={<Banknote className="h-4 w-4" />}
          >
            Pay
          </Button>
        </div>
      </div>

      <Sheet
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        side="bottom"
        title={
          <span className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-orange-500" />
            {order ? `Ticket · ${order.orderNo}` : 'Current ticket'}
          </span>
        }
      >
        <div className="-mx-1">{cart}</div>
      </Sheet>

      <TablePicker
        open={tableOpen}
        onClose={() => setTableOpen(false)}
        tables={tables}
        orders={orders}
        selectedId={setup.tableId}
        currentOrderId={order?.id}
        onSelect={handleTableSelect}
      />

      <PayModal
        open={payOpen}
        order={order}
        onClose={() => setPayOpen(false)}
        onSettle={handleSettle}
      />

      <PrintPreviewModal
        open={Boolean(kotPreview)}
        onClose={() => setKotPreview(null)}
        title={
          <span className="flex items-center gap-2">
            <ChefHat className="h-4 w-4 text-orange-500" />
            KOT #{kotPreview?.kot.no ?? ''} · kitchen copy
          </span>
        }
        node={
          kotPreview ? (
            <KotTicket order={kotPreview.order} kot={kotPreview.kot} data={data} />
          ) : undefined
        }
      />

      <PrintPreviewModal
        open={Boolean(receipt)}
        onClose={closeReceipt}
        title={
          <span className="flex items-center gap-2">
            <Split className="h-4 w-4 text-emerald-500" />
            Receipt · {receipt?.orderNo ?? ''}
          </span>
        }
        node={receipt ? <Receipt80 order={receipt} data={data} /> : undefined}
      />

      <Modal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={
          <span className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-orange-500" />
            Open cash drawer
          </span>
        }
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="md" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button size="md" icon={<Wallet className="h-4 w-4" />} onClick={submitDrawer}>
              Open drawer
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-xs leading-relaxed text-muted">
            The drawer opens without a sale. Add a note so the shift report explains why — this is
            logged against the cashier.
          </p>
          <Input
            autoFocus
            label="Note"
            placeholder="e.g. change for counter"
            value={drawerNote}
            onChange={(event) => setDrawerNote(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submitDrawer()
            }}
            icon={<Wallet className="h-4 w-4" />}
          />
          <div className="flex flex-wrap gap-1.5">
            {drawerQuickNotes.map((note) => (
              <button
                key={note}
                type="button"
                onClick={() => setDrawerNote(note)}
                className="rounded-full border border-line/80 px-2.5 py-1 text-[10px] font-medium text-muted transition hover:border-orange-500/40 hover:text-orange-500"
              >
                {note}
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  )
}
