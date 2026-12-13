/**
 * Printable A4 menu card — Agent 16.
 * Two columns, English + Urdu, shop name & tagline, no phone numbers.
 */

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer } from 'lucide-react'
import type { MenuCategory, MenuItem, MenuSettings } from './menuApi'
import { urduFor } from './menuApi'
import { Button, Modal } from './ui'
import './menu-print.css'

function money(n: number): string {
  return Math.round(n).toLocaleString('en-PK')
}

export function MenuSheet({
  categories,
  menu,
  settings,
}: {
  categories: MenuCategory[]
  menu: MenuItem[]
  settings: MenuSettings
}) {
  const groups = categories
    .map((category) => ({
      category,
      items: menu.filter((m) => m.categoryId === category.id && m.active),
    }))
    .filter((g) => g.items.length > 0)

  return (
    <div className="menu-sheet">
      <header className="mp-head">
        <div className="mp-overline">Fry &middot; BBQ &middot; Karahi &middot; Tandoor</div>
        <h1 className="mp-shop">{settings.storeName}</h1>
        <div className="mp-shop-ur" dir="rtl">
          {settings.storeNameUr}
        </div>
        <div className="mp-tagline" dir="rtl">
          {settings.tagline}
        </div>
        <div className="mp-rule">
          <span>Family Hall &middot; Home Delivery</span>
        </div>
      </header>

      <div className="mp-columns">
        {groups.map(({ category, items }) => (
          <section className="mp-cat" key={category.id}>
            <div className="mp-cat-head">
              <span className="mp-cat-en">{category.name}</span>
              <span className="mp-cat-ur" dir="rtl">
                {category.nameUr}
              </span>
            </div>
            {items.map((item) => (
              <div className="mp-item" key={item.id}>
                <div className="mp-names">
                  <span className="mp-en">{item.name}</span>
                  {urduFor(item) ? (
                    <span className="mp-ur" dir="rtl">
                      {urduFor(item)}
                    </span>
                  ) : null}
                </div>
                <span className="mp-dots" />
                <span className="mp-price">
                  <small>Rs</small>
                  {money(item.price)}
                </span>
              </div>
            ))}
          </section>
        ))}
      </div>

      <footer className="mp-foot">
        <span>Family Hall available &middot; Home delivery</span>
        <span>Prices in PKR &middot; Subject to availability</span>
        <span className="mp-brand">TikkaPOS</span>
      </footer>
    </div>
  )
}

export function MenuPrintPreview({
  open,
  onClose,
  categories,
  menu,
  settings,
}: {
  open: boolean
  onClose: () => void
  categories: MenuCategory[]
  menu: MenuItem[]
  settings: MenuSettings
}) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.52)

  useEffect(() => {
    if (!open) return
    const measure = () => {
      const width = boxRef.current?.clientWidth || 0
      if (width > 0) setScale(Math.min(1, width / 794))
    }
    measure()
    const ro = new ResizeObserver(measure)
    if (boxRef.current) ro.observe(boxRef.current)
    return () => ro.disconnect()
  }, [open])

  const sheet = <MenuSheet categories={categories} menu={menu} settings={settings} />

  return (
    <>
      {open
        ? createPortal(
            <div className="menu-print-root">{sheet}</div>,
            document.body,
          )
        : null}

      <Modal
        open={open}
        onClose={onClose}
        title="Menu card"
        urdu="مینو کارڈ"
        subtitle="A4 · two columns · English + Urdu"
        size="xl"
        footer={
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted">
              A4 portrait · only available items · English and Urdu names.
            </p>
            <Button onClick={() => window.print()} className="shrink-0">
              <Printer size={16} /> Print menu card
            </Button>
          </div>
        }
      >
        <div ref={boxRef} className="w-full overflow-hidden rounded-xl border border-line/70 bg-[#fdfaf3]">
          <div
            style={{
              width: 794,
              height: 1123 * scale,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            {sheet}
          </div>
        </div>
      </Modal>
    </>
  )
}
