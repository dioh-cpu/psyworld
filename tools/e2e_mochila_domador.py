"""Verifica o Domador no caminho real Perfil do Refúgio/Mochila."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, root_url, largura, altura):
    retrato = largura < altura
    page = browser.new_page(
        viewport={'width': 844 if retrato else largura, 'height': 390 if retrato else altura},
        is_mobile=largura < 900,
        has_touch=largura < 900,
    )
    page.set_default_timeout(10000)
    erros = []
    page.on('pageerror', lambda erro: erros.append(str(erro)))
    page.goto(root_url + '/confusion/web/teste-quarteirao/regiao1.html', wait_until='domcontentloaded')
    for sel in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator('#conta-gate ' + sel).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    if retrato:
        # Testa também o CSS estreito sem alterar a trava oficial de orientação do jogo.
        page.evaluate("document.body.classList.add('ignorar-giro')")
        page.set_viewport_size({'width': largura, 'height': altura})
    page.evaluate("""() => {
        const s = window.regiao1.save();
        s.idle.exp.tut.trilha_interativa = 'concluido';
        s.idle.jogador.xp = 1100;
    }""")
    modal = page.locator('#modal-mochila')
    page.locator('#modal-exp .ref-perfil[data-desc-ir="mochila"]').click()
    modal.wait_for()
    painel = modal.locator('[data-cat-pane="domador"]')
    editor = painel.locator('#domador-personalizar')
    abrir = painel.get_by_role('button', name='Personalizar')
    assert not editor.is_visible() and abrir.get_attribute('aria-expanded') == 'false'
    assert painel.locator('#domador-card-perfil .dom-retrato-moldura').count() == 0
    borda = modal.locator('.modal-card').evaluate("el=>[getComputedStyle(el).borderTopWidth,getComputedStyle(el).borderImageSource]")
    assert borda == ['0px', 'none'], borda
    assert painel.locator('.cw-atr-item').count() == painel.locator('.cw-origem-card').count() == 5
    mult = painel.locator('.cw-origem-card').filter(has_text='Multiplicadores')
    caixa = mult.bounding_box()
    assert 150 <= caixa['width'] <= largura and caixa['x'] >= 0, caixa
    assert mult.locator('h5').evaluate("el=>el.getBoundingClientRect().height/parseFloat(getComputedStyle(el).lineHeight)") <= 2.1
    assert not painel.evaluate("el=>el.scrollWidth>el.clientWidth+1")
    antes = page.evaluate("window.regiao1.save().idle.jogador.xp")
    po = painel.locator('[data-add-attr="vin"]')
    po.click()
    assert page.evaluate("window.regiao1.save().idle.jogador.atributos.vin") == 1
    assert po.evaluate("el=>document.activeElement===el")
    assert mult.locator('strong').inner_text().startswith('XP ×1.03')
    painel.get_by_role('button', name='Devolver todos os pontos para redistribuir').click()
    assert page.evaluate("window.regiao1.save().idle.jogador.atributos.vin") == 0
    assert page.evaluate("window.regiao1.save().idle.jogador.xp") == antes
    if pasta := os.getenv('QA_DOMADOR_CAPTURA_DIR'):
        painel.locator('#domador-card-perfil').scroll_into_view_if_needed()
        page.screenshot(path=str(Path(pasta) / f'domador-{largura}x{altura}.png'))
    abrir.click()
    fechar = editor.get_by_role('button', name='Fechar', exact=True)
    assert editor.is_visible() and fechar.evaluate("el=>document.activeElement===el")
    assert editor.locator('.dom-retrato-moldura').evaluate("el => getComputedStyle(el).display!=='none' && el.complete && el.naturalWidth>0")
    farol = editor.locator('[data-moldura-id="farol"]')
    assert farol.get_attribute('aria-pressed') == 'true'
    farol.click()
    assert farol.evaluate("el=>document.activeElement===el")
    assert editor.locator('[data-icone-id]').count() > 0
    assert editor.locator('#dom-input-foto').evaluate("el => el.tabIndex >= 0 && el.getBoundingClientRect().width > 0")
    if pasta:
        page.screenshot(path=str(Path(pasta) / f'personalizar-{largura}x{altura}.png'))
    fechar.click()
    assert not editor.is_visible() and abrir.evaluate("el=>document.activeElement===el")
    modal.locator('[data-mochila-cat="ovos"]').click()
    assert modal.locator('[data-cat-pane="ovos"]').is_visible() and not painel.is_visible()
    modal.locator('[data-mochila-cat="domador"]').click()
    assert painel.is_visible()
    modal.locator('[data-fechar="modal-mochila"]').click()
    page.locator('#modal-exp .ref-dock[data-desc-ir="mochila"]').click()
    assert painel.is_visible()
    assert not erros, erros
    print(f'{largura}×{altura}: origem legível, título, ações, abas, foco e moldura só em Personalizar')
    page.close()


if __name__ == '__main__':
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'))
            for viewport in [(1280, 720), (740, 360), (390, 844)]:
                verificar(browser, base, *viewport)
            browser.close()
    finally:
        server.shutdown()
