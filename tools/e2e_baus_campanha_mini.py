"""Valida que o baú da Campanha Mini mostra o recibo pago sem pagar de novo."""
import os

from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, width, height, movimento):
    page = browser.new_page(viewport={'width': width, 'height': height},
                            is_mobile=width < 900, has_touch=width < 900,
                            reduced_motion=movimento)
    page.set_default_timeout(10000)
    erros = []
    page.on('pageerror', lambda erro: erros.append(str(erro)))
    page.goto(base + '/confusion/web/teste-quarteirao/regiao1.html', wait_until='domcontentloaded')
    for sel in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator('#conta-gate ' + sel).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""async () => {
      const s=window.regiao1.save(), { campanhaMiniDe } = await import('./regiao1-campanha-mini-regras.js');
      s.idle.exp.tut.trilha_interativa = 'concluido';
      const cm=campanhaMiniDe(s);
      for(let i=1; i<=4; i++) cm.fases['1-'+i]={ estrelas:3, vencida:true, concluidas:1 };
      cm.bausFasePagos['1-2']=true;
      window.regiao1.salvar();
    }""")
    abrir = lambda: (page.locator('[data-desc-ir="campanhaMini"]').first.click(),
                      page.locator('[data-cm-cap="1"]').first.click())
    abrir()
    assert page.locator('[data-cm-bau-cap="20"]').is_disabled()
    assert page.locator('[data-cm-bau-cap="30"]').is_disabled()
    diamantes = lambda: page.evaluate('window.regiao1.save().recompensas.diamantes')
    inicio = diamantes()
    bau = page.locator('[data-cm-bau-cap="10"]')
    bau.click()
    recibo = page.locator('#cm-bau-recibo[open]')
    recibo.wait_for()
    assert 'Diamantes' in recibo.inner_text() and '×100' in recibo.inner_text()
    assert diamantes() == inicio + 100
    assert recibo.locator('.cm-bau-tampa').evaluate('x => getComputedStyle(x).animationName') == (
        'none' if movimento == 'reduce' else 'cm-bau-abre')
    if pasta := os.getenv('QA_BAU_CAPTURA_DIR'):
        page.screenshot(path=f'{pasta}/bau-{width}x{height}.png', animations='disabled')
    continuar = recibo.get_by_role('button', name='Continuar')
    caixa = continuar.bounding_box()
    assert 0 <= caixa['x'] < caixa['x'] + caixa['width'] <= width
    assert 0 <= caixa['y'] < caixa['y'] + caixa['height'] <= height
    continuar.press('Escape')
    assert not recibo.is_visible() and bau.is_visible()
    bau.click()
    assert 'HISTÓRICO DO BAÚ' in recibo.inner_text() and '×100' in recibo.inner_text()
    assert diamantes() == inicio + 100
    continuar.click()
    page.locator('[data-cm-fase="1-1"]').click()
    page.locator('[data-cm-bau-fase="1-1"]').click()
    assert 'Diamantes' in recibo.inner_text() and '×20' in recibo.inner_text() and 'Essência menor' in recibo.inner_text()
    assert diamantes() == inicio + 120
    continuar.click()
    page.locator('[data-cm-fase="1-2"]').click()
    page.locator('[data-cm-bau-fase="1-2"]').click()
    assert 'não tem um recibo registrado' in recibo.inner_text()
    assert diamantes() == inicio + 120
    page.reload(wait_until='domcontentloaded')
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    abrir()
    bau.click()
    assert '×100' in recibo.inner_text() and diamantes() == inicio + 120
    assert not erros, erros
    print(f'{width}×{height}: recibo exato, reabertura sem novo pagamento, reload e animação {movimento}')
    page.close()


if __name__ == '__main__':
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            navegador = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'))
            verificar(navegador, base, 1280, 720, 'no-preference')
            verificar(navegador, base, 844, 390, 'reduce')
            verificar(navegador, base, 667, 300, 'no-preference')
            navegador.close()
    finally:
        server.shutdown()
