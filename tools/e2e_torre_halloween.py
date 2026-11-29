#!/usr/bin/env python3
"""E2E regressions for Halloween Tower auto-advance and minimized battles."""
from __future__ import annotations

import functools
import http.server
import socketserver
import threading
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "docs" / "validacao-torre-halloween"
URL = "/confusion/web/teste-quarteirao/regiao1.html"
VIEWPORTS = [
    (1280, 720, False),
    (844, 390, True),
    (740, 360, True),
]


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self) -> None:
        if self.path.split("?", 1)[0] == "/api/confusion-config":
            body = b'{"enabled":false}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def log_message(self, _format: str, *_args: Any) -> None:
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def iniciar_torre(page: Any, base: str, nivel: int, auto: bool) -> None:
    page.add_init_script("""
      localStorage.setItem('cw_batalha_vel', '3');
      localStorage.setItem('cw_fx_reduzir', 'true');
    """)
    page.goto(base + URL, wait_until="domcontentloaded")
    page.wait_for_function("!!window.regiaoHW && !!window.regiao1", timeout=20000)
    page.evaluate("""({ nivel }) => {
      const s = window.regiao1.save();
      s.quests.q_mare_devolveu = 'concluida';
      const inicial = s.idle.equipe[0];
      inicial.nivel = nivel;
      inicial.xp = nivel >= 100 ? 5000000 : 220;
      s.idle.formacao = [inicial.uid, null, null, null];
      window.regiao1.salvar();
      document.getElementById('conta-gate')?.classList.remove('vis');
      document.getElementById('modal-tutorial')?.classList.remove('aberto');
      window.regiaoHW.abrir(2);
    }""", {"nivel": nivel})
    page.locator("#modal-hw.aberto").wait_for(state="visible", timeout=8000)
    page.locator('#hw-abas [data-aba="2"]').click()
    if auto:
        page.locator("#hw-auto").check()
    page.locator("#hw-corpo [data-entrar]").click()
    page.locator("#tela-batalha").wait_for(state="visible", timeout=15000)


def validar_tela_minimizada(browser: Any, base: str, width: int, height: int, mobile: bool) -> None:
    context = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=mobile,
        has_touch=mobile,
    )
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    iniciar_torre(page, base, 5, False)
    page.locator('#tela-batalha [data-min="1"]').click()
    indicador = page.locator('#tela-ind')
    indicador.wait_for(state="visible", timeout=3000)
    page.wait_for_timeout(120)
    hit = page.evaluate("""() => {
      const box = document.querySelector('#tela-ind').getBoundingClientRect();
      const button = document.querySelector('#tela-ind [data-ind-abrir]');
      const r = button.getBoundingClientRect();
      const target = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        label: document.querySelector('#tela-ind [data-ind-label]')?.textContent,
        zIndex: getComputedStyle(document.querySelector('#tela-ind')).zIndex,
        x: box.x, y: box.y, width: box.width, height: box.height,
        targetIsIndicator: Boolean(target?.closest('#tela-ind')),
      };
    }""")
    assert hit["targetIsIndicator"], f"Indicador coberto em {width}x{height}: {hit}"
    page.screenshot(path=str(SHOTS / f"{width}x{height}-minimizada.png"))
    page.locator('#tela-ind [data-ind-abrir="1"]').click(timeout=5000)
    page.locator("#tela-batalha").wait_for(state="visible", timeout=3000)
    assert page.evaluate("window.regiaoHW.emTorre()?.n") == 1
    page.screenshot(path=str(SHOTS / f"{width}x{height}-restaurada.png"))
    assert not errors, f"Erros de browser em {width}x{height}: {errors}"
    print(f"PASS minimizar/restaurar {width}x{height}; indicador z={hit['zIndex']}, alvo acessível")
    context.close()


def validar_avanco_direto(browser: Any, base: str, width: int, height: int, mobile: bool) -> None:
    context = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=mobile,
        has_touch=mobile,
    )
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    iniciar_torre(page, base, 300, True)
    page.evaluate("""() => {
      window.__towerGaps = [];
      const amostrar = () => {
        const andar = window.regiaoHW?.emTorre()?.n;
        const tela = document.getElementById('tela-batalha');
        if (andar && andar <= 2 && tela?.style.display !== 'block') {
          window.__towerGaps.push({ andar, hora: performance.now(), display: tela?.style.display });
        }
        requestAnimationFrame(amostrar);
      };
      requestAnimationFrame(amostrar);
    }""")
    page.wait_for_function(
        "() => window.regiaoHW?.emTorre()?.n === 2 && document.getElementById('tela-batalha')?.style.display === 'block'",
        timeout=30000,
    )
    page.wait_for_timeout(100)
    gaps = page.evaluate("window.__towerGaps")
    assert not gaps, f"Houve quadro fora da batalha entre andares em {width}x{height}: {gaps}"
    assert "Andar 2/100" in page.locator("#tela-batalha").inner_text()
    page.screenshot(path=str(SHOTS / f"{width}x{height}-andar-2.png"))
    assert not errors, f"Erros de browser em {width}x{height}: {errors}"
    print(f"PASS transição direta para andar 2 {width}x{height}; quadros no Refúgio=0")
    context.close()


def main() -> None:
    SHOTS.mkdir(parents=True, exist_ok=True)
    server = Server(("127.0.0.1", 0), functools.partial(Handler))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_address[1]}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=["--disable-dev-shm-usage", "--disable-gpu"])
            for width, height, mobile in VIEWPORTS:
                validar_tela_minimizada(browser, base, width, height, mobile)
                validar_avanco_direto(browser, base, width, height, mobile)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
