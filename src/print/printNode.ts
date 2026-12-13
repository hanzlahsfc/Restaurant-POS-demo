/**
 * printNode — render a React element into a hidden iframe and print it.
 *
 * Why an iframe: printing the app window would need @media print rules that
 * hide the whole shell. A dedicated document gives us an exact 80mm/A4 page,
 * a clean font stack and zero interference with the UI. Styles inside the
 * printed components are inline on purpose; the few rules below are the only
 * stylesheet the iframe receives.
 */

import type { ReactElement } from 'react'
import { createRoot } from 'react-dom/client'

export type PrintSize = '80mm' | 'A4'

let activeFrame: HTMLIFrameElement | null = null
let activeTimer: number | undefined

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

function pageCss(size: PrintSize): string {
  if (size === 'A4') {
    return `
      @page { size: A4 portrait; margin: 12mm; }
      html, body { width: 186mm; }
    `
  }
  return `
    @page { size: 80mm auto; margin: 0; }
    html, body { width: 80mm; }
  `
}

function baseCss(size: PrintSize): string {
  return `
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111111;
      font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    #print-root {
      ${size === 'A4' ? 'width: 186mm;' : 'width: 80mm;'}
      background: #ffffff;
    }
    #print-root > * { margin: 0 auto; }
    svg { max-width: 100%; }
    img { max-width: 100%; }
    @media screen {
      html, body { background: #ffffff; }
    }
    ${pageCss(size)}
  `
}

function buildDocument(size: PrintSize): string {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>TikkaPOS — Print</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Nastaliq+Urdu:wght@400;600&display=swap"
      rel="stylesheet"
    />
    <style>${baseCss(size)}</style>
  </head>
  <body>
    <div id="print-root"></div>
  </body>
</html>`
}

function cleanup(frame: HTMLIFrameElement): void {
  if (activeTimer !== undefined) {
    window.clearTimeout(activeTimer)
    activeTimer = undefined
  }
  if (frame.parentNode) frame.parentNode.removeChild(frame)
  if (activeFrame === frame) activeFrame = null
}

async function waitForPaint(frame: HTMLIFrameElement): Promise<void> {
  const win = frame.contentWindow
  const doc = frame.contentDocument
  if (!doc) return
  // Fonts (including Nastaliq) and the jsbarcode SVG need a beat to land.
  try {
    if (doc.fonts?.ready) await Promise.race([doc.fonts.ready, sleep(600)])
  } catch {
    /* font loading is best-effort */
  }
  await sleep(180)
  // Two rAFs where available so layout has definitely settled.
  await new Promise<void>((resolve) => {
    if (typeof win?.requestAnimationFrame === 'function') {
      win.requestAnimationFrame(() => win.requestAnimationFrame(() => resolve()))
    } else {
      resolve()
    }
  })
  await sleep(80)
}

/**
 * Print any receipt/ticket/report element at thermal 80mm or A4 size.
 * Resolves once the browser print dialog has been invoked.
 */
export async function printNode(element: ReactElement, size: PrintSize = '80mm'): Promise<void> {
  if (typeof document === 'undefined' || !document.body) return

  // Only one print document at a time.
  if (activeFrame) cleanup(activeFrame)

  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.setAttribute('title', 'Print preview')
  frame.style.cssText =
    'position:fixed;left:-10000px;top:0;width:80mm;height:240mm;border:0;background:#fff;'
  document.body.appendChild(frame)
  activeFrame = frame

  const win = frame.contentWindow
  const doc = frame.contentDocument
  if (!win || !doc) {
    cleanup(frame)
    return
  }

  doc.open()
  doc.write(buildDocument(size))
  doc.close()

  const mount = doc.getElementById('print-root')
  if (!mount) {
    cleanup(frame)
    return
  }

  const root = createRoot(mount)
  let printed = false

  try {
    root.render(element)
    await waitForPaint(frame)

    const done = () => {
      if (printed) return
      printed = true
      // Give the browser a moment to snapshot the document, then tear down.
      if (activeTimer !== undefined) window.clearTimeout(activeTimer)
      activeTimer = window.setTimeout(() => cleanup(frame), 2500)
    }

    win.addEventListener('afterprint', done, { once: true })
    win.focus()
    win.print()
    printed = true
    // Some browsers do not fire afterprint for iframes; keep a safety timer.
    if (activeTimer !== undefined) window.clearTimeout(activeTimer)
    activeTimer = window.setTimeout(() => cleanup(frame), 15000)
  } catch {
    cleanup(frame)
  } finally {
    // React 18 warns if a root is unmounted while rendering; defer anyway.
    window.setTimeout(() => {
      try {
        root.unmount()
      } catch {
        /* already gone */
      }
    }, 200)
  }
}

export default printNode
