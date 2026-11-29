#!/usr/bin/env python3
"""E2E regression for the Auto control in Campanha Mini battles."""
from __future__ import annotations

import functools
import http.server
import socketserver
import threading
from pathlib import Path
from typing import Any

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "docs" / "validacao-campanha-mini-auto"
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


def abrir_luta(page: Any, base: str) -> None:
    page.add_init_script("""
      localStorage.setItem('cw_batalha_vel', '1');
      localStorage.setItem('cw_fx_reduzir', 'true');
    """)
    page.goto(base + URL, wait_until="domcontentloaded")
    page.wait_for_function("!!window.regiaoCampanhaMini && !!window.regiao1", timeout=20000)
    page.evaluate("""() => {
      const s = window.regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      const inicial = s.idle.equipe[0];
      inicial.nivel = 5;
      inicial.xp = 220;
      s.idle.formacao = [inicial.uid, null, null, null];
      window.regiao1.salvar();
      document.getElementById('conta-gate')?.classList.remove('vis');
      document.getElementById('modal-tutorial')?.classList.remove('aberto');
      window.regiaoCampanhaMini.abrir(1);
    }""")
    page.locator("#modal-campanha-mini.aberto").wait_for(state="visible", timeout=8000)
    page.locator('#modal-campanha-mini [data-cm-lutar="1-1"]').click()
    page.locator("#tela-batalha .tb-btns [data-auto]").wait_for(state="visible", timeout=15000)


def validar(browser: Any, base: str, width: int, height: int, mobile: bool) -> None:
    context = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=mobile,
        has_touch=mobile,
    )
    page = context.new_page()
    page.set_default_timeout(8000)
    errors: list[str] = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    abrir_luta(page, base)

    botao_auto = page.locator("#tela-batalha .tb-btns [data-auto]")
    assert "on" in (botao_auto.get_attribute("class") or "").split(), "Auto deveria iniciar ativo"
    page.screenshot(path=str(SHOTS / f"{width}x{height}-auto-ativo.png"))

    botao_auto.click()
    assert "on" not in (botao_auto.get_attribute("class") or "").split(), "Primeiro toque deveria pausar o Auto"
    page.evaluate("window.__cmAutoButton = document.querySelector('#tela-batalha .tb-btns [data-auto]')")
    page.wait_for_timeout(600)
    node_estavel = page.evaluate("window.__cmAutoButton?.isConnected && window.__cmAutoButton === document.querySelector('#tela-batalha .tb-btns [data-auto]')")
    assert node_estavel, f"O botão Auto foi substituído durante os turnos em {width}x{height}"

    botao_auto = page.locator("#tela-batalha .tb-btns [data-auto]")
    botao_auto.click()
    assert "on" in (botao_auto.get_attribute("class") or "").split(), "Segundo toque deveria reativar o Auto"
    titulo_antes = page.locator("#tela-batalha .tb-tit small").inner_text()
    page.screenshot(path=str(SHOTS / f"{width}x{height}-auto-reativado.png"))
    page.wait_for_function(
        "(antes) => { const fim = document.querySelector('#tela-batalha .tb-fim'); const titulo = document.querySelector('#tela-batalha .tb-tit small')?.textContent || ''; return Boolean(fim?.isConnected && getComputedStyle(fim).display !== 'none') || (titulo && titulo !== antes); }",
        arg=titulo_antes,
        timeout=12000,
    )
    assert not errors, f"Erros de console/página em {width}x{height}: {errors}"
    print(f"PASS Campanha Mini Auto {width}x{height}; pausa, botão estável e reativação confirmados")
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
                validar(browser, base, width, height, mobile)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
