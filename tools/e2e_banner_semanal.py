#!/usr/bin/env python3
"""E2E do Banner Semanal e do Evento da Semana: portão do capítulo 8, invocação ×10 com revelação,
coleta de selos, troca do Ovo F4 e ticket, atalhos (Eventos e trilho da Invocação) em desktop e celular."""
from __future__ import annotations

import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server

VIEWPORTS = {
    "1280x720": {"width": 1280, "height": 720, "is_mobile": False, "has_touch": False},
    "844x390": {"width": 844, "height": 390, "is_mobile": True, "has_touch": True},
    "740x360": {"width": 740, "height": 360, "is_mobile": True, "has_touch": True},
}


def novo_jogo(page, base_url: str) -> None:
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


def sem_rolagem_lateral(page, nome: str) -> None:
    larg = page.evaluate("() => { const c = document.querySelector('#modal-semanal .sm-card'); return c ? [c.scrollWidth, c.clientWidth, document.documentElement.scrollWidth, innerWidth] : null; }")
    assert larg and larg[0] <= larg[1] + 1 and larg[2] <= larg[3] + 1, f"{nome}: rolagem lateral {larg}"


def executar(base_url: str, nome: str, cfg: dict[str, object], pasta: Path | None) -> None:
    erros: list[str] = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--disable-dev-shm-usage", "--disable-gpu"])
        ctx = browser.new_context(viewport={"width": cfg["width"], "height": cfg["height"]}, is_mobile=bool(cfg["is_mobile"]), has_touch=bool(cfg["has_touch"]))
        page = ctx.new_page()
        page.on("pageerror", lambda e: erros.append(str(e)))
        novo_jogo(page, base_url)
        foto = lambda arq: pasta and page.screenshot(path=str(pasta / f"{nome}-{arq}.png"))

        # Antes do capítulo 8: tela de bloqueio, sem invocar.
        page.evaluate("() => window.regiaoSemanal.abrir(0)")
        page.wait_for_selector("#modal-semanal.aberto", timeout=8000)
        assert page.locator("#modal-semanal [data-sm-inv]").count() == 0, "banner deveria estar bloqueado"
        assert "capítulo 8" in page.locator("#modal-semanal .corpo").inner_text()
        foto("bloqueado")
        page.locator("#sm-fechar").click()

        # Libera e abre pelo botão Eventos do Refúgio (vai direto à aba Evento).
        page.evaluate("""() => {
          const s = window.regiao1.save();
          s.idle.campanhaMini = s.idle.campanhaMini || {};
          s.idle.campanhaMini.capitulosConcluidos = { ...(s.idle.campanhaMini.capitulosConcluidos || {}), 8: true };
          s.idle.exp.ticketsSemanais = 12;
          s.idle.exp.tut.trilha_interativa = 'concluido';
          document.body.classList.remove('cw-primeira-entrada');
          s.recompensas.diamantes = 5000;
          window.regiao1.salvar();
          window.regiaoExp?.abrir?.('descanso');
        }""")
        page.locator('#modal-exp.aberto [data-desc-ir="eventos"]').first.click()
        page.wait_for_selector("#modal-semanal.aberto .sm-missao", timeout=8000)
        assert page.locator('#modal-semanal [data-sm-aba="1"][aria-selected="true"]').count() == 1
        foto("evento")
        sem_rolagem_lateral(page, nome)

        # Banner: 3 F4 no palco, invocação ×10 com revelação.
        page.locator('#modal-semanal [data-sm-aba="0"]').click()
        page.wait_for_selector("#modal-semanal .sm-elenco .sm-ator", timeout=5000)
        assert page.locator("#modal-semanal .sm-elenco .sm-ator").count() == 3
        foto("banner")
        sem_rolagem_lateral(page, nome)
        page.locator('#modal-semanal [data-sm-inv="10"]').click()
        page.wait_for_function("() => document.querySelectorAll('.rv .rv-carta').length === 10", timeout=10000)
        page.locator(".rv [data-pular]").click(force=True)
        page.locator(".rv [data-fim]").click(force=True)
        page.wait_for_selector(".rv", state="detached", timeout=10000)
        assert page.locator("#modal-semanal .res .mini").count() == 10
        assert page.evaluate("() => window.regiao1.save().idle.exp.ticketsSemanais") == 2
        assert page.evaluate("() => window.regiao1.save().idle.semanal.evento.progresso.invocacao") == 10
        foto("resultado")

        # Evento: progresso suficiente, coleta, troca do Ovo F4 e do ticket.
        page.evaluate("""() => {
          const ev = window.regiao1.save().idle.semanal.evento;
          Object.assign(ev.progresso, { campanha_fase: 15, torre: 7, calabouco: 10, invocacao: 30 });
          window.regiao1.salvar();
        }""")
        page.locator('#modal-semanal [data-sm-aba="1"]').click()
        page.locator("#modal-semanal [data-sm-coletar-todas]").click()
        selos = page.evaluate("() => window.regiao1.save().idle.semanal.evento.selos")
        assert selos == 620, f"selos {selos}"
        page.locator('#modal-semanal [data-sm-aba="2"]').click()
        foto("loja")
        sem_rolagem_lateral(page, nome)
        page.locator("#modal-semanal [data-sm-ovo]").first.click()
        page.locator("#modal-semanal [data-sm-ticket]").click()
        estado = page.evaluate("""() => { const s = window.regiao1.save(); return { selos: s.idle.semanal.evento.selos, ovos: s.idle.mochila.ovos.filter(o => o.origem === 'evento-semanal').map(o => [o.especie, o.tier]), tickets: s.idle.exp.ticketsSemanais }; }""")
        assert estado["selos"] == 620 - 450 - 60 and len(estado["ovos"]) == 1 and estado["ovos"][0][1] == 5 and estado["tickets"] == 3, estado
        assert page.locator("#modal-semanal [data-sm-ovo]:not([disabled])").count() == 0, "Ovo F4 é 1 por semana"
        foto("loja-comprada")

        # Trilho da Invocação leva ao Banner Semanal.
        page.locator("#sm-fechar").click()
        page.evaluate("() => window.regiaoExp?.abrir?.('oniricos')")
        page.locator('#modal-exp.aberto [data-desc-ir="semanal"]').first.click()
        page.wait_for_selector('#modal-semanal.aberto [data-sm-aba="0"][aria-selected="true"]', timeout=5000)

        assert not erros, f"erros JS: {erros}"
        print(f"[PASS] {nome}: bloqueio, Eventos → Evento, ×10 revelado, 620 selos, Ovo F4 + ticket, trilho da Invocação")
        ctx.close()
        browser.close()


def main() -> int:
    pasta = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if pasta:
        pasta.mkdir(parents=True, exist_ok=True)
    server, base_url = start_static_server(REPO_ROOT)
    try:
        for nome, cfg in VIEWPORTS.items():
            executar(base_url, nome, cfg, pasta)
    finally:
        server.shutdown()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
