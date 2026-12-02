"""Teste de saída do piloto Água: toque, zoom, fullscreen e rotação."""
import os

from playwright.sync_api import sync_playwright
from e2e_jogador_novo import GAME_PATH, REPO_ROOT, start_static_server


def verificar(browser, base, width, height):
    with browser.new_context(viewport={'width': width, 'height': height}, is_mobile=True, has_touch=True) as context:
        page = context.new_page()
        page.set_default_timeout(7500)
        erros = []
        page.on('pageerror', lambda erro: erros.append(str(erro)))
        page.goto(base + GAME_PATH + '?mapa=C0&idleAguaPiloto=1', wait_until='domcontentloaded')
        for seletor in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
            page.locator('#conta-gate ' + seletor).first.tap()
        page.locator('[data-refugio="1"]').wait_for()
        page.evaluate("""() => {
          const s = window.regiao1.save();
          s.idle.exp.tut.trilha_interativa = 'concluido';
          window.regiaoExp.abrir('descanso');
        }""")
        overlay = page.locator('#overlay-idle-tempo-real')
        dock = page.locator('#modal-exp.aberto [data-refugio="1"] [data-desc-ir="idle"]')
        voltar = overlay.get_by_role('button', name='← Voltar ao Refúgio', exact=True)
        retrato = page.locator('#aviso-girar #btn-voltar-idle-retrato')

        def checar_toque(elemento):
            assert elemento.evaluate("""e => {
              const b = e.getBoundingClientRect();
              return b.height >= 44 && b.left >= 0 && b.top >= 0
                && b.right <= innerWidth && b.bottom <= innerHeight
                && e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
            }"""), elemento.bounding_box()

        def entrar():
            dock.tap()
            page.locator('#menu-caca-tempo-real [data-area="agua"]').tap()
            voltar.wait_for()
            assert overlay.locator('.cw-rt-area b').inner_text() == 'Santuário das Marés de Vidro'
            page.wait_for_function("""() => [...document.querySelectorAll('.cw-rt-fragment')]
              .some(i => !i.hidden && i.complete && i.naturalWidth > 0)""")
            assert page.evaluate('window.regiaoIdleTempoReal.ativo()')
            checar_toque(voltar)

        def checar_fechamento():
            overlay.wait_for(state='detached')
            retrato.wait_for(state='detached')
            assert not page.evaluate('window.regiaoIdleTempoReal.ativo()')
            assert page.evaluate('window.regiaoIdleTempoReal.estado() === null')
            assert page.evaluate('window.regiao1.save().idle.modoTempoReal === false')

        entrar()
        overlay.get_by_role('button', name='Aumentar zoom').tap()
        assert overlay.locator('.cw-rt-zoom output').text_content() == '110%'
        checar_toque(voltar)

        tela_cheia = page.locator('#btn-tela-cheia-global')
        tela_cheia.tap()
        page.wait_for_function('Boolean(document.fullscreenElement)')
        checar_toque(voltar)
        voltar.tap()
        checar_fechamento()
        assert page.evaluate('Boolean(document.fullscreenElement)')
        assert dock.evaluate('e => e === document.activeElement')
        tela_cheia.tap()
        page.wait_for_function('!document.fullscreenElement')

        entrar()
        page.set_viewport_size({'width': height, 'height': width})
        retrato.wait_for()
        assert overlay.get_attribute('inert') is not None
        checar_toque(retrato)
        retrato.tap()
        checar_fechamento()
        assert page.locator('#aviso-girar').is_visible()
        page.set_viewport_size({'width': width, 'height': height})
        dock.wait_for()
        assert page.locator('#modal-exp.aberto [data-refugio="1"]').is_visible()

        entrar()
        assert overlay.locator('.cw-rt-zoom output').text_content() == '100%'
        voltar.press('Escape')
        checar_fechamento()
        assert dock.evaluate('e => e === document.activeElement')
        assert not erros, erros
        print(f'{width}×{height}: Water real, zoom, fullscreen mantido, retorno em retrato e Escape')


if __name__ == '__main__':
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'))
            for viewport in [(667, 320), (740, 360)]:
                verificar(browser, base, *viewport)
            browser.close()
    finally:
        servidor.shutdown()
