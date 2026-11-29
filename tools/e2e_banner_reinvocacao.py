#!/usr/bin/env python3
"""E2E regressivo: compras do banner Halloween e revelação em lotes consecutivos."""
from __future__ import annotations

import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import GAME_PATH, REPO_ROOT, VIEWPORTS, start_static_server


def executar(base_url: str, nome: str, cfg: dict[str, object]) -> None:
    erros: list[str] = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--disable-dev-shm-usage", "--disable-gpu"])
        ctx = browser.new_context(
            viewport={"width": cfg["width"], "height": cfg["height"]},
            is_mobile=bool(cfg["is_mobile"]),
            has_touch=bool(cfg["has_touch"]),
        )
        page = ctx.new_page()
        page.on("pageerror", lambda e: erros.append(str(e)))
        page.goto(f"{base_url}/", wait_until="load", timeout=30000)
        page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
        page.goto(f"{base_url}/", wait_until="load", timeout=30000)
        page.wait_for_selector("#conta-gate.vis", timeout=15000)
        pular = page.locator("#modal-tutorial.aberto #btn-tut-pular").first
        if pular.is_visible():
            pular.click()
        page.locator('#conta-gate [data-acao="local"]').first.click()
        page.locator('#conta-gate [data-ini="Brasinha"]').first.wait_for(state="visible", timeout=10000)
        page.locator('#conta-gate [data-ini="Brasinha"]').first.click()
        page.locator('#conta-gate [data-acao="comecar-local"]').click()
        page.wait_for_selector("#modal-exp.aberto [data-refugio='1']", timeout=15000)

        page.evaluate("""() => {
          const s = window.regiao1.save();
          s.recompensas.diamantes = 5000;
          s.idle.hw = s.idle.hw || {};
          s.idle.hw.tickets = 0;
          window.regiao1.salvar();
          window.regiaoHW.abrir(0);
        }""")
        page.wait_for_selector("#modal-hw.aberto [data-pacote]", timeout=10000)

        # A primeira compra deve atualizar o HUD global e o saldo mostrado no banner.
        page.locator('#modal-hw [data-pacote="1"]').click()
        page.locator('#modal-hw [data-pacote-ok="1"]').click()
        page.wait_for_function("() => document.getElementById('hud-recursos')?.textContent.includes('3.000')")
        modal_saldos = page.locator("#modal-hw .hw-pill").all_text_contents()
        assert any("💎 3.000" in s for s in modal_saldos), f"saldo do modal após compra 1: {modal_saldos}"

        def invocar_dez() -> None:
            page.locator('#modal-hw [data-inv="10"]').click()
            page.wait_for_selector(".rv", timeout=10000)
            page.wait_for_function("() => document.querySelectorAll('.rv .rv-carta').length === 10")
            fechadas = page.locator(".rv .rv-carta:not(.aberta)").count()
            assert fechadas == 10, f"esperava 10 cartas fechadas, encontrei {fechadas}"
            page.locator(".rv [data-pular]").click(force=True)
            page.locator(".rv [data-fim]").click(force=True)
            page.wait_for_selector(".rv", state="detached", timeout=10000)

        invocar_dez()

        # Compra novamente e confirma que o lote novo não herda as cartas abertas do primeiro.
        page.locator('#modal-hw [data-pacote="1"]').click()
        page.locator('#modal-hw [data-pacote-ok="1"]').click()
        page.wait_for_function("() => document.getElementById('hud-recursos')?.textContent.includes('1.000')")
        invocar_dez()
        assert not erros, f"erros JS: {erros}"
        print(f"[PASS] {nome}: HUD 5.000→3.000→1.000; dois lotes 10x abriram 10 cartas fechadas")
        ctx.close()
        browser.close()


def main() -> int:
    server, base_url = start_static_server(REPO_ROOT)
    try:
        for nome, cfg in VIEWPORTS.items():
            executar(base_url, nome, cfg)
    finally:
        server.shutdown()
    return 0


if __name__ == "__main__":
    sys.exit(main())
