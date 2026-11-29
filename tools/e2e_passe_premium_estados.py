#!/usr/bin/env python3
"""Valida que o Passe só chama de disponível nível ganho e ainda não resgatado."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import VIEWPORTS, start_static_server

ROOT = Path(__file__).resolve().parent.parent
EVIDENCIAS = ROOT / "docs" / "qa" / "passe-premium-estados"


def run_viewport(base_url: str, nome: str, cfg: dict[str, object]) -> dict[str, object]:
    erros: list[str] = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--disable-dev-shm-usage", "--disable-gpu"])
        context = browser.new_context(
            viewport={"width": cfg["width"], "height": cfg["height"]},
            is_mobile=bool(cfg["is_mobile"]),
            has_touch=bool(cfg["has_touch"]),
        )
        page = context.new_page()
        page.on("pageerror", lambda error: erros.append(str(error)))
        page.goto(f"{base_url}/", wait_until="load", timeout=30000)
        page.evaluate("() => { localStorage.clear(); sessionStorage.clear(); }")
        page.goto(f"{base_url}/", wait_until="load", timeout=30000)
        page.wait_for_selector("#conta-gate.vis", timeout=15000)
        if page.locator("#modal-tutorial.aberto #btn-tut-pular").count():
            page.locator("#modal-tutorial.aberto #btn-tut-pular").first.click()
        page.locator('#conta-gate [data-acao="local"]').first.click()
        page.locator('#conta-gate [data-ini="Brasinha"]').first.wait_for(state="visible", timeout=8000)
        page.locator('#conta-gate [data-ini="Brasinha"]').first.click()
        page.locator('#conta-gate [data-acao="comecar-local"]').click()
        page.wait_for_selector("#modal-exp.aberto [data-refugio='1']", timeout=15000)
        page.wait_for_function("() => Boolean(window.regiao1?.idleUI?.abrirTemporada)", timeout=10000)

        page.evaluate("""async () => {
          const s = window.regiao1.save();
          const regras = await import('/confusion/web/teste-quarteirao/regiao1-passe-regras.js');
          const agora = new Date(2026, 10, 29, 12).getTime();
          const p = s.idle.passe;
          p.xp = 0; p.resgatado = 0; p.resgatadoPremium = 0; p.premium = false;
          p.premiumPagoEm = null; p.t5Pagos = {}; p.t5PremiumPagos = {};
          s.recompensas.diamantes = 5000;
          window.regiao1.salvar();
          window.regiao1.idleUI.abrirTemporada();
          window.__passeQA = { regras, agora };
        }""")
        page.wait_for_selector("#modal-temporada.aberto #temp-trilha .passe-col-dupla", timeout=10000)

        def estados_primeiros() -> dict[str, str]:
            return page.evaluate("""() => {
              const grupos = [...document.querySelectorAll('#temp-trilha .passe-col-dupla')];
              const texto = (el) => el?.querySelector('span:last-child')?.innerText?.trim() || '';
              return {
                gratis: texto(grupos[0]?.querySelector('.mv1-passe-card:not(.premium)')),
                premium: texto(grupos[0]?.querySelector('.mv1-passe-card.premium')),
                gratisNv2: texto(grupos[1]?.querySelector('.mv1-passe-card:not(.premium)')),
                premiumNv2: texto(grupos[1]?.querySelector('.mv1-passe-card.premium')),
              };
            }""")

        antes = estados_primeiros()
        page.locator("#btn-passe-premium").click()
        page.wait_for_function("() => document.querySelector('#btn-passe-premium')?.textContent.includes('Ativo')", timeout=5000)
        sem_xp = estados_primeiros()
        assert "Aguardando XP" in sem_xp["gratis"], sem_xp
        assert "Aguardando XP" in sem_xp["premium"], sem_xp
        assert "Disponível" not in sem_xp["gratis"] and "Disponível" not in sem_xp["premium"], sem_xp
        assert "Aguardando XP" in sem_xp["premiumNv2"], sem_xp

        if nome == "1280x720":
            EVIDENCIAS.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(EVIDENCIAS / "premium-ativo-sem-xp-1280x720.png"), full_page=True)

        page.evaluate("""() => {
          const s = window.regiao1.save();
          window.__passeQA.regras.ganharXpPasse(s, 'manual', 1000, window.__passeQA.agora);
          window.regiao1.salvar();
          window.regiao1.idleUI.abrirTemporada(true);
        }""")
        page.wait_for_function("() => document.querySelector('#temp-trilha .passe-col-dupla .mv1-passe-card')?.textContent.includes('Disponível')", timeout=5000)
        ganho = estados_primeiros()
        assert "Disponível" in ganho["gratis"], ganho
        assert "Disponível" in ganho["premium"], ganho
        assert "Aguardando XP" in ganho["premiumNv2"], ganho
        assert "Aguardando XP" in ganho["gratisNv2"], ganho

        page.locator("#btn-passe-coletar").click()
        page.wait_for_function("() => document.querySelector('#temp-trilha .passe-col-dupla .mv1-passe-card')?.textContent.includes('Coletado')", timeout=5000)
        resgatado = estados_primeiros()
        assert "Coletado" in resgatado["gratis"], resgatado
        assert "Coletado" in resgatado["premium"], resgatado
        assert "Aguardando XP" in resgatado["premiumNv2"], resgatado
        assert not erros, erros

        if nome == "844x390":
            page.locator("#temp-corpo").evaluate("el => { el.scrollTop = 190; }")
            page.wait_for_timeout(150)
            page.screenshot(path=str(EVIDENCIAS / "premium-nivel-resgatado-844x390.png"), full_page=True)
        resultado = {"viewport": nome, "antes": antes, "sem_xp_premium": sem_xp, "nivel_ganho": ganho, "resgatado": resgatado, "page_errors": erros}
        print(json.dumps(resultado, ensure_ascii=False))
        browser.close()
        return resultado


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--viewport", choices=tuple(VIEWPORTS), action="append")
    args = parser.parse_args()
    server, base_url = start_static_server(ROOT)
    try:
        nomes = args.viewport or list(VIEWPORTS)
        saidas = [run_viewport(base_url, nome, VIEWPORTS[nome]) for nome in nomes]
        EVIDENCIAS.mkdir(parents=True, exist_ok=True)
        (EVIDENCIAS / "resultado.json").write_text(json.dumps(saidas, ensure_ascii=False, indent=2) + "\n")
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
