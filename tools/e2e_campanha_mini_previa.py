"""Valida a prévia da Mini no fluxo público: Refúgio, capítulo, fases e ondas."""
import os

from playwright.sync_api import sync_playwright

from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            is_mobile=width < 1000, has_touch=width < 1000)
    page.set_default_timeout(10000)
    erros = []
    page.on("pageerror", lambda erro: erros.append(str(erro)))
    page.goto(base + "/confusion/web/teste-quarteirao/regiao1.html", wait_until="domcontentloaded")
    for seletor in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator('#conta-gate ' + seletor).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""() => {
      const save = window.regiao1.save();
      save.idle.exp.tut.trilha_interativa = 'concluido';
      window.regiaoExp.abrir('descanso');
    }""")
    page.locator('[data-desc-ir="campanhaMini"]').first.click()
    page.locator('#modal-campanha-mini.aberto').wait_for()
    capitulo = page.locator('[data-cm-cap="1"]').first
    if capitulo.is_visible():
        capitulo.click()

    previa = page.locator('[data-cm-previa-fase="1-1"]')
    previa.wait_for()
    ondas = previa.locator('.cm-previa-onda')
    assert ondas.count() == 2
    assert ondas.nth(0).locator('.cm-previa-inimigo b').inner_text() == 'Xistolim'
    assert 'Ataques com vantagem' in previa.inner_text()
    page.wait_for_function("""() => document.querySelector('[data-cm-retrato]')?.naturalWidth > 0""")
    if pasta := os.getenv('QA_CAPTURAS_MINI_PREVIA'):
        page.screenshot(path=f'{pasta}/Mini-Previa-{width}x{height}.png')
    ondas.nth(1).locator('summary').click()
    assert ondas.nth(1).locator('.cm-previa-inimigo b').inner_text() == 'Tatuveludo'
    page.wait_for_function("""() => document.querySelector('.cm-previa-onda[open] [data-cm-retrato]')?.naturalWidth > 0""")
    lutar = page.locator('[data-cm-lutar="1-1"]')
    box = lutar.bounding_box()
    assert 0 <= box['x'] < box['x']+box['width'] <= width, (width,box)
    assert 0 <= box['y'] < box['y']+box['height'] <= height, (height,box)
    page.locator('[data-cm-fase="1-2"]').click()
    bloqueada = page.locator('[data-cm-previa-fase="1-2"]')
    assert 'Fase bloqueada' in bloqueada.inner_text() and bloqueada.locator('img').count() == 0
    assert page.locator('[data-cm-lutar="1-2"]').is_disabled()
    assert not erros, erros
    print(f'{width}x{height}: retratos reais, vantagem elemental, ondas e bloqueio')
    page.close()


if __name__ == '__main__':
    servidor, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv(
                'PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'))
            for dimensoes in [(1280,720), (844,390), (740,360)]:
                verificar(browser, base, *dimensoes)
            browser.close()
    finally:
        servidor.shutdown()
