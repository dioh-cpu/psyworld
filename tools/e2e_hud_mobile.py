#!/usr/bin/env python3
"""Confere o HUD do mapa e captura evidências em desktop/mobile.

Executar: python3 tools/e2e_hud_mobile.py
Requer Playwright Python e Chromium disponíveis no ambiente.
"""
from __future__ import annotations

import functools
import http.server
import json
import socketserver
import threading
import shutil
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "hud-mobile-evidence"
VIEWPORTS = [
    ("1280x720", 1280, 720, False),
    ("844x390", 844, 390, True),
    ("740x360", 740, 360, True),
    ("390x844", 390, 844, True),
]


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args: Any) -> None:
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


def start_server() -> tuple[Server, str]:
    handler = functools.partial(Handler, directory=str(ROOT))
    server = Server(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}"


MEASURE = """() => {
  const ids = ['hud', 'quest-banner', 'barra-buffs', 'exp-nav', 'minilog-box', 'controles-dir'];
  const rects = {};
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el || getComputedStyle(el).display === 'none') continue;
    const r = el.getBoundingClientRect();
    rects[id] = {left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom)};
  }
  const overlaps = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = rects[ids[i]], b = rects[ids[j]];
    if (a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) overlaps.push(`${ids[i]} × ${ids[j]}`);
  }
  return {viewport: [innerWidth, innerHeight], documentOverflow: document.documentElement.scrollWidth - innerWidth, rects, overlaps};
}"""


def audit_viewport(base_url: str, browser: Any, name: str, width: int, height: int, mobile: bool) -> dict[str, Any]:
    context = browser.new_context(viewport={"width": width, "height": height}, is_mobile=mobile, has_touch=mobile)
    page = context.new_page()
    page.goto(f"{base_url}/confusion/web/teste-quarteirao/regiao1.html?mapa=C0", wait_until="load", timeout=45000)
    page.evaluate("document.body.classList.add('ignorar-giro')")
    page.locator("#conta-gate.vis").wait_for(state="visible", timeout=15000)
    page.locator('#conta-gate [data-acao="local"]').first.click()
    page.locator("#conta-gate [data-ini]").first.wait_for(state="visible", timeout=10000)
    page.locator("#conta-gate [data-ini]").first.click()
    page.locator('#conta-gate [data-acao="comecar-local"]').click()
    page.locator("#modal-exp.aberto").wait_for(timeout=15000)
    page.locator("#modal-exp.aberto #exp-fechar").evaluate("el => el.click()")
    page.wait_for_timeout(400)

    result: dict[str, Any] = {"viewport": name}
    for state in ("expanded", "collapsed"):
        if state == "collapsed":
            page.locator("#btn-minilog-toggle").click()
            page.wait_for_timeout(100)
        measure = page.evaluate(MEASURE)
        measure["logCollapsed"] = page.locator("#minilog-box").evaluate("el => el.classList.contains('recolhido')")
        page.screenshot(path=str(OUT / f"{name}-hud-{state}.png"))
        result[state] = measure
        if measure["documentOverflow"] > 1 or measure["overlaps"]:
            raise AssertionError(f"{name}/{state}: overflow={measure['documentOverflow']}, overlaps={measure['overlaps']}")
    (OUT / f"{name}.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    context.close()
    return result


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    server, base_url = start_server()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True, executable_path=shutil.which("chromium") or shutil.which("chromium-browser"), args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"])
            results = [audit_viewport(base_url, browser, *vp) for vp in VIEWPORTS]
            browser.close()
    finally:
        server.shutdown()
    for result in results:
        print(f"{result['viewport']}: sem overflow/cobertura; log aberto e recolhido")


if __name__ == "__main__":
    main()
