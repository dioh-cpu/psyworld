"""Valida o resgate global de baús de fase e marcos do capítulo aberto na entrada real da Campanha Mini."""
import os
import re

from playwright.sync_api import sync_playwright
from e2e_jogador_novo import REPO_ROOT, start_static_server


def verificar(browser, base, width, height):
    page = browser.new_page(viewport={'width': width, 'height': height},
                            is_mobile=width < 900, has_touch=width < 900)
    page.set_default_timeout(10000)
    erros = []
    page.on('pageerror', lambda erro: erros.append(str(erro)))
    page.goto(base + '/confusion/web/teste-quarteirao/regiao1.html', wait_until='domcontentloaded')
    for sel in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator('#conta-gate ' + sel).first.click()
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    page.evaluate("""async () => {
      const s=window.regiao1.save();
      const { campanhaMiniDe, ultimaFaseDoCapitulo } = await import('./regiao1-campanha-mini-regras.js');
      s.idle.exp.tut.trilha_interativa = 'concluido';
      const cm=campanhaMiniDe(s);
      for(const [fase, estrelas] of [['1-1',3], ['1-2',3], ['1-3',3], [`1-${ultimaFaseDoCapitulo(1)}`,1], ['2-1',3]])
        cm.fases[fase] = { estrelas, vencida:true, concluidas:1 };
      cm.bausFasePagos['1-2']=true;
      window.regiao1.salvar();
    }""")
    entrar = lambda: page.locator('[data-desc-ir="campanhaMini"]').first.click()
    entrar()
    botao = page.get_by_role('button', name=re.compile('Coletar tudo|Coletar baús'))
    status = page.locator('[data-cm-contagem-baus]')
    assert status.inner_text() == '3 baús disponíveis'
    page.locator('[data-cm-cap="1"]').first.click()
    page.locator('[data-cm-fase="1-1"]').click()
    fase = page.locator('[data-cm-bau-fase="1-1"]')
    assert 'Abrir' in fase.get_attribute('aria-label')
    assert page.locator('[data-cm-bau-cap="10"]').is_enabled()
    antes = page.evaluate('window.regiao1.save().recompensas.diamantes')
    caixa = botao.bounding_box()
    assert 0 <= caixa['x'] and caixa['x'] + caixa['width'] <= width
    assert 0 <= caixa['y'] and caixa['y'] + caixa['height'] <= height
    botao.click()
    recibo = page.locator('#cm-bau-recibo[open]')
    assert '4 baús coletados' in recibo.inner_text()
    assert '×160' in recibo.locator('li').filter(has_text='Diamantes').inner_text()
    # Enquanto o diálogo abre e após o save, uma segunda ativação não paga de novo.
    botao.dispatch_event('click')
    assert page.evaluate('window.regiao1.save().recompensas.diamantes') == antes + 160
    recibo.get_by_role('button', name='Continuar').click()
    assert botao.is_disabled()
    assert status.inner_text() == 'Nenhum baú disponível'
    assert 'Ver resgate' in fase.get_attribute('aria-label')
    assert 'Ver resgate' in page.locator('[data-cm-bau-cap="10"]').get_attribute('aria-label')
    page.locator('[data-cm-voltar]').click()
    page.locator('[data-cm-cap="2"]').first.click()
    page.locator('[data-cm-fase="2-1"]').click()
    b21 = page.locator('[data-cm-bau-fase="2-1"]')
    assert 'Ver resgate' in b21.get_attribute('aria-label')
    b21.press('Enter')  # O histórico também deve abrir pelo teclado.
    assert 'HISTÓRICO DO BAÚ' in recibo.inner_text() and '×20' in recibo.inner_text()
    assert page.evaluate('window.regiao1.save().recompensas.diamantes') == antes + 160
    page.reload(wait_until='domcontentloaded')
    page.locator('#modal-exp.aberto [data-refugio="1"]').wait_for()
    entrar()
    assert botao.is_disabled()
    assert page.evaluate('window.regiao1.save().recompensas.diamantes') == antes + 160
    assert not erros, erros
    print(f'{width}×{height}: lote entre capítulos, atualização imediata, histórico, reload e sem pagamento duplo')
    page.close()

def verificar_so_marco(browser, base, width, height):
    page = browser.new_page(viewport={'width': width, 'height': height},
                            has_touch=width < 900)
    page.set_default_timeout(10000)
    page.goto(base + '/confusion/web/teste-quarteirao/regiao1.html', wait_until='domcontentloaded')
    for sel in ['[data-acao="local"]', '[data-ini="Brasinha"]', '[data-acao="comecar-local"]']:
        page.locator('#conta-gate ' + sel).first.click()
    page.evaluate("""async () => {
      const s=window.regiao1.save();
      const {campanhaMiniDe}=await import('./regiao1-campanha-mini-regras.js');
      s.idle.exp.tut.trilha_interativa='concluido';
      const cm=campanhaMiniDe(s);
      for(let i=1;i<=4;i++){
        cm.fases[`1-${i}`]={estrelas:3,vencida:true,concluidas:1};
        cm.bausFasePagos[`1-${i}`]=true;
      }
      window.regiao1.salvar();
    }""")
    page.locator('[data-desc-ir="campanhaMini"]').first.click()
    page.locator('[data-cm-cap="1"]').first.click()
    botao = page.get_by_role('button', name=re.compile('Coletar tudo|Coletar baús'))
    assert page.locator('[data-cm-contagem-baus]').inner_text() == '1 baú disponível'
    assert botao.is_enabled()
    antes = page.evaluate('window.regiao1.save().recompensas.diamantes')
    botao.click()
    recibo = page.locator('#cm-bau-recibo[open]')
    assert '1 baú coletado' in recibo.inner_text()
    assert '×100' in recibo.locator('li').filter(has_text='Diamantes').inner_text()
    recibo.get_by_role('button', name='Continuar').click()
    assert botao.is_disabled()
    assert 'Ver resgate' in page.locator('[data-cm-bau-cap="10"]').get_attribute('aria-label')
    assert page.locator('[data-cm-bau-cap="20"]').is_disabled()
    assert page.locator('[data-cm-bau-cap="30"]').is_disabled()
    assert page.evaluate('window.regiao1.save().recompensas.diamantes') == antes + 100
    print(f'{width}×{height}: 12★ e nenhum baú de fase, marco de 10★ habilita o lote')
    page.close()


if __name__ == '__main__':
    server, base = start_static_server(REPO_ROOT)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE', '/usr/bin/chromium'))
            for tamanho in [(1280,720), (844,390), (667,300)]:
                verificar(browser, base, *tamanho)
                verificar_so_marco(browser, base, *tamanho)
            browser.close()
    finally:
        server.shutdown()
