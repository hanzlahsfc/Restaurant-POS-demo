import { useEffect, useState } from 'react'
import { Check, Languages, Moon, Percent, Save, Sun, Truck } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  Input,
  SegmentedToggle,
  toast,
} from '../../components/ui'
import { useStore } from '../../lib/store'
import { formatPKR } from '../../lib/format'

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function toNumber(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/* ------------------------------------------------------------------ */
/* Tax + delivery                                                      */
/* ------------------------------------------------------------------ */

export function ChargesCard() {
  const settings = useStore((s) => s.settings)
  const updateSettings = useStore((s) => s.updateSettings)

  const [tax, setTax] = useState(String(settings.taxRate))
  const [delivery, setDelivery] = useState(String(settings.deliveryCharge))

  useEffect(() => setTax(String(settings.taxRate)), [settings.taxRate])
  useEffect(() => setDelivery(String(settings.deliveryCharge)), [settings.deliveryCharge])

  const taxValue = clamp(round2(toNumber(tax)), 0, 30)
  const deliveryValue = clamp(Math.round(toNumber(delivery)), 0, 5000)
  const taxValid = tax.trim() !== '' && toNumber(tax) >= 0 && toNumber(tax) <= 30
  const deliveryValid = delivery.trim() !== '' && toNumber(delivery) >= 0

  const dirty =
    taxValid &&
    deliveryValid &&
    (taxValue !== settings.taxRate || deliveryValue !== settings.deliveryCharge)

  function save() {
    if (!taxValid) {
      toast('Tax rate must be between 0 and 30%', 'error')
      return
    }
    if (!deliveryValid) {
      toast('Delivery charge cannot be negative', 'error')
      return
    }
    updateSettings({ taxRate: taxValue, deliveryCharge: deliveryValue })
    toast('Billing rules saved', 'success')
  }

  /* Illustrative Rs 2,000 order. */
  const sampleSubtotal = 2000
  const sampleTax = Math.round((sampleSubtotal * taxValue) / 100)
  const sampleTotal = sampleSubtotal + sampleTax + deliveryValue

  return (
    <Card>
      <div className="flex items-start justify-between gap-3 border-b border-line/60 pb-4">
        <div>
          <h2 className="text-sm font-semibold text-fg">Tax &amp; delivery</h2>
          <p className="mt-1 text-xs text-muted">
            Applied to new bills at the counter. Existing orders keep their totals.
          </p>
        </div>
        <Badge tone="gray">Billing</Badge>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <Input
            label="Tax rate"
            type="number"
            inputMode="decimal"
            min={0}
            max={30}
            step={0.5}
            value={tax}
            onChange={(e) => setTax(e.target.value)}
            trailing="%"
            icon={<Percent className="h-4 w-4" />}
            invalid={!taxValid}
            hint={taxValid ? 'After discount, before delivery.' : 'Enter 0–30%.'}
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {[0, 5, 16].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTax(String(preset))}
                className="rounded-full border border-line/80 px-2.5 py-1 text-[11px] font-medium text-muted transition hover:border-orange-500/40 hover:bg-orange-500/[0.07] hover:text-orange-600 dark:hover:text-orange-300"
              >
                {preset}%
              </button>
            ))}
          </div>
        </div>

        <Input
          label="Delivery charge"
          type="number"
          inputMode="numeric"
          min={0}
          step={10}
          value={delivery}
          onChange={(e) => setDelivery(e.target.value)}
          trailing="PKR"
          icon={<Truck className="h-4 w-4" />}
          invalid={!deliveryValid}
          hint="Charged on delivery orders only."
        />
      </div>

      <div className="mt-4 rounded-xl border border-line/70 bg-gradient-to-br from-orange-500/[0.07] via-amber-500/[0.04] to-transparent p-3.5">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            Sample bill
          </p>
          <span className="text-[10px] text-muted">Rs 2,000 food · delivery</span>
        </div>
        <div className="mt-2 space-y-1 text-xs">
          <div className="flex justify-between text-muted">
            <span>Subtotal</span>
            <span className="font-mono text-fg/80">{formatPKR(sampleSubtotal)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Tax ({taxValid ? taxValue : 0}%)</span>
            <span className="font-mono text-fg/80">{formatPKR(sampleTax)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Delivery</span>
            <span className="font-mono text-fg/80">{formatPKR(deliveryValue)}</span>
          </div>
          <div className="flex justify-between border-t border-line/70 pt-1.5 text-sm font-semibold text-fg">
            <span>Customer pays</span>
            <span className="font-mono">{formatPKR(sampleTotal)}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line/60 pt-3.5">
        <p className="text-[11px] text-muted">
          {dirty ? 'Unsaved billing changes' : 'Billing rules are up to date'}
        </p>
        <Button size="sm" icon={dirty ? Save : Check} onClick={save} disabled={!dirty}>
          {dirty ? 'Save rules' : 'Saved'}
        </Button>
      </div>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Theme + language                                                    */
/* ------------------------------------------------------------------ */

export function AppearanceCard() {
  const settings = useStore((s) => s.settings)
  const updateSettings = useStore((s) => s.updateSettings)
  const dark = settings.theme === 'dark'

  function setTheme(next: string) {
    const theme = next === 'light' ? 'light' : 'dark'
    if (theme === settings.theme) return
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.style.colorScheme = theme
    updateSettings({ theme })
    toast(theme === 'dark' ? 'Dark mode on — easy on late-night eyes' : 'Light mode on', 'info')
  }

  function setLanguage(next: string) {
    const language = next === 'ur' ? 'ur' : 'en'
    if (language === settings.language) return
    updateSettings({ language })
    toast(
      language === 'ur' ? 'Language set to Urdu — اردو منتخب ہو گئی' : 'Language set to English',
      'info',
    )
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3 border-b border-line/60 pb-4">
        <div>
          <h2 className="text-sm font-semibold text-fg">Appearance</h2>
          <p className="mt-1 text-xs text-muted">
            Saved instantly on this device, across every screen.
          </p>
        </div>
        <Badge tone={dark ? 'orange' : 'amber'}>{dark ? 'Dark' : 'Light'}</Badge>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Theme
          </p>
          <SegmentedToggle
            value={settings.theme}
            onChange={setTheme}
            options={[
              {
                value: 'dark',
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <Moon className="h-3.5 w-3.5" aria-hidden /> Dark
                  </span>
                ),
              },
              {
                value: 'light',
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <Sun className="h-3.5 w-3.5" aria-hidden /> Light
                  </span>
                ),
              },
            ]}
          />
        </div>

        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
            Language
          </p>
          <SegmentedToggle
            value={settings.language}
            onChange={setLanguage}
            options={[
              { value: 'en', label: 'English' },
              {
                value: 'ur',
                label: (
                  <span className="inline-flex items-center gap-1.5">
                    <Languages className="h-3.5 w-3.5" aria-hidden />
                    <span className="font-urdu text-[13px] leading-none">اردو</span>
                  </span>
                ),
              },
            ]}
          />
          <p className="mt-2 text-[11px] text-muted">
            {settings.language === 'ur'
              ? 'اردو ترجیح محفوظ ہے۔ مینو اور رسیدیں اردو میں دکھائی جائیں گی۔'
              : 'Urdu names and receipt headings stay bilingual either way.'}
          </p>
        </div>

        {/* Tiny mode swatch so the choice feels tangible. */}
        <div
          className={`overflow-hidden rounded-xl border p-3 ${
            dark
              ? 'border-white/10 bg-[#0f0f12]'
              : 'border-black/10 bg-[#f7f5f2]'
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              <span className={`text-[10px] font-semibold ${dark ? 'text-white/80' : 'text-slate-800'}`}>
                {settings.storeName}
              </span>
            </div>
            <span
              className={`h-4 w-10 rounded-full ${dark ? 'bg-white/10' : 'bg-black/10'}`}
              aria-hidden
            />
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={`h-7 rounded-md ${
                  dark ? 'bg-white/[0.06] ring-1 ring-white/[0.06]' : 'bg-white shadow-sm ring-1 ring-black/5'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </Card>
  )
}
