"""python3 tests/e2e/mundo3d.py — Chromium, contextos novos, sem rede externa."""
import os
import sys
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools'))
from e2e_jogador_novo import GAME_PATH, REPO_ROOT, start_static_server


def conferir(browser, base, largura, altura, mapa):
    celular = largura < 1000
    page = browser.new_page(viewport={'width': largura, 'height': altura},
                            is_mobile=celular, has_touch=celular)
    erros, pedidos = [], []
    page.route('https://**/*', lambda r: r.fulfill(status=200, body='{}',
               headers={'access-control-allow-origin': '*'}))
    page.on('pageerror', lambda e: erros.append(str(e)))
    page.on('console', lambda m: erros.append(m.text) if m.type == 'error' else None)
    page.on('request', lambda r: pedidos.append(r.url))
    if mapa:
        page.add_init_script("""window.acessos = [];
          for (const chave of ['getItem', 'setItem', 'removeItem']) {
            const original = Storage.prototype[chave];
            Storage.prototype[chave] = function(k, ...args) {
              if (/save|partida-teste/.test(k)) window.acessos.push(k);
              return original.call(this, k, ...args);
            };
          }""")
    page.goto(base + GAME_PATH + ('?visual=mundo3d' if mapa else ''))
    if not mapa:
        page.wait_for_function('!!window.regiaoCampanhaMini')
        assert not any('/mundo3d/' in url for url in pedidos)
    else:
        vista = page.locator('#mundo3d small')
        expect(vista).to_have_text('Vista 1 de 4')
        assert not page.evaluate('!!window.regiao1 || !!window.regiaoCampanhaMini')
        assert any('/mundo3d/vendor/three/three.module.js' in url for url in pedidos)
        botoes = page.locator('#mundo3d button')
        for botao in botoes.all():
            caixa = botao.bounding_box()
            assert min(caixa['width'], caixa['height']) >= 44 and caixa['x'] > largura * 0.6
        botoes.last.evaluate('(b) => { for(let i = 0; i < 8; i++) b.click() }')
        expect(vista).to_have_text('Vista 2 de 4')
        if celular:
            botoes.first.tap()
            expect(vista).to_have_text('Vista 1 de 4')
            for n in (2, 3, 4, 1):
                botoes.last.tap()
                expect(vista).to_have_text(f'Vista {n} de 4')
            cdp = page.context.new_cdp_session(page)
            def tocar(tipo, pontos):
                cdp.send('Input.dispatchTouchEvent', dict(type='touch'+tipo, touchPoints=pontos))
            tocar('Start', [dict(x=80, y=230, id=0)])
            joystick = dict(x=80, y=205, id=0)
            tocar('Move', [joystick])
            ativo = page.locator('#mundo3d .base.ativa')
            expect(ativo).to_be_visible()
            caixa = botoes.first.bounding_box()
            giro = dict(x=caixa['x'] + caixa['width']/2, y=caixa['y'] + caixa['height']/2, id=1)
            for n in (4, 3, 2, 1):
                tocar('Start', [joystick, giro])
                tocar('End', [giro])  # Solta apenas o segundo dedo.
                expect(vista).to_have_text(f'Vista {n} de 4')
                expect(ativo).to_be_visible()
            tocar('End', [])
            expect(ativo).to_have_count(0)
            tocar('Start', [dict(x=90, y=120), dict(x=220, y=120)])
            tocar('Move', [dict(x=40, y=120), dict(x=270, y=120)])
            tocar('End', [])
        else:
            page.keyboard.press('q')
            page.mouse.wheel(0, 400)
        expect(vista).to_have_text('Vista 1 de 4')
        assert page.evaluate('visualViewport.scale') == 1
        assert not page.evaluate('window.acessos')
        if pasta := os.getenv('QA_MUNDO3D_CAPTURA_DIR'):
            page.wait_for_timeout(350)
            page.screenshot(path=f'{pasta}/{largura}x{altura}.png')
    assert not erros, erros[:5]
    page.close()
    print(largura, altura, 'mundo3d' if mapa else 'normal', 'OK', flush=True)


if __name__ == '__main__':
    server, url = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as pw:
            navegador = pw.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),
                                           args=['--enable-unsafe-swiftshader'])
            for w, h in ((1280, 800), (914, 411), (568, 320)):
                for ativo in (False, True):
                    conferir(navegador, url, w, h, ativo)
            navegador.close()
    finally:
        server.shutdown()
