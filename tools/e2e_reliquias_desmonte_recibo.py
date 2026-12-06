"""Relíquias e Calabouço em Chromium: desmonte real, bloqueio com bolsa cheia e ampliação persistente."""
import os

from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server

TAMANHOS = [(1280, 720), (568, 320)]


def verificar(browser, base, largura, altura):
    page = browser.new_page(viewport={"width": largura, "height": altura}, has_touch=largura < 900)
    page.set_default_timeout(10000)
    page.route("https://**/*", lambda route: route.abort())
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1", wait_until="domcontentloaded")
    for seletor in ("[data-acao=local]", "[data-ini=Brasinha]", "[data-acao=comecar-local]"):
        page.locator("#conta-gate " + seletor).first.click()

    item_id, ouro = page.evaluate("""async () => {
        const s = regiao1.save();
        const { concederReliquia } = await import('./regiao1-reliquias-regras.js');
        const item = concederReliquia(s,{parte:'coroa',elemento:'fogo',raridade:'comum'}).reliquia;
        s.idle.exp.tut.trilha_interativa = 'concluido';
        document.body.classList.remove('cw-primeira-entrada');
        regiao1.salvar();
        regiaoExp.abrir('descanso');
        return [item.id, s.recompensas.gold];
    }""")
    modal = page.locator("#modal-exp")
    modal.locator("[data-desc-ir=reliquias]").click()
    botao = modal.locator(f'[data-rel-desm="{item_id}"]')
    expect(botao).to_be_enabled()
    botao.click()
    expect(modal.locator(f'[data-rel-item="{item_id}"]')).to_have_count(0)
    assert page.evaluate("regiao1.save().recompensas.gold") == ouro + 40
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("!!window.regiao1?.idleUI")
    assert page.evaluate("(id)=>regiao1.save().idle.reliquias.bolsa.every(x=>x.id!==id)", item_id)
    assert page.evaluate("regiao1.save().recompensas.gold") == ouro + 40

    page.evaluate("""async () => {
        const s = regiao1.save();
        const { concederReliquia } = await import('./regiao1-reliquias-regras.js');
        const { calaboucosDe } = await import('./regiao1-calaboucos-regras.js');
        const r = s.idle.reliquias;
        while (r.bolsa.length < r.capacidade) concederReliquia(s,{parte:'coroa',elemento:'fogo'});
        const c = calaboucosDe(s);
        s.recompensas.gold = 25000;
        c.maiorNivel['forja-rubra'] = 1;
        c.todosVivos['forja-rubra:1'] = true; // pré-condição de Batalha Rápida, sem alterar o motor.
        regiaoExp.abrir('calaboucos');
    }""")
    modal.locator('[data-cal-nv="1"]').click()
    aviso = page.get_by_role('dialog', name='Bolsa de Relíquias cheia')
    modal.locator('[data-cal-lutar="forja-rubra:1"]').click()
    expect(aviso).to_be_visible()
    expect(aviso.get_by_text('10.000 de ouro', exact=False)).to_be_visible()
    assert not page.locator('.arena.aberta').is_visible()
    expect(aviso.get_by_role('button', name='Abrir bolsa')).to_be_enabled()
    aviso.get_by_role('button', name='Fusão', exact=True).click()
    forja = page.locator('#rel-fusao-dialog[open]')
    expect(forja).to_be_visible()
    forja.get_by_role('button', name='Fechar fusão').click()
    modal.locator('[data-cal-rapida="forja-rubra:1"]').click()
    expect(aviso).to_be_visible()
    assert page.evaluate("regiao1.save().idle.calaboucos.moedas") == 0
    aviso.locator('[data-rel-vagas-comprar]').click()
    expect(aviso).not_to_be_visible()
    assert page.evaluate("regiao1.save().idle.reliquias.capacidade") == 205
    assert page.evaluate("regiao1.save().recompensas.gold") == 15000
    modal.locator('[data-cal-rapida="forja-rubra:1"]').click()
    resultado = page.locator("#res-batalha-overlay")
    expect(resultado).to_be_visible()
    assert page.evaluate("regiao1.save().idle.calaboucos.moedas") == 7
    resultado.locator('[data-rb-voltar]').click()
    page.evaluate("regiaoExp.abrir('reliquias')")
    modal.locator('[data-rel-ampliar-bolsa]').click()
    expect(page.locator('[data-rel-vagas]')).to_contain_text('12.000 de ouro')
    page.locator('[data-rel-vagas-comprar]').click()
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("!!window.regiao1?.idleUI")
    assert page.evaluate("regiao1.save().idle.reliquias.capacidade") == 210
    print(f"{largura}×{altura}: desmonte, bloqueio da luta e rápida, compra a 10.000/12.000 e persistência", flush=True)
    page.close()


if __name__ == "__main__":
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv("PLAYWRIGHT_CHROMIUM_EXECUTABLE"), args=["--no-sandbox"])
            for tamanho in TAMANHOS:
                verificar(browser, base, *tamanho)
            browser.close()
    finally:
        servidor.shutdown()
