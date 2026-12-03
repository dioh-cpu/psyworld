"""Valida as travas visíveis e a entrada real das Torres com save legado descartável."""
import os
import re
from playwright.sync_api import expect, sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, w, h):
    pg = browser.new_page(viewport={'width': w, 'height': h}, has_touch=w < 900)
    pg.set_default_timeout(12000)
    pg.route(re.compile(r'\.(?:mp4|webm|ogg|mp3)(?:\?.*)?$'), lambda route: route.abort())
    pg.goto(base + '/confusion/web/teste-quarteirao/regiao1.html?mapa=C0&testeLocal=1',
            wait_until='domcontentloaded')
    for action in ('[data-acao=local]', '[data-ini=Gotalume]', '[data-acao=comecar-local]'):
        pg.locator('#conta-gate ' + action).first.click()
    pg.evaluate("""() => {
        regiao1.save().idle.exp.tut.trilha_interativa = 'concluido';
        document.body.classList.remove('cw-primeira-entrada');
        regiaoExp.abrir('torres');
    }""")
    modal = pg.locator('#modal-exp')
    elemental = modal.get_by_role('tab', name='Torres Elementais')
    unicas = modal.get_by_role('tab', name='Torres Únicas')
    for cap, tab, fight in (
        (4, elemental, '[data-tor-lutar-el]'),
        (10, unicas, '[data-tor-lutar-un]'),
    ):
        tab.click()
        expect(modal.locator(f'[data-torres-bloqueadas="{cap}"]')).to_be_visible()
        pg.evaluate("""async cap => {
            const mini = regiao1.save().idle.campanhaMini;
            const { ultimaFaseDoCapitulo } = await import('./regiao1-campanha-mini-regras.js');
            delete mini.capitulosConcluidos;
            mini.fases ||= {};
            mini.fases[cap + '-' + ultimaFaseDoCapitulo(cap)] = { vencida: true };
            regiaoExp.abrir('torres');
        }""", cap)
        tab.click()
        lutar = modal.locator(fight).first
        expect(lutar).to_be_enabled()
        lutar.click()
        arena = pg.locator('#tela-batalha')
        expect(arena).to_be_visible()
        arena.locator('[data-fugir]').click()
        expect(arena).to_be_hidden()
        pg.evaluate("regiaoExp.abrir('torres')")
    print(f'{w}×{h}: bloqueios antes dos capítulos 4/10, chefes do save antigo e entrada real nas duas Torres OK', flush=True)
    pg.close()


if __name__ == '__main__':
    base = os.environ.get('CW_QA_BASE')
    server = None
    if not base:
        server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get('CW_QA_CHROMIUM'), args=['--no-sandbox'])
            for w, h in ((1280, 720), (740, 360)):
                verificar(browser, base, w, h)
            browser.close()
    finally:
        if server:
            server.shutdown()
