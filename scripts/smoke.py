#!/usr/bin/env python3
"""TikkaPOS deploy smoke test.

Usage:
  /workspace/clients/zoujj/work/venv/bin/python scripts/smoke.py http://localhost:5191/

Checks, at 1366px and 390px widths, the hash routes #/dashboard, #/pos,
#/analytics and #/tables: no console/page errors, recharts surfaces on
dashboard + analytics, a pie sector on analytics, and that the web app
manifest and service worker are live. Prints PASS/FAIL lines only.
Exit code 1 if anything fails.
"""
import sys

from playwright.sync_api import TimeoutError as PWTimeout
from playwright.sync_api import sync_playwright

ROUTES = ["/dashboard", "/pos", "/analytics", "/tables"]
WIDTHS = [1366, 390]
IGNORED_CONSOLE = ("fonts.googleapis.com", "fonts.gstatic.com")

results = []


def check(ok: bool, label: str, detail: str = "") -> None:
    results.append(ok)
    line = f"{'PASS' if ok else 'FAIL'} {label}"
    if detail:
        line += f" — {detail}"
    print(line, flush=True)


def is_ignored(text: str, url: str) -> bool:
    blob = f"{text} {url}"
    return any(fragment in blob for fragment in IGNORED_CONSOLE)


def attach_error_collectors(page) -> list:
    errors = []

    def on_console(msg):
        if msg.type != "error":
            return
        text = msg.text or ""
        url = (msg.location or {}).get("url", "") if isinstance(msg.location, dict) else ""
        if not is_ignored(text, url):
            errors.append(f"console: {text[:160]}")

    def on_pageerror(err):
        errors.append(f"pageerror: {str(err)[:160]}")

    page.on("console", on_console)
    page.on("pageerror", on_pageerror)
    return errors


def wait_for_charts(page, route: str) -> int:
    if route not in ("/dashboard", "/analytics"):
        return 0
    try:
        page.wait_for_function(
            "() => document.querySelectorAll('svg.recharts-surface').length > 0",
            timeout=12000,
        )
    except PWTimeout:
        return 0
    return page.evaluate("() => document.querySelectorAll('svg.recharts-surface').length")


PIE_SELECTOR = (
    ".recharts-pie .recharts-sector, .recharts-pie-sector, path.recharts-sector, "
    'svg[aria-label$="donut chart"] circle[role="button"]'
)


def wait_for_pie(page) -> int:
    try:
        page.wait_for_function(
            "sel => document.querySelectorAll(sel).length > 0",
            arg=PIE_SELECTOR,
            timeout=8000,
        )
    except PWTimeout:
        return 0
    return page.evaluate("sel => document.querySelectorAll(sel).length", PIE_SELECTOR)


def check_pwa(page) -> None:
    manifest = page.evaluate(
        """async () => {
            const link = document.querySelector('link[rel="manifest"]');
            if (!link) return { ok: false, reason: 'no <link rel="manifest">' };
            try {
                const res = await fetch(link.href, { cache: 'no-store' });
                const json = await res.json();
                const icons = Array.isArray(json.icons) ? json.icons : [];
                const maskable = icons.some((i) => (i.purpose || '').includes('maskable'));
                return {
                    ok: res.ok && !!json.name && icons.length >= 2 && maskable,
                    reason: `name=${json.name || '-'} icons=${icons.length} maskable=${maskable}`,
                };
            } catch (e) {
                return { ok: false, reason: String(e).slice(0, 120) };
            }
        }"""
    )
    check(bool(manifest.get("ok")), "manifest.webmanifest linked + valid", str(manifest.get("reason", "")))

    sw = page.evaluate(
        """async () => {
            if (!('serviceWorker' in navigator)) return { ok: false, reason: 'unsupported' };
            const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 9000));
            const ready = await Promise.race([navigator.serviceWorker.ready, timeout]);
            if (!ready) return { ok: false, reason: 'serviceWorker.ready timed out' };
            const regs = await navigator.serviceWorker.getRegistrations();
            const active = regs.find((r) => r.active || r.installing || r.waiting);
            return {
                ok: !!active,
                reason: active && active.active ? `active ${active.active.scriptURL.split('/').pop()}` : 'registered, not active yet',
            };
        }"""
    )
    check(bool(sw.get("ok")), "service worker registered", str(sw.get("reason", "")))


def main() -> int:
    url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5191/"
    base = url.split("#", 1)[0]

    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for width in WIDTHS:
                context = browser.new_context(
                    viewport={"width": width, "height": 900},
                    device_scale_factor=1,
                )
                for route in ROUTES:
                    page = context.new_page()
                    errors = attach_error_collectors(page)
                    target = f"{base}#{route}"
                    try:
                        page.goto(target, wait_until="domcontentloaded", timeout=20000)
                        page.wait_for_selector("#root > *", timeout=12000)
                        page.wait_for_timeout(900)
                        loaded = True
                    except PWTimeout:
                        loaded = False

                    check(loaded, f"[{width}] {route} app loaded")

                    charts = wait_for_charts(page, route)
                    if route in ("/dashboard", "/analytics"):
                        check(charts > 0, f"[{width}] {route} recharts surfaces", f"{charts} svg.recharts-surface")

                    if route == "/analytics":
                        sectors = wait_for_pie(page)
                        check(sectors > 0, f"[{width}] {route} pie sectors", f"{sectors} sector(s)")

                    page.wait_for_timeout(250)
                    check(
                        not errors,
                        f"[{width}] {route} no console errors",
                        "; ".join(errors[:2]),
                    )

                    if width == WIDTHS[0] and route == ROUTES[0]:
                        check_pwa(page)

                    page.close()
                context.close()
        finally:
            browser.close()

    failed = results.count(False)
    check(failed == 0, f"smoke suite {len(results) - failed}/{len(results)} checks passed")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
