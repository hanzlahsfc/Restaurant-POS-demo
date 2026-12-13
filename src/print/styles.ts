/**
 * Inline style primitives for the paper look.
 *
 * Everything inside the printed components is inline-styled on purpose: the
 * print iframe receives no Tailwind stylesheet, only the small base CSS that
 * printNode injects. What renders in the preview is exactly what prints.
 */

import type { CSSProperties } from 'react'

export const MONO =
  "'Courier New', 'Liberation Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"

export const NASTALIQ =
  "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', 'Noto Naskh Arabic', 'Times New Roman', serif"

export const INK = '#111111'
export const MUTED = '#4b5563'
export const FAINT = '#9ca3af'
export const PAPER = '#ffffff'

export function paperStyle(maxWidth = '80mm'): CSSProperties {
  return {
    width: '100%',
    maxWidth,
    margin: '0 auto',
    background: PAPER,
    color: INK,
    fontFamily: MONO,
    fontSize: '11px',
    lineHeight: 1.5,
    padding: '4mm 4mm 6mm',
    boxSizing: 'border-box',
    WebkitFontSmoothing: 'antialiased',
    fontVariantNumeric: 'tabular-nums',
  }
}

export const center: CSSProperties = { textAlign: 'center' }

export const row: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: '8px',
}

export const dashed: CSSProperties = {
  borderTop: '1px dashed #6b7280',
  margin: '6px 0',
}

export const hairline: CSSProperties = {
  borderTop: '1px solid #d1d5db',
  margin: '5px 0',
}

export const solid: CSSProperties = {
  borderTop: '1.5px solid #111111',
  margin: '6px 0',
}

export const small: CSSProperties = {
  fontSize: '9.5px',
  lineHeight: 1.4,
  color: MUTED,
}

export const sectionLabel: CSSProperties = {
  fontSize: '9px',
  fontWeight: 700,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: MUTED,
  marginTop: '7px',
  marginBottom: '2px',
}

export const muted: CSSProperties = { color: MUTED }

export const nowrap: CSSProperties = { whiteSpace: 'nowrap' }

export const amountCell: CSSProperties = {
  whiteSpace: 'nowrap',
  textAlign: 'right',
  fontVariantNumeric: 'tabular-nums',
}
