#!/usr/bin/env python3
"""Compra na interface da Torre, recarrega e choca na Mochila (save isolado)."""
import os
from datetime import datetime, timezone

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, VIEWPORTS, start_static_server


def main():
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, executable_path=os.getenv("CW_CHROMIUM"),
                                        args=["--no-sandbox", "--disable-dev-shm-usage"])
            for nome, cfg in (("1280x720", VIEWPORTS["1280x720"]), ("740x360", VIEWPORTS["740x360"])):
                page = browser.new_page(viewport={k: cfg[k] for k in ("width", "height")},
                                        is_mobile=cfg["is_mobile"], has_touch=cfg["has_touch"])
                page.clock.set_fixed_time(datetime(2026, 12, 2, 12, tzinfo=timezone.utc))
                page.goto(f"{base}/jogar?mapa=C0")
                pular = page.locator("#modal-tutorial.aberto #btn-tut-pular").first
                if pular.is_visible():
                    pular.click()
                page.locator('#conta-gate [data-acao="local"]').first.click()
                page.locator('#conta-gate [data-ini="Brasinha"]').click()
                page.locator('#conta-gate [data-acao="comecar-local"]').click()
                page.locator("#modal-exp .ref-dock[data-desc-ir='mochila']").wait_for()
                page.evaluate("""() => {
                  const s = window.regiao1.save();
                  s.idle.exp.tut.trilha_interativa = 'concluido';
                  window.regiaoHW.estado().doces = 200;
                  window.regiao1.salvar();
                  window.regiaoHW.abrir(2);
                }""")
                page.locator('#modal-hw [data-aba="3"]').click()
                page.locator('#modal-hw [data-loja="ovo_t1"]').click()
                assert page.evaluate("window.regiaoHW.estado().doces") == 0
                assert page.evaluate("window.regiao1.save().idle.hw.loja.ovo_t1") == 1
                page.reload()
                page.wait_for_function("window.regiao1?.idleUI && !document.querySelector('#conta-gate.vis')")
                page.evaluate("window.regiao1.idleUI.abrirMochila('ovos')")
                page.get_by_text("Ovos disponíveis: 1").wait_for()
                page.locator('#mochila-ovos [data-ovo-idx="0"]').get_by_text("Ovo T1 do evento").wait_for()
                page.locator("#btn-chocar-ovo").click()
                assert page.evaluate("""() => {
                  const s = window.regiao1.save(); const o = s.idle.equipe.find(m => m.especie === 'Abobrisco');
                  return s.idle.mochila.ovos.length === 0 && s.idle.hw.doces === 0 &&
                    o?.tier === 1 && o?.tierHW === 1 && o?.origem === 'loja-torre-halloween';
                }""")
                page.reload()
                page.wait_for_function("window.regiao1?.idleUI && !document.querySelector('#conta-gate.vis')")
                assert page.evaluate("window.regiao1.save().idle.equipe.filter(m => m.especie === 'Abobrisco').length") == 1
                assert page.evaluate("window.regiao1.save().idle.mochila.ovos.length") == 0
                page.close()
                print(f"PASS {nome}: compra 200→0, ovo na Mochila após recarga, choca Abobrisco T1 uma vez")
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
