#!/usr/bin/env python3
"""E2E: a Campanha Mini's Próxima fase button starts the next battle directly."""
from __future__ import annotations

import functools
import http.server
import socketserver
import threading
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "docs" / "validacao-campanha-mini-proxima-fase"
URL = "/confusion/web/teste-quarteirao/regiao1.html"
VIEWPORTS = [(1280, 720, False), (844, 390, True), (740, 360, True)]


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


def validar(browser: Any, base: str, width: int, height: int, mobile: bool, use_timer: bool) -> None:
    context = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=mobile,
        has_touch=mobile,
    )
    page = context.new_page()
    page.set_default_timeout(10000)
    errors: list[str] = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.add_init_script("""
      localStorage.setItem('cw_batalha_vel', '3');
      localStorage.setItem('cw_fx_reduzir', 'true');
      localStorage.setItem('cw_auto_prox', '0');
    """)
    page.goto(base + URL, wait_until="domcontentloaded")
    page.wait_for_function("!!window.regiaoCampanhaMini && !!window.regiao1", timeout=20000)
    page.evaluate("""() => {
      const save = window.regiao1.save();
      save.idle.exp.tut.trilha_interativa = 'concluido';
      const inicial = save.idle.equipe[0];
      inicial.nivel = 100;
      inicial.xp = 1000000;
      save.idle.formacao = [inicial.uid, null, null, null];
      window.regiao1.salvar();
      document.getElementById('conta-gate')?.classList.remove('vis');
      document.getElementById('modal-tutorial')?.classList.remove('aberto');
      window.regiaoCampanhaMini.abrir(1);
    }""")
    page.locator("#modal-campanha-mini.aberto [data-cm-lutar='1-1']").wait_for(state="visible", timeout=10000)
    page.locator("#modal-campanha-mini [data-cm-lutar='1-1']").click()
    page.locator("#tela-batalha").wait_for(state="visible", timeout=15000)

    # Real battle engine, Auto enabled by default. Raise the animation speed to ×3.
    speed = page.locator("#tela-batalha [data-vel]").first
    for _ in range(3):
        try:
            if "3" in (speed.inner_text(timeout=1500) or ""):
                break
            speed.click(force=True, timeout=1500)
            page.wait_for_timeout(80)
        except Exception:
            break
    finish = page.locator("#tela-batalha .tb-fim").first
    finish.wait_for(state="visible", timeout=60000)
    outcome = finish.inner_text().lower()
    assert "vitória" in outcome or "vitoria" in outcome or "🏆" in outcome, f"1-1 não venceu: {outcome}"
    finish.locator("button").first.click(force=True)
    result = page.locator("#res-batalha-overlay")
    result.wait_for(state="visible", timeout=10000)
    next_button = result.locator("[data-rb-prox]")
    assert next_button.is_visible(), "O resultado da vitória deveria oferecer Próxima fase"
    page.screenshot(path=str(SHOTS / f"{width}x{height}-resultado-1-1.png"))
    energy_before = page.evaluate("Number(window.regiao1.save().idle.energia?.atual ?? -1)")

    if use_timer:
        result.locator("[data-rb-toggle-auto]").click()
    else:
        next_button.click()

    # Both explicit click and the 3-second timer must use the same direct-advance path.
    page.wait_for_function(
        "() => (document.querySelector('#tela-batalha .tb-tit')?.textContent || '').includes('Campanha Mini · 1-2')",
        timeout=15000,
    )
    title = page.locator("#tela-batalha .tb-tit").inner_text()
    assert "Campanha Mini · 1-2" in title, f"A fase seguinte não iniciou diretamente: {title}"
    selected = page.locator("#modal-campanha-mini [data-cm-fase='1-2'].sel")
    assert selected.count() == 1, "O mapa deve manter 1-2 selecionada atrás da batalha"
    assert result.count() == 0, "O overlay do resultado anterior deve fechar ao avançar"
    energy_after = page.evaluate("Number(window.regiao1.save().idle.energia?.atual ?? -1)")
    assert energy_after == energy_before, f"O avanço não deve mudar energia (antes={energy_before}, depois={energy_after})"
    page.screenshot(path=str(SHOTS / f"{width}x{height}-batalha-1-2.png"))
    assert not errors, f"Erros de console/página em {width}x{height}: {errors}"
    via = "timer automático de 3s" if use_timer else "botão Próxima fase"
    print(f"PASS Campanha Mini {width}x{height}; vitória 1-1 → {via} → batalha 1-2, sem custo de energia adicional")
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
                validar(browser, base, width, height, mobile, use_timer=(width == 844))
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
