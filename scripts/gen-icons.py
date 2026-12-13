#!/usr/bin/env python3
"""Render the TikkaPOS PWA icons from the SVG masters in scripts/icons/.

Uses the Chromium that ships with Playwright (no ImageMagick / sharp needed).
Usage: /workspace/clients/zoujj/work/venv/bin/python scripts/gen-icons.py
"""
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(__file__).resolve().parent / "icons"
ICONS = ROOT / "public" / "icons"

# (svg master, pixel size, output path)
JOBS = [
    ("icon.svg", 192, ICONS / "icon-192.png"),
    ("icon.svg", 512, ICONS / "icon-512.png"),
    ("icon-maskable.svg", 512, ICONS / "icon-maskable-512.png"),
    ("icon-square.svg", 180, ROOT / "public" / "apple-touch-icon.png"),
]


def main() -> None:
    ICONS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        try:
            for master, size, out in JOBS:
                svg = (SRC / master).read_text(encoding="utf-8")
                svg = svg.replace('width="512" height="512"', 'width="100%" height="100%"', 1)
                html = (
                    "<!doctype html><html><head><style>"
                    "html,body{margin:0;padding:0;background:transparent;}"
                    "svg{display:block;width:100vw;height:100vh;}"
                    "</style></head><body>" + svg + "</body></html>"
                )
                page = browser.new_page(
                    viewport={"width": size, "height": size}, device_scale_factor=1
                )
                page.set_content(html)
                page.screenshot(path=str(out), omit_background=True)
                page.close()
                print(f"rendered {out.relative_to(ROOT)} ({size}x{size})")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
