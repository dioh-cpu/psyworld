"""Entrada e resultado reais da Torre Única; partidas de teste descartáveis."""
from datetime import datetime, timezone
import os
import re
from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, w, h):
    page = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 900)
    page.set_default_timeout(15000)
    page.clock.install(time=datetime(2026, 12, 20, 16, tzinfo=timezone.utc))
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.route(re.compile(r"\.(?:mp4|webm|ogg|mp3)(?:\?.*)?$"), lambda route: route.abort())
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1",
              wait_until="domcontentloaded")
    for selector in ("[data-acao=local]", "[data-ini=Gotalume]", "[data-acao=comecar-local]"):
        page.locator("#conta-gate " + selector).first.click()
    page.evaluate("""async () => {
      const {xpTotal} = await import('./regiao1-progressao.js');
      const {torresDe} = await import('./regiao1-torres-regras.js');
      const {pref} = await import('./regiao1-sfx.js');
      pref.velocidade = 3;
      const s = regiao1.save();
      s.idle.exp.tut.trilha_interativa = 'concluido';
      document.body.classList.remove('cw-primeira-entrada');
      s.idle.campanhaMini.capitulosConcluidos[4] = true;
      s.idle.campanhaMini.capitulosConcluidos[10] = true;
      Object.assign(s.idle.equipe[0], {nivel: 600, xp: xpTotal(600)});
      torresDe(s).tickets.ascensao = 2;
      regiaoExp.abrir('torres');
    }""")
    panel = page.locator("#modal-exp")
    panel.get_by_role("tab", name="Torres Únicas").click()
    expect(panel.locator("[data-tor-sub=quinzenal],[data-tor-sub=mensal]")).to_have_count(0)
    panel.locator("[data-tor-sub=feriados]").click()
    feriados = panel.get_by_role("region", name="Torres de feriados")
    natal = feriados.locator("[data-tor-feriado=natal]")
    expect(natal).to_contain_text("Em preparação")
    expect(natal.locator("time")).to_have_attribute("datetime", "2026-12-24")
    expect(natal.get_by_role("button")).to_have_count(0)
    expect(feriados.get_by_text("Requer o capítulo 8")).to_be_visible()
    page.clock.set_system_time(datetime(2026, 12, 24, 16, tzinfo=timezone.utc))
    page.evaluate("""() => {
      regiao1.save().idle.campanhaMini.capitulosConcluidos[8] = true;
      regiaoExp.abrir('torres');
    }""")
    panel.get_by_role("tab", name="Torres Únicas").click()
    panel.locator("[data-tor-sub=feriados]").click()
    expect(natal).to_contain_text("Em preparação")
    expect(natal.get_by_role("button")).to_have_count(0)
    feriados.get_by_role("button", name="Abrir Torre de Halloween").click()
    expect(page.locator('#modal-hw .hw-galeria-pintada')).to_have_attribute('aria-label', 'Torre de Halloween')
    page.locator('#hw-fechar').click()
    panel.locator("[data-tor-sub=unicas]").click()
    dica = panel.get_by_role("button", name=re.compile("Entendi"))
    if dica.count():
        dica.click()

    lutar = panel.locator("[data-tor-lutar-un='ascensao:1']")
    result = page.locator("#res-batalha-overlay")
    ticket = "regiao1.save().idle.torres.tickets.ascensao"
    ouro = "regiao1.save().recompensas.gold"
    for want_ticket, paid in ((2, False), (1, True), (1, False)):
        if page.evaluate(ticket) == 1 and not paid:
            page.evaluate("""() => {
              const agora = Date.now;
              Date.now = () => agora() + 86400000;
              regiaoExp.abrir('torres');
            }""")
            panel.get_by_role("tab", name="Torres Únicas").click()
        panel.locator("[data-tor-andar-un='1'][aria-pressed]").click()
        expect(lutar).to_contain_text("1 Ticket" if paid else "Lutar Andar 1")
        before = page.evaluate(ouro)
        lutar.click()
        arena = page.locator("#tela-batalha")
        auto = arena.locator("[data-auto]")
        if not auto.evaluate("e => e.classList.contains('on')"):
            auto.click()
        arena.locator("[data-continuar]").click(timeout=40000)
        expect(result).to_contain_text("Repetição com Ticket concluída" if paid else "Vitória gratuita do dia concluída",
                                       timeout=40000)
        assert page.evaluate(ticket) == want_ticket
        assert page.evaluate(ouro) > before
        result.locator("[data-rb-voltar]").click()
        expect(result).to_be_hidden()

    assert not errors, errors
    print(f"{w}×{h}: batalha real, vitória grátis, repetição paga com prêmio, dia novo sem cobrança; Halloween abre, Natal segue em preparação no dia 24", flush=True)
    page.close()


if __name__ == "__main__":
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("CW_QA_CHROMIUM"), args=["--no-sandbox"])
            for w, h in ((1280, 720), (740, 360)):
                verificar(browser, base, w, h)
            browser.close()
    finally:
        server.shutdown()
