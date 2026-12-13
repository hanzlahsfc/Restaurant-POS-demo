/**
 * CODE128 barcode rendered by jsbarcode into an inline <svg>.
 * Inline SVG (rather than canvas) keeps it crisp in print and inside iframes.
 */

import { useLayoutEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import JsBarcode from 'jsbarcode'

export interface BarcodeProps {
  value: string
  height?: number
  /** Bar width in px. */
  barWidth?: number
  fontSize?: number
  displayValue?: boolean
  style?: CSSProperties
}

export function Barcode({
  value,
  height = 38,
  barWidth = 1.5,
  fontSize = 9,
  displayValue = true,
  style,
}: BarcodeProps) {
  const ref = useRef<SVGSVGElement>(null)

  useLayoutEffect(() => {
    const svg = ref.current
    if (!svg) return
    // Clear previous render so repeated previews never stack barcodes.
    while (svg.firstChild) svg.removeChild(svg.firstChild)
    if (!value) return
    try {
      JsBarcode(svg, value, {
        format: 'CODE128',
        width: barWidth,
        height,
        displayValue,
        text: value,
        font: 'Courier New, monospace',
        fontSize,
        textAlign: 'center',
        textPosition: 'bottom',
        textMargin: 2,
        margin: 0,
        lineColor: '#111111',
        background: '#ffffff',
      })
    } catch {
      // Invalid/empty payload: leave the svg blank rather than crash a print.
    }
  }, [value, height, barWidth, fontSize, displayValue])

  return (
    <svg
      ref={ref}
      role="img"
      aria-label={`Barcode ${value}`}
      style={{ display: 'block', maxWidth: '100%', height: height + (displayValue ? fontSize + 4 : 0), margin: '0 auto', ...style }}
    />
  )
}

export default Barcode
