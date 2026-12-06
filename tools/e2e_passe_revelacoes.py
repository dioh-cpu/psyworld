"""Passe: ovos grátis/Premium em fila, tickets resgatados e rótulos honestos na Mochila."""
import os

from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import GAME_PATH, REPO_ROOT, start_static_server


def verificar(browser, base, w, h):
    page = browser.new_page(viewport={"width": w, "height": h}, has_touch=w < 900,
                            reduced_motion="reduce")
    erros = []
    page.on("pageerror", lambda e: erros.append(str(e)))
    page.route("https://**/*", lambda r: r.abort())
    page.add_init_script("""Date.now = () => new Date(2026, 11, 29, 12).getTime()""")
    page.goto(base + GAME_PATH + "?mapa=C0&testeLocal=1", wait_until="domcontentloaded")
    for sel in ["[data-acao=local]", "[data-ini=Brasinha]", "[data-acao=comecar-local]"]:
        page.locator("#conta-gate " + sel).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""async () => {
      const save = regiao1.save();
      const { passeDe, ganharXpPasse } = await import('./regiao1-passe-regras.js');
      save.idle.exp.tut.trilha_interativa = 'concluido';
      document.body.classList.remove('cw-primeira-entrada');
      const passe = passeDe(save);
      passe.premium = true; // Privilégio do estado de teste. Não simula compra.
      passe.resgatado = 97; passe.resgatadoPremium = 48;
      save.idle.exp.ticketsEvento = 6;
      ganharXpPasse(save, 'manual', 100000);
      regiaoExp.abrir('descanso');
    }""")
    page.locator('[data-desc-ir="passe"]').click()
    page.locator('#btn-passe-coletar').click()

    for texto, nivel in [("Ovo de Dinossauro T5", 100), ("Ovo T5 do Banner Permanente", 50),
                         ("Ovo de Dinossauro T5", 100)]:
        expect(page.locator('.rv-rotulo')).to_contain_text(texto)
        expect(page.get_by_text(f'Passe · Nível {nivel}', exact=True)).to_be_visible()
        page.get_by_role('button', name='Continuar', exact=True).click()

    chip = page.locator('.rv-rapida .rv-chip').filter(has_text="Tickets de Halloween")
    # At least one chip from Nv.52: its amount comes from the actual reward.
    expect(chip.first).to_contain_text("2× Tickets de Halloween")
    saldo = page.evaluate("regiao1.save().idle.hw.tickets")
    assert saldo == 16, saldo
    assert page.evaluate("""() => {
      const s = regiao1.save();
      return s.idle.exp.ticketsEvento === undefined &&
        s.idle.mochila.ovos.filter(o => /^passe-/.test(o.origem || '') && o.tier === 5).length === 3;
    }""")
    page.locator('#modal-temporada [data-fechar=modal-temporada]').click()
    # Menu gate hides retired routes, but the entry for active Temporada is present.
    assert not page.locator('#m-temporada').get_attribute('hidden')
    page.evaluate("regiao1.idleUI.abrirMochila('itens')")
    expect(page.get_by_role('button', name='Tickets Mensais', exact=False)).to_contain_text('×10')
    expect(page.get_by_role('button', name='Tickets Quinzenais', exact=False)).to_contain_text('×10')
    expect(page.get_by_role('button', name='Tickets de Halloween', exact=False)).to_contain_text('×16')
    assert not erros, erros
    print(f"{w}x{h}: 3 revelações, 2× no chip, saldo sazonal 16, legado preservado", flush=True)
    page.close()


if __name__ == "__main__":
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get("CW_QA_CHROMIUM"),
                                         args=["--no-sandbox"])
            for dims in [(1280, 720), (568, 320)]:
                verificar(browser, base, *dims)
            browser.close()
    finally:
        server.shutdown()
