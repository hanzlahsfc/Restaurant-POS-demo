import { useEffect, useState } from 'react'
import { Check, Flame, ReceiptText, RotateCcw, Save } from 'lucide-react'
import { Badge, Button, Card, Input, inputBaseClass, toast } from '../../components/ui'
import { useStore } from '../../lib/store'
import { formatPKR } from '../../lib/format'
import type { Settings } from '../../lib/types'

interface ProfileDraft {
  storeName: string
  storeNameUr: string
  tagline: string
  address: string
  receiptFooter: string
}

function toDraft(settings: Settings): ProfileDraft {
  return {
    storeName: settings.storeName,
    storeNameUr: settings.storeNameUr,
    tagline: settings.tagline,
    address: settings.address,
    receiptFooter: settings.receiptFooter,
  }
}

function Divider() {
  return <div aria-hidden className="my-2.5 border-t border-dashed border-[#ddcbb6]" />
}

/**
 * Shop identity editor with a paper receipt that updates as you type.
 * Names / tagline / address / footer are stored in settings and printed by
 * the receipt + KOT layer.
 */
export function ShopProfileCard() {
  const settings = useStore((s) => s.settings)
  const updateSettings = useStore((s) => s.updateSettings)

  const [draft, setDraft] = useState<ProfileDraft>(() => toDraft(settings))

  const {
    storeName: savedName,
    storeNameUr: savedNameUr,
    tagline: savedTagline,
    address: savedAddress,
    receiptFooter: savedFooter,
  } = settings

  /* Pick up external changes (reset demo, another tab) without clobbering typing. */
  useEffect(() => {
    setDraft({
      storeName: savedName,
      storeNameUr: savedNameUr,
      tagline: savedTagline,
      address: savedAddress,
      receiptFooter: savedFooter,
    })
  }, [savedName, savedNameUr, savedTagline, savedAddress, savedFooter])

  const dirty =
    draft.storeName.trim() !== savedName ||
    draft.storeNameUr.trim() !== savedNameUr ||
    draft.tagline.trim() !== savedTagline ||
    draft.address.trim() !== savedAddress ||
    draft.receiptFooter.trim() !== savedFooter

  const canSave = dirty && draft.storeName.trim().length > 0

  function update<K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function save() {
    if (!draft.storeName.trim()) {
      toast('Shop name is required', 'error')
      return
    }
    updateSettings({
      storeName: draft.storeName.trim(),
      storeNameUr: draft.storeNameUr.trim(),
      tagline: draft.tagline.trim(),
      address: draft.address.trim(),
      receiptFooter: draft.receiptFooter.trim(),
    })
    toast('Shop profile saved — new receipts will use it', 'success')
  }

  function revert() {
    setDraft(toDraft(settings))
    toast('Changes discarded', 'info')
  }

  const sampleSubtotal = 1600
  const sampleTax = Math.round((sampleSubtotal * settings.taxRate) / 100)
  const sampleTotal = sampleSubtotal + sampleTax

  return (
    <div className="grid gap-4 xl:grid-cols-5">
      {/* ---------------------------------------------------------------- */}
      {/* Form                                                              */}
      {/* ---------------------------------------------------------------- */}
      <Card className="xl:col-span-3">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/60 pb-4">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
              <Flame className="h-4 w-4 text-orange-500" aria-hidden />
              Shop profile
            </h2>
            <p className="mt-1 text-xs text-muted">
              Printed at the top of every receipt and kitchen ticket.
            </p>
          </div>
          {dirty ? (
            <Badge tone="amber" dot>
              Unsaved changes
            </Badge>
          ) : (
            <Badge tone="green" dot>
              In sync
            </Badge>
          )}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Input
            label="Shop name (English)"
            value={draft.storeName}
            onChange={(e) => update('storeName', e.target.value)}
            placeholder="New Punjab Tikka Shop"
            maxLength={40}
          />
          <div className="[&_input]:h-12">
            <Input
              label="Urdu name · اردو نام"
              value={draft.storeNameUr}
              onChange={(e) => update('storeNameUr', e.target.value)}
              placeholder="نیو پنجاب تکہ شاپ"
              dir="rtl"
              lang="ur"
              className="font-urdu text-right text-base"
              maxLength={60}
            />
          </div>
          <Input
            label="Tagline"
            value={draft.tagline}
            onChange={(e) => update('tagline', e.target.value)}
            placeholder="جو نام ہے اعتماد کا"
            maxLength={60}
          />
          <Input
            label="Address"
            value={draft.address}
            onChange={(e) => update('address', e.target.value)}
            placeholder="Lahore"
            maxLength={80}
          />
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted">
              Receipt footer
            </label>
            <textarea
              value={draft.receiptFooter}
              onChange={(e) => update('receiptFooter', e.target.value)}
              rows={2}
              maxLength={140}
              placeholder="Shukriya! Phir tashreef layein."
              className={`${inputBaseClass} h-auto min-h-[68px] resize-y py-2.5`}
            />
            <p className="mt-1.5 text-[11px] text-muted">
              A short thank-you line at the bottom of the bill. {draft.receiptFooter.length}/140
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4">
          <p className="text-[11px] text-muted">
            Changes are local to this demo device.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={RotateCcw}
              onClick={revert}
              disabled={!dirty}
            >
              Discard
            </Button>
            <Button size="sm" icon={dirty ? Save : Check} onClick={save} disabled={!canSave}>
              {dirty ? 'Save profile' : 'All changes saved'}
            </Button>
          </div>
        </div>
      </Card>

      {/* ---------------------------------------------------------------- */}
      {/* Live receipt preview                                              */}
      {/* ---------------------------------------------------------------- */}
      <Card flush className="relative overflow-hidden xl:col-span-2">
        <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-4 sm:px-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-fg">
            <ReceiptText className="h-4 w-4 text-orange-500" aria-hidden />
            Receipt preview
          </h2>
          <Badge tone="orange" dot>
            Live
          </Badge>
        </div>

        <div className="px-4 pb-5 sm:px-5">
          <div className="relative mx-auto max-w-[19rem] rounded-md bg-[#fffcf4] px-5 py-6 text-[#2a2119] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.55)] ring-1 ring-black/10">
            {/* soft paper fold highlight */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-14 rounded-t-md bg-gradient-to-b from-white/70 to-transparent"
            />

            <div className="relative flex flex-col items-center text-center">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-sm">
                <Flame className="h-5 w-5" aria-hidden />
              </span>
              <p className="mt-2 text-[15px] font-extrabold uppercase leading-tight tracking-[0.08em]">
                {draft.storeName.trim() || 'Your shop name'}
              </p>
              <p className="font-urdu mt-1 text-lg leading-[2] text-[#3b2c20]" dir="rtl">
                {draft.storeNameUr.trim() || 'اردو نام'}
              </p>
              <p className="mt-0.5 text-[10px] italic text-[#876a4f]">
                {draft.tagline.trim() ? `— ${draft.tagline.trim()} —` : '— tagline —'}
              </p>
              <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#8a7562]">
                {draft.address.trim() || 'Address'}
              </p>
            </div>

            <Divider />

            <div className="flex items-center justify-between text-[10px] font-medium text-[#5f4c3b]">
              <span className="font-mono tracking-wide">NP-10482</span>
              <span>Table F2 · Dine-in</span>
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[9px] text-[#9b8672]">
              <span>12 Dec 2026 · 8:42 PM</span>
              <span>Cashier: Ali Raza</span>
            </div>

            <Divider />

            <div className="space-y-1 text-[10px]">
              <div className="flex justify-between gap-2">
                <span>Chicken Karahi × 1</span>
                <span className="font-mono">{formatPKR(1600)}</span>
              </div>
              <div className="flex justify-between gap-2 text-[#6f5a46]">
                <span>Sada Naan × 2</span>
                <span className="font-mono">{formatPKR(60)}</span>
              </div>
            </div>

            <Divider />

            <div className="space-y-0.5 text-[10px]">
              <div className="flex justify-between text-[#6f5a46]">
                <span>Subtotal</span>
                <span className="font-mono">{formatPKR(sampleSubtotal)}</span>
              </div>
              {settings.taxRate > 0 && (
                <div className="flex justify-between text-[#6f5a46]">
                  <span>Tax ({settings.taxRate}%)</span>
                  <span className="font-mono">{formatPKR(sampleTax)}</span>
                </div>
              )}
              <div className="mt-1 flex justify-between border-t border-[#2a2119]/70 pt-1 text-[11px] font-bold">
                <span>TOTAL</span>
                <span className="font-mono">{formatPKR(sampleTotal)}</span>
              </div>
            </div>

            <Divider />

            <p className="text-center text-[9px] leading-relaxed text-[#6f5a46]">
              {draft.receiptFooter.trim() || 'Shukriya! Phir tashreef layein.'}
            </p>
            <p className="mt-1.5 text-center font-mono text-[8px] tracking-[0.28em] text-[#a08b76]">
              || || ||| || |||| ||| ||
            </p>
          </div>
          <p className="mt-3 text-center text-[10px] text-muted">
            Sample bill · updates as you type
          </p>
        </div>
      </Card>
    </div>
  )
}
